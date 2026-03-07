import {
  advanceApplication,
  buildFlowPortfolio,
  buildFlowReadiness,
  buildOperationalAlerts,
  buildOperatorQueue,
  canTransitionDirectly,
  summarizeApplication,
  validateApplicationRecord,
  validateApplicationSet,
} from '../domain/admissionsFlow.js'
import { createSampleAdmissionsRepository } from '../data/admissionsRepository.js'

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function normalizeText(value) {
  return isNonEmptyString(value) ? value.trim().toLowerCase() : ''
}

function normalizeList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeText(item)).filter(Boolean)
  }

  if (isNonEmptyString(value)) {
    return [normalizeText(value)]
  }

  return []
}

function matchesOneOf(value, queryValue) {
  const filterValues = normalizeList(queryValue)

  if (filterValues.length === 0) {
    return true
  }

  return filterValues.includes(normalizeText(value))
}

function matchesSearch(record, search) {
  const query = normalizeText(search)

  if (!query) {
    return true
  }

  return [
    record.id,
    record.student?.id,
    `${record.student?.firstName ?? ''} ${record.student?.lastName ?? ''}`,
    record.student?.email,
    record.program,
    record.term,
  ]
    .filter(Boolean)
    .some((value) => normalizeText(value).includes(query))
}

function matchesRecordQuery(record, query = {}) {
  return (
    matchesOneOf(record.stage, query.stage ?? query.stages) &&
    matchesOneOf(record.priority, query.priority ?? query.priorities) &&
    matchesOneOf(record.term, query.term ?? query.terms) &&
    matchesOneOf(record.student?.id, query.studentId ?? query.studentIds) &&
    matchesSearch(record, query.search)
  )
}

function limitItems(items, limit) {
  if (!Number.isInteger(limit) || limit < 1) {
    return items
  }

  return items.slice(0, limit)
}

function createSuccess(data, meta) {
  return meta ? { ok: true, data, meta } : { ok: true, data }
}

function createError(code, message, details) {
  return {
    ok: false,
    error: {
      code,
      message,
      details,
    },
  }
}

function createRecordRead(record) {
  return {
    record,
    validation: validateApplicationRecord(record),
    summary: summarizeApplication(record),
  }
}

function createRecordDetail(record) {
  return {
    ...createRecordRead(record),
    readiness: buildFlowReadiness(record),
    alerts: buildOperationalAlerts(record),
  }
}

function filterQueueItems(queueItems, query = {}) {
  const filtered = queueItems.filter((item) => {
    if (!matchesOneOf(item.riskLevel, query.riskLevel ?? query.riskLevels)) {
      return false
    }

    if (typeof query.blockedOnly === 'boolean' && query.blockedOnly !== (item.blockers > 0)) {
      return false
    }

    return true
  })

  return limitItems(filtered, query.limit)
}

function assertRepository(repository) {
  const requiredMethods = ['listRecords', 'getRecord', 'saveRecord']
  const missingMethods = requiredMethods.filter((method) => typeof repository?.[method] !== 'function')

  if (missingMethods.length > 0) {
    throw new TypeError(`Admissions repository must implement: ${missingMethods.join(', ')}.`)
  }
}

