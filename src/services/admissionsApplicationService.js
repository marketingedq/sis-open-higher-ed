import {
  advanceApplication,
  buildFlowPortfolio,
  buildFlowReadiness,
  buildOperationalAlerts,
  buildOperatorQueue,
  canAdvanceToStage,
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

function createRecordSetExport(records) {
  return {
    items: records,
    validation: validateApplicationSet(records),
    portfolio: buildFlowPortfolio(records),
  }
}

function buildOpenItems(record) {
  const holds = Array.isArray(record.holds)
    ? record.holds
        .filter((item) => item.status === 'active')
        .map((item) => ({
          type: 'hold',
          code: item.code,
          label: item.reason,
          status: item.status,
        }))
    : []
  const tasks = Array.isArray(record.tasks)
    ? record.tasks
        .filter((item) => item.status !== 'complete')
        .map((item) => ({
          type: 'task',
          code: item.id,
          label: item.label,
          status: item.status,
        }))
    : []
  const checklist = Array.isArray(record.checklist)
    ? record.checklist
        .filter((item) => item.status !== 'complete')
        .map((item) => ({
          type: 'checklist',
          code: item.code,
          label: item.code,
          status: item.status,
        }))
    : []

  return [...holds, ...tasks, ...checklist]
}

function findRecordById(records, id) {
  return records.find((record) => record.id === id) ?? null
}

function selectRecordId(records, explicitId, preferredStages) {
  if (isNonEmptyString(explicitId)) {
    return findRecordById(records, explicitId)?.id ?? null
  }

  for (const stage of preferredStages) {
    const matchingRecord = records.find((record) => record.stage === stage)

    if (matchingRecord) {
      return matchingRecord.id
    }
  }

  return records[0]?.id ?? null
}

function buildEmptyWorkbenchSnapshot() {
  return {
    selection: {
      applicantId: null,
      reviewId: null,
      activationId: null,
    },
    applicant: null,
    admissions: {
      activationAlerts: [],
      activationPreview: null,
      activationReadiness: [],
      activationRecord: null,
      activationSummary: null,
      flowPortfolio: buildFlowPortfolio([]),
      humanReviewCases: [],
      operatorQueue: [],
      readyToActivate: [],
      reviewAlerts: [],
      reviewQueueItem: null,
      reviewReadiness: [],
      reviewRecord: null,
      reviewSummary: null,
      reviewValidation: null,
      topQueueItem: null,
    },
  }
}

function buildActivationPreview(record) {
  if (!record) {
    return null
  }

  if (record.stage === 'activated') {
    return {
      advanced: true,
      alreadyActivated: true,
      blockerMessages: [],
      blockers: [],
      record,
    }
  }

  return advanceApplication(
    record,
    'activated',
    'registrar.preview@sis-open.local',
    '2026-03-07T15:00:00Z',
  )
}

function buildWorkbenchSnapshot(records, selection = {}) {
  if (records.length === 0) {
    return buildEmptyWorkbenchSnapshot()
  }

  const selectedIds = {
    applicantId: selectRecordId(records, selection.applicantId, [
      'admitted',
      'applicant',
      'review',
      'deposit-paid',
      'activated',
      'inquiry',
    ]),
    reviewId: selectRecordId(records, selection.reviewId, [
      'review',
      'admitted',
      'applicant',
      'deposit-paid',
      'activated',
      'inquiry',
    ]),
    activationId: selectRecordId(records, selection.activationId, [
      'deposit-paid',
      'activated',
      'admitted',
      'review',
      'applicant',
      'inquiry',
    ]),
  }

  const applicantRecord = findRecordById(records, selectedIds.applicantId)
  const reviewRecord = findRecordById(records, selectedIds.reviewId)
  const activationRecord = findRecordById(records, selectedIds.activationId)
  const operatorQueue = buildOperatorQueue(records)
  const flowPortfolio = buildFlowPortfolio(records)
  const applicantSummary = applicantRecord ? summarizeApplication(applicantRecord) : null
  const applicantNextStage = applicantSummary?.nextStage ?? 'activated'
  const applicantNextStep = applicantRecord
    ? canAdvanceToStage(applicantRecord, applicantNextStage)
    : { allowed: false, blockers: [], blockerMessages: [] }
  const reviewSummary = reviewRecord ? summarizeApplication(reviewRecord) : null
  const reviewValidation = reviewRecord ? validateApplicationRecord(reviewRecord) : null
  const reviewReadiness = reviewRecord ? buildFlowReadiness(reviewRecord) : []
  const reviewAlerts = reviewRecord ? buildOperationalAlerts(reviewRecord) : []
  const activationSummary = activationRecord ? summarizeApplication(activationRecord) : null
  const activationReadiness = activationRecord ? buildFlowReadiness(activationRecord) : []
  const activationAlerts = activationRecord ? buildOperationalAlerts(activationRecord) : []

  return {
    selection: selectedIds,
    applicant: applicantRecord
      ? {
          ...createRecordDetail(applicantRecord),
          nextStep: applicantNextStep,
          openItems: buildOpenItems(applicantRecord),
        }
      : null,
    admissions: {
      activationAlerts,
      activationPreview: buildActivationPreview(activationRecord),
      activationReadiness,
      activationRecord,
      activationSummary,
      flowPortfolio,
      humanReviewCases: flowPortfolio.evaluations.filter((item) =>
        item.alerts.some((alert) => alert.code === 'manual-review'),
      ),
      operatorQueue,
      readyToActivate: flowPortfolio.evaluations.filter((item) => item.activationReady),
      reviewAlerts,
      reviewQueueItem:
        operatorQueue.find((item) => item.id === selectedIds.reviewId) ?? operatorQueue[0] ?? null,
      reviewReadiness,
      reviewRecord,
      reviewSummary,
      reviewValidation,
      topQueueItem: operatorQueue[0] ?? null,
    },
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

function createUnsupportedOperationError(operation) {
  return createError(
    'unsupported-operation',
    `Admissions repository does not support ${operation}.`,
    {
      operation,
    },
  )
}

function readImportRecords(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  if (Array.isArray(payload?.records)) {
    return payload.records
  }

  return null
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
            items: limitItems(filteredRecords, query.limit).map((record) => createRecordRead(record)),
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
            items: limitItems(filteredRecords, query.limit).map((record) => ({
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

    async getWorkbenchSnapshot(selection = {}) {
      return runWithRepository(async () => {
        const records = await repository.listRecords()
        const snapshot = buildWorkbenchSnapshot(records, selection)

        return createSuccess(snapshot, {
          totalRecords: records.length,
          selection: snapshot.selection,
        })
      })
    },

    async exportRecords(query = {}) {
      return runWithRepository(async () => {
        const { records, filteredRecords } = await listFilteredRecords(query)
        const exportedRecords = limitItems(filteredRecords, query.limit)

        return createSuccess(createRecordSetExport(exportedRecords), {
          totalRecords: records.length,
          matchedRecords: filteredRecords.length,
          exportedRecords: exportedRecords.length,
          query,
        })
      })
    },

    async importRecords(payload = {}) {
      return runWithRepository(async () => {
        const records = readImportRecords(payload)

        if (!records) {
          return createError('invalid-request', 'Admissions import requires a records array.', {
            field: 'records',
          })
        }

        const validation = validateApplicationSet(records)

        if (!validation.valid) {
          return createError(
            'invalid-record-set',
            'Admissions import contains invalid admissions records.',
            {
              recordCount: records.length,
              validation,
            },
          )
        }

        if (typeof repository.replaceRecords !== 'function') {
          return createUnsupportedOperationError('record import')
        }

        const importedRecords = await repository.replaceRecords(records)

        return createSuccess(
          {
            action: {
              type: 'records-import',
              recordCount: importedRecords.length,
            },
            ...createRecordSetExport(importedRecords),
          },
          {
            totalRecords: importedRecords.length,
            importedRecords: importedRecords.length,
          },
        )
      })
    },

    async resetRecords() {
      return runWithRepository(async () => {
        if (typeof repository.resetRecords !== 'function') {
          return createUnsupportedOperationError('record reset')
        }

        const resetRecords = await repository.resetRecords()

        return createSuccess(
          {
            action: {
              type: 'records-reset',
              recordCount: resetRecords.length,
            },
            ...createRecordSetExport(resetRecords),
          },
          {
            totalRecords: resetRecords.length,
            resetRecords: resetRecords.length,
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