export function createAdmissionsApplicationService({ repository = createSampleAdmissionsRepository() } = {}) {
  assertRepository(repository)

  async function listFilteredRecords(query = {}) {
    const records = await repository.listRecords()
    return {
      records,
      filteredRecords: records.filter((record) => matchesRecordQuery(record, query)),
    }
  }

  async function getRecordOrError(id) {
    if (!isNonEmptyString(id)) {
      return createError('invalid-id', 'Admissions record id is required.', { id })
    }

    const record = await repository.getRecord(id)

    if (!record) {
      return createError('not-found', `Admissions record "${id}" was not found.`, { id })
    }

    return record
  }

  async function runWithRepository(action) {
    try {
      return await action()
    } catch (error) {
      return createError('repository-error', 'Admissions repository operation failed.', {
        message: error instanceof Error ? error.message : String(error),
      })
    }
  }

  return {
    async listRecords(query = {}) {
      return runWithRepository(async () => {
        const { records, filteredRecords } = await listFilteredRecords(query)

        return createSuccess(
          {
            items: filteredRecords.map((record) => createRecordRead(record)),
            validation: validateApplicationSet(filteredRecords),
          },
          {
            totalRecords: records.length,
            matchedRecords: filteredRecords.length,
            query,
          },
        )
      })
    },

    async getRecord(id) {
      return runWithRepository(async () => {
        const record = await getRecordOrError(id)

        if (record?.ok === false) {
          return record
        }

        return createSuccess(createRecordDetail(record))
      })
    },

    async listSummaries(query = {}) {
      return runWithRepository(async () => {
        const { records, filteredRecords } = await listFilteredRecords(query)

        return createSuccess(
          {
            items: filteredRecords.map((record) => ({
              id: record.id,
              validation: validateApplicationRecord(record),
              summary: summarizeApplication(record),
            })),
            validation: validateApplicationSet(filteredRecords),
          },
          {
            totalRecords: records.length,
            matchedRecords: filteredRecords.length,
            query,
          },
        )
      })
    },

    async getRecordSummary(id) {
      return runWithRepository(async () => {
        const record = await getRecordOrError(id)

        if (record?.ok === false) {
          return record
        }

        return createSuccess({
          id: record.id,
          validation: validateApplicationRecord(record),
          summary: summarizeApplication(record),
        })
      })
    },

    async getPortfolioSummary(query = {}) {
      return runWithRepository(async () => {
        const { records, filteredRecords } = await listFilteredRecords(query)
        const portfolio = buildFlowPortfolio(filteredRecords)

        return createSuccess(portfolio, {
          totalRecords: records.length,
          matchedRecords: filteredRecords.length,
          query,
        })
      })
    },

    async getQueueView(query = {}) {
      return runWithRepository(async () => {
        const { records, filteredRecords } = await listFilteredRecords(query)
        const queue = buildOperatorQueue(filteredRecords)
        const filteredQueue = filterQueueItems(queue, query)

        return createSuccess(
          {
            items: filteredQueue,
            validation: validateApplicationSet(filteredRecords),
          },
          {
            totalRecords: records.length,
            matchedRecords: filteredRecords.length,
            queuedRecords: filteredQueue.length,
            query,
          },
        )
      })
    },

    async evaluateStageAdvance({ id, targetStage } = {}) {
      return runWithRepository(async () => {
        const record = await getRecordOrError(id)

        if (record?.ok === false) {
          return record
        }

        const evaluation = canTransitionDirectly(record, targetStage)

        return createSuccess({
          id: record.id,
          currentStage: record.stage,
          targetStage,
          validation: validateApplicationRecord(record),
          summary: summarizeApplication(record),
          ...evaluation,
        })
      })
    },

    async advanceStage({ id, targetStage, actor, at } = {}) {
      return runWithRepository(async () => {
        const record = await getRecordOrError(id)

        if (record?.ok === false) {
          return record
        }

        const stageChange = advanceApplication(record, targetStage, actor, at)

        if (!stageChange.advanced) {
          return createError(
            'stage-advance-blocked',
            stageChange.blockerMessages[0] ?? `Unable to advance record "${id}".`,
            {
              id,
              currentStage: record.stage,
              targetStage,
              blockers: stageChange.blockers,
              blockerMessages: stageChange.blockerMessages,
            },
          )
        }

        const savedRecord = await repository.saveRecord(stageChange.record)
        const recordDetail = createRecordDetail(savedRecord)

        return createSuccess({
          action: {
            type: 'stage-advance',
            id,
            fromStage: record.stage,
            toStage: targetStage,
            actor,
            at: stageChange.record.auditLog.at(-1)?.at ?? at,
          },
          ...recordDetail,
        })
      })
    },
  }
}

export function createSampleAdmissionsApplicationService() {
  return createAdmissionsApplicationService({
    repository: createSampleAdmissionsRepository(),
  })
}
