export const applicationStages = Object.freeze([
  'inquiry',
  'applicant',
  'review',
  'admitted',
  'deposit-paid',
  'activated',
])

export const documentStatuses = Object.freeze(['missing', 'received', 'verified', 'rejected'])
export const checklistStatuses = Object.freeze(['open', 'in-review', 'complete'])
export const holdStatuses = Object.freeze(['active', 'cleared'])
export const decisionTypes = Object.freeze(['admit', 'deny', 'waitlist'])
export const integrationStatuses = Object.freeze([
  'not-started',
  'pending',
  'in-progress',
  'complete',
  'failed',
])
export const taskStatuses = Object.freeze(['open', 'in-progress', 'blocked', 'complete'])
export const priorityLevels = Object.freeze(['standard', 'high', 'urgent'])
export const auditEntryTypes = Object.freeze([
  'stage-change',
  'document-status-change',
  'checklist-status-change',
  'hold-status-change',
  'task-update',
])

export const requiredDocumentTypes = Object.freeze([
  'transcript',
  'residency-proof',
  'immunization-record',
])

export const requiredChecklistCodes = Object.freeze([
  'application-complete',
  'decision-approved',
  'orientation-booked',
  'credential-activation',
])

export const criticalIntegrationKeys = Object.freeze([
  'crmSync',
  'billing',
  'sisSync',
  'identityProvisioning',
])

export const stageTransitions = Object.freeze({
  inquiry: Object.freeze(['applicant']),
  applicant: Object.freeze(['review']),
  review: Object.freeze(['admitted']),
  admitted: Object.freeze(['deposit-paid']),
  'deposit-paid': Object.freeze(['activated']),
  activated: Object.freeze([]),
})

const APPLICATION_ID_PATTERN = /^APP-\d{4}-\d{4}$/
const STUDENT_ID_PATTERN = /^STU-\d{4,}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STAGE_INDEX = new Map(applicationStages.map((stage, index) => [stage, index]))

function makeBlocker(category, code, label, severity = 'high') {
  return { category, code, label, severity }
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function isIsoDate(value) {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value))
}

function toSentence(code) {
  return code
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getStageIndex(stage) {
  return STAGE_INDEX.get(stage)
}

function getDocument(record, type) {
  return asArray(record.documents).find((document) => document.type === type)
}

function getChecklistItem(record, code) {
  return asArray(record.checklist).find((item) => item.code === code)
}

function getHold(record, code) {
  return asArray(record.holds).find((hold) => hold.code === code)
}

function getTask(record, id) {
  return asArray(record.tasks).find((task) => task.id === id)
}

function getIntegrationStatus(record, key) {
  return record.integrations?.[key] ?? 'not-started'
}

function hasCompletedChecklist(record, code) {
  return getChecklistItem(record, code)?.status === 'complete'
}

function hasVerifiedDocument(record, type) {
  return getDocument(record, type)?.status === 'verified'
}

function hasActiveHold(record) {
  return asArray(record.holds).some((hold) => hold.status === 'active')
}

function hasClearedHold(record, code) {
  return getHold(record, code)?.status === 'cleared'
}

function hasApprovedAdmitDecision(record) {
  return asArray(record.decisions).some(
    (decision) =>
      decision.type === 'admit' &&
      isNonEmptyString(decision.approvedBy) &&
      isIsoDate(decision.approvedAt),
  )
}

function hasRejectedRequiredDocument(record) {
  return requiredDocumentTypes.some((type) => getDocument(record, type)?.status === 'rejected')
}

function hasApprovedAiReview(record) {
  return (
    (record.aiReview?.summaryConfidence ?? 0) >= 0.8 &&
    (record.aiReview?.extractionConfidence ?? 0) >= 0.75 &&
    record.aiReview?.humanApproved === true
  )
}

function allRequiredDocumentsVerified(record) {
  return requiredDocumentTypes.every((type) => hasVerifiedDocument(record, type))
}

function stageReached(record, stage) {
  return getStageIndex(record.stage) >= getStageIndex(stage)
}

function dedupeMessages(messages) {
  return [...new Set(messages)]
}

function isDirectStageTransition(fromStage, toStage) {
  return stageTransitions[fromStage]?.includes(toStage) ?? false
}

function getAuditStageChanges(record) {
  return asArray(record.auditLog).filter((entry) => entry.type === 'stage-change')
}

function getLatestAuditEntry(record, predicate) {
  const auditLog = asArray(record.auditLog)

  for (let index = auditLog.length - 1; index >= 0; index -= 1) {
    if (predicate(auditLog[index])) {
      return auditLog[index]
    }
  }

  return null
}

function getRequiredDocumentRecords(record) {
  const documents = asArray(record.documents)
  const existingTypes = new Set(documents.map((document) => document.type))
  const missingRequiredDocuments = requiredDocumentTypes
    .filter((type) => !existingTypes.has(type))
    .map((type) => ({
      type,
      status: 'missing',
      required: true,
      updatedAt: null,
      synthetic: true,
    }))

  return [...documents, ...missingRequiredDocuments]
}

function getRequiredChecklistItems(record) {
  const checklist = asArray(record.checklist)
  const existingCodes = new Set(checklist.map((item) => item.code))
  const missingChecklistItems = requiredChecklistCodes
    .filter((code) => !existingCodes.has(code))
    .map((code) => ({
      code,
      status: 'open',
      dueAt: null,
      synthetic: true,
    }))

  return [...checklist, ...missingChecklistItems]
}

function documentBlocksReachedStage(document, stage) {
  if (document.required !== true) {
    return false
  }

  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined || stageIndex < getStageIndex('review')) {
    return false
  }

  if (stageIndex === getStageIndex('review')) {
    return document.status === 'missing'
  }

  return document.status !== 'verified'
}

function documentBlocksTargetStage(document, stage) {
  if (document.required !== true) {
    return false
  }

  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined || stageIndex < getStageIndex('review')) {
    return false
  }

  if (stageIndex >= getStageIndex('review') && document.status === 'missing') {
    return true
  }

  if (stageIndex >= getStageIndex('admitted') && document.status !== 'verified') {
    return true
  }

  return false
}

function checklistBlocksStage(item, stage) {
  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined) {
    return false
  }

  if (
    item.code === 'application-complete' &&
    stageIndex >= getStageIndex('review') &&
    item.status !== 'complete'
  ) {
    return true
  }

  if (
    item.code === 'decision-approved' &&
    stageIndex >= getStageIndex('admitted') &&
    item.status !== 'complete'
  ) {
    return true
  }

  if (
    ['orientation-booked', 'credential-activation'].includes(item.code) &&
    stageIndex >= getStageIndex('activated') &&
    item.status !== 'complete'
  ) {
    return true
  }

  return false
}

function holdBlocksReachedStage(hold, stage) {
  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined) {
    return false
  }

  if (
    hold.code === 'deposit-cleared' &&
    stageIndex >= getStageIndex('deposit-paid') &&
    hold.status !== 'cleared'
  ) {
    return true
  }

  if (stageIndex >= getStageIndex('activated') && hold.status === 'active') {
    return true
  }

  return false
}

function holdBlocksTargetStage(hold, stage) {
  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined) {
    return false
  }

  if (stageIndex >= getStageIndex('admitted') && hold.status === 'active') {
    return true
  }

  if (
    hold.code === 'deposit-cleared' &&
    stageIndex >= getStageIndex('deposit-paid') &&
    hold.status !== 'cleared'
  ) {
    return true
  }

  return false
}

function buildMutationResult(flag, success, record, blockers = []) {
  return {
    [flag]: success,
    blockers,
    blockerMessages: blockers.map((blocker) => blocker.label),
    record,
  }
}

function validateMutationContext(record, flag, actor, at, actorMessage, timestampMessage) {
  if (!isNonEmptyString(actor)) {
    return buildMutationResult(flag, false, record, [
      makeBlocker('actor', 'missing-actor', actorMessage),
    ])
  }

  if (!isIsoDate(at)) {
    return buildMutationResult(flag, false, record, [
      makeBlocker('timestamp', 'invalid-at', timestampMessage),
    ])
  }

  return null
}

function appendAuditEntry(record, entry) {
  return {
    ...record,
    auditLog: [...asArray(record.auditLog), entry],
  }
}

function validateAuditEntryContext(entry, index, errors) {
  if (!isNonEmptyString(entry.actor)) {
    errors.push(`Audit entry at index ${index} must include an actor.`)
  }

  if (!isIsoDate(entry.at)) {
    errors.push(`Audit entry at index ${index} must include a valid timestamp.`)
  }
}

function validateStatusChangeAuditEntry(entry, index, errors, key, noun, statuses) {
  if (!isNonEmptyString(entry[key])) {
    errors.push(`Audit entry at index ${index} must include ${key}.`)
  }

  if (!statuses.includes(entry.fromStatus)) {
    errors.push(
      `Audit entry at index ${index} has invalid ${noun} fromStatus "${entry.fromStatus}".`,
    )
  }

  if (!statuses.includes(entry.toStatus)) {
    errors.push(`Audit entry at index ${index} has invalid ${noun} toStatus "${entry.toStatus}".`)
  }

  if (entry.fromStatus === entry.toStatus) {
    errors.push(`Audit entry at index ${index} must change ${noun} status.`)
  }
}

function validateTaskUpdateAuditEntry(entry, index, errors) {
  if (!isNonEmptyString(entry.taskId)) {
    errors.push(`Audit entry at index ${index} must include taskId.`)
  }

  if (!entry.changes || typeof entry.changes !== 'object' || Array.isArray(entry.changes)) {
    errors.push(`Audit entry at index ${index} must include a changes object.`)
    return
  }

  const changeKeys = Object.keys(entry.changes)

  if (changeKeys.length === 0) {
    errors.push(`Audit entry at index ${index} must include at least one task change.`)
    return
  }

  changeKeys.forEach((key) => {
    const change = entry.changes[key]

    if (!['status', 'owner', 'label'].includes(key)) {
      errors.push(`Audit entry at index ${index} has unsupported task change "${key}".`)
      return
    }

    if (!change || typeof change !== 'object' || Array.isArray(change)) {
      errors.push(`Audit entry at index ${index} must describe task ${key} changes.`)
      return
    }

    if (key === 'status') {
      if (!taskStatuses.includes(change.from)) {
        errors.push(`Audit entry at index ${index} has invalid task status from "${change.from}".`)
      }

      if (!taskStatuses.includes(change.to)) {
        errors.push(`Audit entry at index ${index} has invalid task status to "${change.to}".`)
      }
    } else {
      if (!isNonEmptyString(change.from) || !isNonEmptyString(change.to)) {
        errors.push(`Audit entry at index ${index} must include task ${key} from/to values.`)
      }
    }

    if (change.from === change.to) {
      errors.push(`Audit entry at index ${index} must change task ${key}.`)
    }
  })
}

function validateAuditEntry(entry, index, errors) {
  if (!auditEntryTypes.includes(entry.type)) {
    errors.push(`Audit entry at index ${index} has unsupported type "${entry.type}".`)
    return
  }

  validateAuditEntryContext(entry, index, errors)

  switch (entry.type) {
    case 'stage-change':
      if (!applicationStages.includes(entry.from) || !applicationStages.includes(entry.to)) {
        errors.push(`Audit entry at index ${index} must reference valid application stages.`)
      }
      break
    case 'document-status-change':
      validateStatusChangeAuditEntry(
        entry,
        index,
        errors,
        'documentType',
        'document',
        documentStatuses,
      )
      break
    case 'checklist-status-change':
      validateStatusChangeAuditEntry(
        entry,
        index,
        errors,
        'checklistCode',
        'checklist',
        checklistStatuses,
      )
      break
    case 'hold-status-change':
      validateStatusChangeAuditEntry(entry, index, errors, 'holdCode', 'hold', holdStatuses)
      break
    case 'task-update':
      validateTaskUpdateAuditEntry(entry, index, errors)
      break
  }
}

function getRequiredChecklistCodesForStage(stage) {
  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined) {
    return []
  }

  const checklistCodes = []

  if (stageIndex >= getStageIndex('review')) {
    checklistCodes.push('application-complete')
  }

  if (stageIndex >= getStageIndex('admitted')) {
    checklistCodes.push('decision-approved')
  }

  if (stageIndex >= getStageIndex('activated')) {
    checklistCodes.push('orientation-booked', 'credential-activation')
  }

  return checklistCodes
}

function getRequiredIntegrationKeysForStage(stage) {
  const stageIndex = getStageIndex(stage)

  if (stageIndex === undefined) {
    return []
  }

  const integrationKeys = []

  if (stageIndex >= getStageIndex('deposit-paid')) {
    integrationKeys.push('billing')
  }

  if (stageIndex >= getStageIndex('activated')) {
    integrationKeys.push('sisSync', 'identityProvisioning')
  }

  return integrationKeys
}

function buildCurrentStageRequirements(record) {
  const stageIndex = getStageIndex(record.stage)
  const requiredDocuments = requiredDocumentTypes.map((type) => ({
    type,
    status: getDocument(record, type)?.status ?? 'missing',
  }))

  return {
    stage: record.stage,
    knownStage: stageIndex !== undefined,
    missingRequiredDocuments:
      stageIndex !== undefined && stageIndex >= getStageIndex('review')
        ? requiredDocuments
            .filter((document) => document.status === 'missing')
            .map((document) => document.type)
        : [],
    unverifiedRequiredDocuments:
      stageIndex !== undefined && stageIndex >= getStageIndex('admitted')
        ? requiredDocuments
            .filter((document) => document.status !== 'verified')
            .map((document) => document.type)
        : [],
    rejectedRequiredDocuments:
      stageIndex !== undefined && stageIndex >= getStageIndex('admitted')
        ? requiredDocuments
            .filter((document) => document.status === 'rejected')
            .map((document) => document.type)
        : [],
    incompleteChecklistCodes: getRequiredChecklistCodesForStage(record.stage).filter(
      (code) => !hasCompletedChecklist(record, code),
    ),
    activeHoldCodes: asArray(record.holds)
      .filter((hold) => hold.status === 'active')
      .map((hold) => hold.code),
    unclearedHoldCodes:
      stageIndex !== undefined &&
      stageIndex >= getStageIndex('deposit-paid') &&
      !hasClearedHold(record, 'deposit-cleared')
        ? ['deposit-cleared']
        : [],
    pendingCriticalIntegrations: getRequiredIntegrationKeysForStage(record.stage).filter(
      (key) => getIntegrationStatus(record, key) !== 'complete',
    ),
    openTaskIds: asArray(record.tasks)
      .filter((task) => task.status !== 'complete')
      .map((task) => task.id),
    blockedTaskIds: asArray(record.tasks)
      .filter((task) => task.status === 'blocked')
      .map((task) => task.id),
    requiresHumanReview:
      stageIndex !== undefined && stageIndex >= getStageIndex('admitted')
        ? !hasApprovedAiReview(record)
        : false,
    missingApprovedAdmitDecision:
      stageIndex !== undefined && stageIndex >= getStageIndex('admitted')
        ? !hasApprovedAdmitDecision(record)
        : false,
  }
}

function buildAuditIntegrityBlockers(record) {
  const blockers = []
  const stageChanges = getAuditStageChanges(record)

  stageChanges.forEach((entry, index) => {
    const previousEntry = stageChanges[index - 1]
    const stagesKnown =
      applicationStages.includes(entry.from) && applicationStages.includes(entry.to)

    if (stagesKnown && !isDirectStageTransition(entry.from, entry.to)) {
      blockers.push(
        makeBlocker(
          'audit',
          'non-sequential-transition',
          `Audit log transition from ${entry.from} to ${entry.to} must follow direct stage progression.`,
          'critical',
        ),
      )
    }

    if (!previousEntry) {
      return
    }

    const previousStagesKnown =
      applicationStages.includes(previousEntry.from) && applicationStages.includes(previousEntry.to)

    if (stagesKnown && previousStagesKnown && previousEntry.to !== entry.from) {
      blockers.push(
        makeBlocker(
          'audit',
          'disconnected-history',
          'Audit log stage changes must form a continuous lifecycle chain.',
          'critical',
        ),
      )
    }

    if (isIsoDate(previousEntry.at) && isIsoDate(entry.at) && Date.parse(previousEntry.at) > Date.parse(entry.at)) {
      blockers.push(
        makeBlocker(
          'audit',
          'out-of-order-timestamp',
          'Audit log timestamps must be chronological.',
          'critical',
        ),
      )
    }
  })

  if (stageReached(record, 'review')) {
    if (stageChanges.length === 0) {
      blockers.push(
        makeBlocker(
          'audit',
          'missing-current-stage-entry',
          'Records at review or later must include a stage-change audit entry for the current stage.',
          'critical',
        ),
      )
    } else if (stageChanges.at(-1)?.to !== record.stage) {
      blockers.push(
        makeBlocker(
          'audit',
          'current-stage-mismatch',
          'Latest stage-change audit entry must match the current record stage.',
          'critical',
        ),
      )
    }
  }

  return blockers
}

function buildCurrentStageIntegrityBlockers(record, requirements = buildCurrentStageRequirements(record)) {
  if (!requirements.knownStage) {
    return [
      makeBlocker(
        'stage',
        'unknown-current-stage',
        `Current stage "${record.stage}" is invalid for integrity evaluation.`,
        'critical',
      ),
    ]
  }

  const blockers = []

  if (stageReached(record, 'review') && requirements.incompleteChecklistCodes.includes('application-complete')) {
    blockers.push(
      makeBlocker(
        'checklist',
        'application-complete',
        'Application Complete must be finished once a record reaches review or later.',
        'critical',
      ),
    )
  }

  if (record.stage === 'review') {
    requirements.missingRequiredDocuments.forEach((type) => {
      blockers.push(
        makeBlocker(
          'document',
          type,
          `${toSentence(type)} must be received once a record reaches review or later.`,
          'critical',
        ),
      )
    })
  }

  if (stageReached(record, 'admitted')) {
    if (requirements.incompleteChecklistCodes.includes('decision-approved')) {
      blockers.push(
        makeBlocker(
          'checklist',
          'decision-approved',
          'Decision Approved must be complete once a record reaches admitted or later.',
          'critical',
        ),
      )
    }

    requirements.unverifiedRequiredDocuments.forEach((type) => {
      blockers.push(
        makeBlocker(
          'document',
          type,
          `${toSentence(type)} must remain verified once a record reaches admitted or later.`,
          'critical',
        ),
      )
    })

    if (requirements.requiresHumanReview) {
      blockers.push(
        makeBlocker(
          'ai-review',
          'human-approval',
          'AI extraction and summary must remain human-approved once a record reaches admitted or later.',
          'critical',
        ),
      )
    }

    if (requirements.missingApprovedAdmitDecision) {
      blockers.push(
        makeBlocker(
          'decision',
          'admit-decision',
          'An admit decision must exist once a record reaches admitted or later.',
          'critical',
        ),
      )
    }
  }

  if (stageReached(record, 'deposit-paid')) {
    if (requirements.unclearedHoldCodes.includes('deposit-cleared')) {
      blockers.push(
        makeBlocker(
          'hold',
          'deposit-cleared',
          'Seat deposit must be cleared once a record reaches deposit paid or later.',
          'critical',
        ),
      )
    }

    if (requirements.pendingCriticalIntegrations.includes('billing')) {
      blockers.push(
        makeBlocker(
          'integration',
          'billing',
          'Billing integration must be complete once a record reaches deposit paid or later.',
          'critical',
        ),
      )
    }
  }

  if (stageReached(record, 'activated')) {
    if (requirements.incompleteChecklistCodes.includes('orientation-booked')) {
      blockers.push(
        makeBlocker(
          'checklist',
          'orientation-booked',
          'Activated records must have Orientation Booked complete.',
          'critical',
        ),
      )
    }

    if (requirements.incompleteChecklistCodes.includes('credential-activation')) {
      blockers.push(
        makeBlocker(
          'checklist',
          'credential-activation',
          'Activated records must have Credential Activation complete.',
          'critical',
        ),
      )
    }

    if (requirements.activeHoldCodes.length > 0) {
      blockers.push(
        makeBlocker('hold', 'active-hold', 'Activated records cannot contain active holds.', 'critical'),
      )
    }

    ;['sisSync', 'identityProvisioning'].forEach((key) => {
      if (requirements.pendingCriticalIntegrations.includes(key)) {
        blockers.push(
          makeBlocker(
            'integration',
            key,
            `Activated records require ${key} to be complete.`,
            'critical',
          ),
        )
      }
    })
  }

  blockers.push(...buildAuditIntegrityBlockers(record))

  return dedupeBlockers(blockers)
}

function buildStageSequenceBlocker(record, targetStage) {
  const currentIndex = getStageIndex(record.stage)
  const targetIndex = getStageIndex(targetStage)

  if (currentIndex === undefined || targetIndex === undefined) {
    return []
  }

  if (targetIndex < currentIndex) {
    return [
      makeBlocker(
        'stage',
        'backward-transition',
        `Backward transition from ${record.stage} to ${targetStage} is not allowed.`,
      ),
    ]
  }

  if (targetIndex > currentIndex + 1) {
    const requiredStages = applicationStages.slice(currentIndex + 1, targetIndex)
    return [
      makeBlocker(
        'stage',
        'sequential-progress',
        `Record must advance through ${requiredStages.join(', ')} before ${targetStage}.`,
      ),
    ]
  }

  return []
}

function buildSchemaBlockers(record) {
  return validateApplicationRecord(record).errors.map((error) =>
    makeBlocker('schema', 'record-invalid', error, 'critical'),
  )
}

function buildReviewGateBlockers(record) {
  const blockers = []

  if (!hasCompletedChecklist(record, 'application-complete')) {
    blockers.push(
      makeBlocker(
        'checklist',
        'application-complete',
        'Application Complete must be complete before routing to review.',
      ),
    )
  }

  requiredDocumentTypes.forEach((type) => {
    const status = getDocument(record, type)?.status
    if (status === 'missing') {
      blockers.push(
        makeBlocker(
          'document',
          type,
          `${toSentence(type)} must be received before review can begin.`,
        ),
      )
    }
  })

  return blockers
}

function buildAdmissionGateBlockers(record) {
  const blockers = []

  if (!hasCompletedChecklist(record, 'decision-approved')) {
    blockers.push(
      makeBlocker(
        'checklist',
        'decision-approved',
        'Decision Approved must be complete before admission can be posted.',
      ),
    )
  }

  if (hasRejectedRequiredDocument(record)) {
    blockers.push(
      makeBlocker(
        'document',
        'rejected-required-document',
        'Required documents contain a rejected item that must be resolved before admission.',
      ),
    )
  }

  requiredDocumentTypes.forEach((type) => {
    if (!hasVerifiedDocument(record, type)) {
      blockers.push(
        makeBlocker(
          'document',
          type,
          `${toSentence(type)} must be verified before admission can be posted.`,
        ),
      )
    }
  })

  if (hasActiveHold(record)) {
    blockers.push(
      makeBlocker('hold', 'active-hold', 'All active holds must be cleared before admission.'),
    )
  }

  if (!hasApprovedAiReview(record)) {
    blockers.push(
      makeBlocker(
        'ai-review',
        'human-approval',
        'AI extraction and summary require human approval at production confidence thresholds.',
      ),
    )
  }

  return blockers
}

function buildDepositGateBlockers(record) {
  const blockers = []

  if (!hasApprovedAdmitDecision(record)) {
    blockers.push(
      makeBlocker(
        'decision',
        'admit-decision',
        'An admit decision is required before a deposit can be recorded.',
      ),
    )
  }

  if (!hasClearedHold(record, 'deposit-cleared')) {
    blockers.push(
      makeBlocker(
        'hold',
        'deposit-cleared',
        'Seat deposit must be cleared before the record can move to deposit paid.',
      ),
    )
  }

  if (getIntegrationStatus(record, 'billing') !== 'complete') {
    blockers.push(
      makeBlocker(
        'integration',
        'billing',
        'Billing integration must confirm the deposit before the record can move to deposit paid.',
      ),
    )
  }

  return blockers
}

function buildActivationGateBlockers(record) {
  const blockers = []

  if (!hasCompletedChecklist(record, 'orientation-booked')) {
    blockers.push(
      makeBlocker(
        'checklist',
        'orientation-booked',
        'Orientation must be booked before activation.',
      ),
    )
  }

  if (!hasCompletedChecklist(record, 'credential-activation')) {
    blockers.push(
      makeBlocker(
        'checklist',
        'credential-activation',
        'Credential activation must be complete before activation.',
      ),
    )
  }

  if (!allRequiredDocumentsVerified(record)) {
    blockers.push(
      makeBlocker(
        'document',
        'required-documents',
        'All required documents must be verified before activation.',
      ),
    )
  }

  if (hasActiveHold(record)) {
    blockers.push(
      makeBlocker('hold', 'active-hold', 'All active holds must be cleared before activation.'),
    )
  }

  if (!hasClearedHold(record, 'deposit-cleared')) {
    blockers.push(
      makeBlocker(
        'hold',
        'deposit-cleared',
        'Seat deposit must remain cleared before activation.',
      ),
    )
  }

  if (!hasApprovedAdmitDecision(record)) {
    blockers.push(
      makeBlocker(
        'decision',
        'admit-decision',
        'An admit decision is required before activation.',
      ),
    )
  }

  ;['sisSync', 'identityProvisioning'].forEach((key) => {
    if (getIntegrationStatus(record, key) !== 'complete') {
      blockers.push(
        makeBlocker(
          'integration',
          key,
          `${toSentence(key)} must be complete before activation.`,
        ),
      )
    }
  })

  return blockers
}

function buildTargetStageBlockers(record, targetStage) {
  const blockers = []
  const targetIndex = getStageIndex(targetStage)

  if (targetIndex >= getStageIndex('review')) {
    blockers.push(...buildReviewGateBlockers(record))
  }

  if (targetIndex >= getStageIndex('admitted')) {
    blockers.push(...buildAdmissionGateBlockers(record))
  }

  if (targetIndex >= getStageIndex('deposit-paid')) {
    blockers.push(...buildDepositGateBlockers(record))
  }

  if (targetIndex >= getStageIndex('activated')) {
    blockers.push(...buildActivationGateBlockers(record))
  }

  return blockers
}

function dedupeBlockers(blockers) {
  const seen = new Set()

  return blockers.filter((blocker) => {
    const key = `${blocker.category}:${blocker.code}:${blocker.label}`
    if (seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

function getNextStage(stage) {
  const nextStages = stageTransitions[stage]
  return nextStages?.[0] ?? null
}

function getStudentDisplayName(record) {
  const firstName = record.student?.firstName ?? ''
  const lastName = record.student?.lastName ?? ''
  return `${firstName} ${lastName}`.trim()
}

function buildStageGateStatus(record, stage) {
  if (stageReached(record, stage)) {
    return {
      label: `${toSentence(stage)} gate`,
      status: 'pass',
      detail: `Record has already reached ${stage}.`,
    }
  }

  const evaluation = canAdvanceToStage(record, stage)

  return {
    label: `${toSentence(stage)} gate`,
    status: evaluation.allowed ? 'ready' : 'blocked',
    detail: evaluation.blockerMessages[0] ?? `Record can advance to ${stage}.`,
  }
}

export const sampleApplications = Object.freeze([
  {
    id: 'APP-2026-0142',
    stage: 'deposit-paid',
    priority: 'standard',
    submittedAt: '2026-02-18T10:12:00Z',
    term: 'Fall 2026',
    program: 'B.S. Computer Science',
    student: {
      id: 'STU-8821',
      firstName: 'Maya',
      lastName: 'Patel',
      email: 'maya.patel@example.edu',
      residency: 'KY',
      applicantType: 'transfer',
    },
    documents: [
      { type: 'transcript', status: 'verified', required: true, updatedAt: '2026-02-20T14:05:00Z' },
      { type: 'residency-proof', status: 'verified', required: true, updatedAt: '2026-02-22T09:30:00Z' },
      {
        type: 'immunization-record',
        status: 'verified',
        required: true,
        updatedAt: '2026-03-03T16:45:00Z',
      },
      { type: 'essay', status: 'verified', required: false, updatedAt: '2026-02-18T10:14:00Z' },
    ],
    checklist: [
      { code: 'application-complete', status: 'complete', dueAt: '2026-02-20T23:59:00Z' },
      { code: 'decision-approved', status: 'complete', dueAt: '2026-02-28T23:59:00Z' },
      { code: 'orientation-booked', status: 'complete', dueAt: '2026-04-15T23:59:00Z' },
      { code: 'credential-activation', status: 'complete', dueAt: '2026-04-20T23:59:00Z' },
    ],
    holds: [
      { code: 'deposit-cleared', status: 'cleared', reason: 'Seat deposit received.' },
      { code: 'billing-plan', status: 'cleared', reason: 'Payment option confirmed.' },
    ],
    decisions: [
      {
        type: 'admit',
        approvedBy: 'registrar@institution.edu',
        approvedAt: '2026-02-27T18:20:00Z',
      },
    ],
    aiReview: {
      summaryConfidence: 0.94,
      extractionConfidence: 0.92,
      humanApproved: true,
      lastReviewedAt: '2026-03-03T16:52:00Z',
    },
    integrations: {
      crmSync: 'complete',
      sisSync: 'complete',
      identityProvisioning: 'complete',
      billing: 'complete',
    },
    tasks: [
      {
        id: 'TASK-1101',
        label: 'Confirm issued campus credentials',
        owner: 'identity-ops',
        status: 'complete',
      },
    ],
    auditLog: [
      {
        type: 'stage-change',
        from: 'review',
        to: 'admitted',
        actor: 'registrar@institution.edu',
        at: '2026-02-27T18:20:00Z',
      },
      {
        type: 'stage-change',
        from: 'admitted',
        to: 'deposit-paid',
        actor: 'system',
        at: '2026-03-01T12:00:00Z',
      },
    ],
  },
  {
    id: 'APP-2026-0188',
    stage: 'review',
    priority: 'high',
    submittedAt: '2026-02-26T12:18:00Z',
    term: 'Fall 2026',
    program: 'B.A. Psychology',
    student: {
      id: 'STU-9183',
      firstName: 'Jordan',
      lastName: 'Lee',
      email: 'jordan.lee@example.edu',
      residency: 'IN',
      applicantType: 'first-year',
    },
    documents: [
      { type: 'transcript', status: 'received', required: true, updatedAt: '2026-02-26T12:20:00Z' },
      { type: 'residency-proof', status: 'verified', required: true, updatedAt: '2026-02-27T10:00:00Z' },
      { type: 'immunization-record', status: 'received', required: true, updatedAt: '2026-02-26T12:20:00Z' },
    ],
    checklist: [
      { code: 'application-complete', status: 'complete', dueAt: '2026-02-27T23:59:00Z' },
      { code: 'decision-approved', status: 'open', dueAt: '2026-03-08T23:59:00Z' },
      { code: 'orientation-booked', status: 'open', dueAt: '2026-04-12T23:59:00Z' },
      { code: 'credential-activation', status: 'open', dueAt: '2026-04-18T23:59:00Z' },
    ],
    holds: [{ code: 'residency-exception', status: 'active', reason: 'Out-of-state review pending.' }],
    decisions: [],
    aiReview: {
      summaryConfidence: 0.74,
      extractionConfidence: 0.62,
      humanApproved: false,
      lastReviewedAt: '2026-02-27T10:05:00Z',
    },
    integrations: {
      crmSync: 'complete',
      sisSync: 'not-started',
      identityProvisioning: 'not-started',
      billing: 'not-started',
    },
    tasks: [
      {
        id: 'TASK-1102',
        label: 'Resolve transcript confidence issue',
        owner: 'admissions-review',
        status: 'open',
      },
      {
        id: 'TASK-1103',
        label: 'Review residency exception',
        owner: 'registrar',
        status: 'open',
      },
    ],
    auditLog: [
      {
        type: 'stage-change',
        from: 'applicant',
        to: 'review',
        actor: 'system',
        at: '2026-02-26T12:18:00Z',
      },
    ],
  },
  {
    id: 'APP-2026-0215',
    stage: 'admitted',
    priority: 'urgent',
    submittedAt: '2026-02-10T09:00:00Z',
    term: 'Fall 2026',
    program: 'B.B.A. Marketing',
    student: {
      id: 'STU-9325',
      firstName: 'Avery',
      lastName: 'Nguyen',
      email: 'avery.nguyen@example.edu',
      residency: 'KY',
      applicantType: 'first-year',
    },
    documents: [
      { type: 'transcript', status: 'verified', required: true, updatedAt: '2026-02-13T14:00:00Z' },
      { type: 'residency-proof', status: 'verified', required: true, updatedAt: '2026-02-13T15:00:00Z' },
      {
        type: 'immunization-record',
        status: 'verified',
        required: true,
        updatedAt: '2026-02-14T11:00:00Z',
      },
    ],
    checklist: [
      { code: 'application-complete', status: 'complete', dueAt: '2026-02-12T23:59:00Z' },
      { code: 'decision-approved', status: 'complete', dueAt: '2026-02-18T23:59:00Z' },
      { code: 'orientation-booked', status: 'open', dueAt: '2026-04-10T23:59:00Z' },
      { code: 'credential-activation', status: 'open', dueAt: '2026-04-17T23:59:00Z' },
    ],
    holds: [{ code: 'deposit-cleared', status: 'active', reason: 'Seat deposit outstanding.' }],
    decisions: [
      {
        type: 'admit',
        approvedBy: 'director.admissions@institution.edu',
        approvedAt: '2026-02-18T17:10:00Z',
      },
    ],
    aiReview: {
      summaryConfidence: 0.9,
      extractionConfidence: 0.88,
      humanApproved: true,
      lastReviewedAt: '2026-02-18T16:50:00Z',
    },
    integrations: {
      crmSync: 'complete',
      sisSync: 'pending',
      identityProvisioning: 'not-started',
      billing: 'pending',
    },
    tasks: [
      {
        id: 'TASK-1110',
        label: 'Collect seat deposit',
        owner: 'student-financial-services',
        status: 'in-progress',
      },
    ],
    auditLog: [
      {
        type: 'stage-change',
        from: 'review',
        to: 'admitted',
        actor: 'director.admissions@institution.edu',
        at: '2026-02-18T17:10:00Z',
      },
    ],
  },
])

export function validateApplicationRecord(record) {
  const errors = []
  const warnings = []

  if (!record || typeof record !== 'object') {
    return {
      valid: false,
      errors: ['Application record must be an object.'],
      warnings,
    }
  }

  if (!APPLICATION_ID_PATTERN.test(record.id ?? '')) {
    errors.push('Application id must match APP-YYYY-NNNN.')
  }

  if (!applicationStages.includes(record.stage)) {
    errors.push(`Application stage "${record.stage}" is invalid.`)
  }

  if (!priorityLevels.includes(record.priority)) {
    errors.push(`Application priority "${record.priority}" is invalid.`)
  }

  if (!isNonEmptyString(record.term)) {
    errors.push('Academic term is required.')
  }

  if (!isNonEmptyString(record.program)) {
    errors.push('Program is required.')
  }

  if (!isIsoDate(record.submittedAt)) {
    errors.push('submittedAt must be an ISO date string.')
  }

  if (!STUDENT_ID_PATTERN.test(record.student?.id ?? '')) {
    errors.push('Student id must match STU-NNNN.')
  }

  if (!isNonEmptyString(record.student?.firstName) || !isNonEmptyString(record.student?.lastName)) {
    errors.push('Student firstName and lastName are required.')
  }

  if (!EMAIL_PATTERN.test(record.student?.email ?? '')) {
    errors.push('Student email must be a valid email address.')
  }

  const documentTypes = new Set()
  asArray(record.documents).forEach((document) => {
    if (!isNonEmptyString(document.type)) {
      errors.push('Every document must include a type.')
    }

    if (documentTypes.has(document.type)) {
      errors.push(`Document type "${document.type}" is duplicated.`)
    }
    documentTypes.add(document.type)

    if (!documentStatuses.includes(document.status)) {
      errors.push(`Document ${document.type} has invalid status "${document.status}".`)
    }

    if (typeof document.required !== 'boolean') {
      errors.push(`Document ${document.type} must declare whether it is required.`)
    }

    if (!isIsoDate(document.updatedAt)) {
      errors.push(`Document ${document.type} must include a valid updatedAt timestamp.`)
    }
  })

  requiredDocumentTypes.forEach((type) => {
    if (!documentTypes.has(type)) {
      errors.push(`Required document type "${type}" is missing from the record.`)
    }
  })

  const checklistCodes = new Set()
  asArray(record.checklist).forEach((item) => {
    if (!isNonEmptyString(item.code)) {
      errors.push('Every checklist item must include a code.')
    }

    if (checklistCodes.has(item.code)) {
      errors.push(`Checklist item "${item.code}" is duplicated.`)
    }
    checklistCodes.add(item.code)

    if (!checklistStatuses.includes(item.status)) {
      errors.push(`Checklist item ${item.code} has invalid status "${item.status}".`)
    }

    if (!isIsoDate(item.dueAt)) {
      errors.push(`Checklist item ${item.code} must include a valid dueAt timestamp.`)
    }
  })

  requiredChecklistCodes.forEach((code) => {
    if (!checklistCodes.has(code)) {
      errors.push(`Required checklist item "${code}" is missing from the record.`)
    }
  })

  const holdCodes = new Set()
  asArray(record.holds).forEach((hold) => {
    if (!isNonEmptyString(hold.code)) {
      errors.push('Every hold must include a code.')
    }

    if (holdCodes.has(hold.code)) {
      errors.push(`Hold "${hold.code}" is duplicated.`)
    }
    holdCodes.add(hold.code)

    if (!holdStatuses.includes(hold.status)) {
      errors.push(`Hold ${hold.code} has invalid status "${hold.status}".`)
    }

    if (!isNonEmptyString(hold.reason)) {
      errors.push(`Hold ${hold.code} must include a reason.`)
    }
  })

  asArray(record.decisions).forEach((decision, index) => {
    if (!decisionTypes.includes(decision.type)) {
      errors.push(`Decision at index ${index} has invalid type "${decision.type}".`)
    }

    if (!isNonEmptyString(decision.approvedBy)) {
      errors.push(`Decision ${decision.type} must include approvedBy.`)
    }

    if (!isIsoDate(decision.approvedAt)) {
      errors.push(`Decision ${decision.type} must include a valid approvedAt timestamp.`)
    }
  })

  if (!record.aiReview || typeof record.aiReview !== 'object') {
    errors.push('aiReview is required.')
  } else {
    const { summaryConfidence, extractionConfidence, humanApproved, lastReviewedAt } = record.aiReview

    if (typeof summaryConfidence !== 'number' || summaryConfidence < 0 || summaryConfidence > 1) {
      errors.push('aiReview.summaryConfidence must be between 0 and 1.')
    }

    if (
      typeof extractionConfidence !== 'number' ||
      extractionConfidence < 0 ||
      extractionConfidence > 1
    ) {
      errors.push('aiReview.extractionConfidence must be between 0 and 1.')
    }

    if (typeof humanApproved !== 'boolean') {
      errors.push('aiReview.humanApproved must be a boolean.')
    }

    if (!isIsoDate(lastReviewedAt)) {
      errors.push('aiReview.lastReviewedAt must be an ISO date string.')
    }

    if (humanApproved && summaryConfidence < 0.8) {
      warnings.push('AI summary is human-approved but summaryConfidence is below 0.8.')
    }
  }

  criticalIntegrationKeys.forEach((key) => {
    if (!integrationStatuses.includes(record.integrations?.[key])) {
      errors.push(`Integration ${key} has invalid or missing status.`)
    }
  })

  asArray(record.tasks).forEach((task) => {
    if (!isNonEmptyString(task.id)) {
      errors.push('Every task must include an id.')
    }

    if (!isNonEmptyString(task.label)) {
      errors.push(`Task ${task.id ?? 'unknown'} must include a label.`)
    }

    if (!isNonEmptyString(task.owner)) {
      errors.push(`Task ${task.id ?? 'unknown'} must include an owner.`)
    }

    if (!taskStatuses.includes(task.status)) {
      errors.push(`Task ${task.id ?? 'unknown'} has invalid status "${task.status}".`)
    }
  })

  asArray(record.auditLog).forEach((entry, index) => {
    validateAuditEntry(entry, index, errors)
  })

  if (applicationStages.includes(record.stage)) {
    buildCurrentStageIntegrityBlockers(record).forEach((blocker) => {
      errors.push(blocker.label)
    })
  }

  const dedupedErrors = dedupeMessages(errors)
  const dedupedWarnings = dedupeMessages(warnings)

  return {
    valid: dedupedErrors.length === 0,
    errors: dedupedErrors,
    warnings: dedupedWarnings,
  }
}

export function validateApplicationSet(records) {
  if (!Array.isArray(records)) {
    return {
      valid: false,
      errors: ['Application set must be an array.'],
      warnings: [],
    }
  }

  const errors = []
  const warnings = []
  const seenIds = new Set()

  records.forEach((record) => {
    const validation = validateApplicationRecord(record)

    validation.errors.forEach((error) => {
      errors.push(`${record?.id ?? 'unknown'}: ${error}`)
    })

    validation.warnings.forEach((warning) => {
      warnings.push(`${record?.id ?? 'unknown'}: ${warning}`)
    })

    if (seenIds.has(record?.id)) {
      errors.push(`Duplicate application id detected: ${record.id}.`)
    }
    seenIds.add(record?.id)
  })

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

export function selectCurrentStageRequirements(record) {
  return buildCurrentStageRequirements(record)
}

export function evaluateCurrentStageIntegrity(record) {
  const requirements = buildCurrentStageRequirements(record)
  const blockers = buildCurrentStageIntegrityBlockers(record, requirements)

  return {
    valid: blockers.length === 0,
    stage: record.stage,
    requirements,
    blockers,
    blockerMessages: blockers.map((blocker) => blocker.label),
  }
}

export function selectDocumentInteractions(record) {
  const nextStage = getNextStage(record.stage)

  return getRequiredDocumentRecords(record).map((document) => {
    const latestAuditEntry = getLatestAuditEntry(
      record,
      (entry) => entry.type === 'document-status-change' && entry.documentType === document.type,
    )

    return {
      type: document.type,
      status: document.status,
      required: document.required === true,
      updatedAt: document.updatedAt ?? null,
      synthetic: document.synthetic === true,
      received: document.status !== 'missing',
      verified: document.status === 'verified',
      rejected: document.status === 'rejected',
      requiresAttention:
        (document.required === true && document.status !== 'verified') ||
        document.status === 'received' ||
        document.status === 'rejected',
      blocksCurrentStageIntegrity: documentBlocksReachedStage(document, record.stage),
      blocksNextStage: nextStage ? documentBlocksTargetStage(document, nextStage) : false,
      blocksActivation: documentBlocksTargetStage(document, 'activated'),
      lastChangedAt: latestAuditEntry?.at ?? document.updatedAt ?? null,
      lastChangedBy: latestAuditEntry?.actor ?? null,
    }
  })
}

export function selectChecklistInteractions(record) {
  const nextStage = getNextStage(record.stage)

  return getRequiredChecklistItems(record).map((item) => {
    const latestAuditEntry = getLatestAuditEntry(
      record,
      (entry) => entry.type === 'checklist-status-change' && entry.checklistCode === item.code,
    )

    return {
      code: item.code,
      status: item.status,
      dueAt: item.dueAt ?? null,
      synthetic: item.synthetic === true,
      complete: item.status === 'complete',
      requiresAttention: item.status !== 'complete',
      blocksCurrentStageIntegrity: checklistBlocksStage(item, record.stage),
      blocksNextStage: nextStage ? checklistBlocksStage(item, nextStage) : false,
      blocksActivation: checklistBlocksStage(item, 'activated'),
      lastChangedAt: latestAuditEntry?.at ?? null,
      lastChangedBy: latestAuditEntry?.actor ?? null,
    }
  })
}

export function selectHoldInteractions(record) {
  const nextStage = getNextStage(record.stage)

  return asArray(record.holds).map((hold) => {
    const latestAuditEntry = getLatestAuditEntry(
      record,
      (entry) => entry.type === 'hold-status-change' && entry.holdCode === hold.code,
    )

    return {
      code: hold.code,
      status: hold.status,
      reason: hold.reason,
      active: hold.status === 'active',
      cleared: hold.status === 'cleared',
      requiresAttention: hold.status === 'active',
      blocksCurrentStageIntegrity: holdBlocksReachedStage(hold, record.stage),
      blocksNextStage: nextStage ? holdBlocksTargetStage(hold, nextStage) : false,
      blocksActivation: holdBlocksTargetStage(hold, 'activated'),
      lastChangedAt: latestAuditEntry?.at ?? null,
      lastChangedBy: latestAuditEntry?.actor ?? null,
    }
  })
}

export function selectTaskInteractions(record) {
  return asArray(record.tasks).map((task) => {
    const latestAuditEntry = getLatestAuditEntry(
      record,
      (entry) => entry.type === 'task-update' && entry.taskId === task.id,
    )

    return {
      id: task.id,
      label: task.label,
      owner: task.owner,
      status: task.status,
      complete: task.status === 'complete',
      blocked: task.status === 'blocked',
      requiresAttention: task.status !== 'complete',
      blocksOperationalFollowThrough: task.status !== 'complete',
      severity: task.status === 'blocked' ? 'high' : task.status === 'complete' ? 'none' : 'medium',
      lastChangedAt: latestAuditEntry?.at ?? null,
      lastChangedBy: latestAuditEntry?.actor ?? null,
    }
  })
}

export function getBlockingItems(record, targetStage = 'activated') {
  const blockers = []

  if (!applicationStages.includes(targetStage)) {
    return [
      makeBlocker(
        'stage',
        'unknown-target-stage',
        `Unknown target stage "${targetStage}".`,
        'critical',
      ),
    ]
  }

  blockers.push(...buildSchemaBlockers(record))
  blockers.push(...buildStageSequenceBlocker(record, targetStage))
  blockers.push(...buildTargetStageBlockers(record, targetStage))

  return dedupeBlockers(blockers)
}

export function canAdvanceToStage(record, targetStage) {
  const blockers = getBlockingItems(record, targetStage)

  return {
    allowed: blockers.length === 0,
    blockers,
    blockerMessages: blockers.map((blocker) => blocker.label),
  }
}

export function canTransitionDirectly(record, targetStage) {
  const expectedNextStage = getNextStage(record.stage)

  if (!applicationStages.includes(targetStage)) {
    return {
      allowed: false,
      blockers: [makeBlocker('stage', 'unknown-target-stage', `Unknown target stage "${targetStage}".`)],
      blockerMessages: [`Unknown target stage "${targetStage}".`],
    }
  }

  if (expectedNextStage !== targetStage) {
    return {
      allowed: false,
      blockers: [
        makeBlocker(
          'stage',
          'direct-transition',
          `Cannot move directly from ${record.stage} to ${targetStage}.`,
        ),
      ],
      blockerMessages: [`Cannot move directly from ${record.stage} to ${targetStage}.`],
    }
  }

  return canAdvanceToStage(record, targetStage)
}

export function advanceApplication(record, targetStage, actor, at = new Date().toISOString()) {
  if (!isNonEmptyString(actor)) {
    return {
      advanced: false,
      blockers: [makeBlocker('actor', 'missing-actor', 'Actor is required for stage changes.')],
      blockerMessages: ['Actor is required for stage changes.'],
      record,
    }
  }

  if (!isIsoDate(at)) {
    return {
      advanced: false,
      blockers: [makeBlocker('timestamp', 'invalid-at', 'Stage change timestamp must be ISO 8601.')],
      blockerMessages: ['Stage change timestamp must be ISO 8601.'],
      record,
    }
  }

  const nextStage = canTransitionDirectly(record, targetStage)

  if (!nextStage.allowed) {
    return {
      advanced: false,
      blockers: nextStage.blockers,
      blockerMessages: nextStage.blockerMessages,
      record,
    }
  }

  const nextRecord = structuredClone(record)
  nextRecord.stage = targetStage
  nextRecord.auditLog = [
    ...asArray(nextRecord.auditLog),
    {
      type: 'stage-change',
      from: record.stage,
      to: targetStage,
      actor,
      at,
    },
  ]

  return {
    advanced: true,
    blockers: [],
    blockerMessages: [],
    record: nextRecord,
  }
}

export function receiveDocument(record, documentType, actor, at = new Date().toISOString()) {
  const invalidContext = validateMutationContext(
    record,
    'received',
    actor,
    at,
    'Actor is required for document receipt.',
    'Document receipt timestamp must be ISO 8601.',
  )

  if (invalidContext) {
    return invalidContext
  }

  if (!isNonEmptyString(documentType)) {
    return buildMutationResult('received', false, record, [
      makeBlocker('document', 'missing-document-type', 'Document type is required for receipt.'),
    ])
  }

  const document = getDocument(record, documentType)

  if (!document) {
    return buildMutationResult('received', false, record, [
      makeBlocker(
        'document',
        'unknown-document',
        `Document ${documentType} does not exist on the record.`,
      ),
    ])
  }

  if (document.status === 'received') {
    return buildMutationResult('received', false, record, [
      makeBlocker(
        'document',
        'already-received',
        `${toSentence(documentType)} is already marked as received.`,
      ),
    ])
  }

  if (document.status === 'verified') {
    return buildMutationResult('received', false, record, [
      makeBlocker(
        'document',
        'already-verified',
        `${toSentence(documentType)} is already verified.`,
      ),
    ])
  }

  const nextRecord = structuredClone(record)
  const nextDocument = nextRecord.documents.find((item) => item.type === documentType)

  nextDocument.status = 'received'
  nextDocument.updatedAt = at

  return buildMutationResult(
    'received',
    true,
    appendAuditEntry(nextRecord, {
      type: 'document-status-change',
      documentType,
      fromStatus: document.status,
      toStatus: 'received',
      actor,
      at,
    }),
  )
}

export function verifyDocument(record, documentType, actor, at = new Date().toISOString()) {
  const invalidContext = validateMutationContext(
    record,
    'verified',
    actor,
    at,
    'Actor is required for document verification.',
    'Document verification timestamp must be ISO 8601.',
  )

  if (invalidContext) {
    return invalidContext
  }

  if (!isNonEmptyString(documentType)) {
    return buildMutationResult('verified', false, record, [
      makeBlocker(
        'document',
        'missing-document-type',
        'Document type is required for verification.',
      ),
    ])
  }

  const document = getDocument(record, documentType)

  if (!document) {
    return buildMutationResult('verified', false, record, [
      makeBlocker(
        'document',
        'unknown-document',
        `Document ${documentType} does not exist on the record.`,
      ),
    ])
  }

  if (document.status === 'verified') {
    return buildMutationResult('verified', false, record, [
      makeBlocker(
        'document',
        'already-verified',
        `${toSentence(documentType)} is already verified.`,
      ),
    ])
  }

  if (document.status === 'missing') {
    return buildMutationResult('verified', false, record, [
      makeBlocker(
        'document',
        'document-missing',
        `${toSentence(documentType)} must be received before it can be verified.`,
      ),
    ])
  }

  if (document.status === 'rejected') {
    return buildMutationResult('verified', false, record, [
      makeBlocker(
        'document',
        'document-rejected',
        `${toSentence(documentType)} must be re-received before it can be verified.`,
      ),
    ])
  }

  const nextRecord = structuredClone(record)
  const nextDocument = nextRecord.documents.find((item) => item.type === documentType)

  nextDocument.status = 'verified'
  nextDocument.updatedAt = at

  return buildMutationResult(
    'verified',
    true,
    appendAuditEntry(nextRecord, {
      type: 'document-status-change',
      documentType,
      fromStatus: document.status,
      toStatus: 'verified',
      actor,
      at,
    }),
  )
}

export function completeChecklistItem(record, code, actor, at = new Date().toISOString()) {
  const invalidContext = validateMutationContext(
    record,
    'completed',
    actor,
    at,
    'Actor is required for checklist completion.',
    'Checklist completion timestamp must be ISO 8601.',
  )

  if (invalidContext) {
    return invalidContext
  }

  if (!isNonEmptyString(code)) {
    return buildMutationResult('completed', false, record, [
      makeBlocker('checklist', 'missing-checklist-code', 'Checklist code is required for completion.'),
    ])
  }

  const checklistItem = getChecklistItem(record, code)

  if (!checklistItem) {
    return buildMutationResult('completed', false, record, [
      makeBlocker(
        'checklist',
        'unknown-checklist-item',
        `Checklist item ${code} does not exist on the record.`,
      ),
    ])
  }

  if (checklistItem.status === 'complete') {
    return buildMutationResult('completed', false, record, [
      makeBlocker(
        'checklist',
        'already-complete',
        `${toSentence(code)} is already complete.`,
      ),
    ])
  }

  const nextRecord = structuredClone(record)
  const nextItem = nextRecord.checklist.find((item) => item.code === code)

  nextItem.status = 'complete'

  return buildMutationResult(
    'completed',
    true,
    appendAuditEntry(nextRecord, {
      type: 'checklist-status-change',
      checklistCode: code,
      fromStatus: checklistItem.status,
      toStatus: 'complete',
      actor,
      at,
    }),
  )
}

export function updateTask(record, taskId, updates, actor, at = new Date().toISOString()) {
  const invalidContext = validateMutationContext(
    record,
    'updated',
    actor,
    at,
    'Actor is required for task updates.',
    'Task update timestamp must be ISO 8601.',
  )

  if (invalidContext) {
    return invalidContext
  }

  if (!isNonEmptyString(taskId)) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'missing-task-id', 'Task id is required for task updates.'),
    ])
  }

  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'invalid-updates', 'Task updates must be provided as an object.'),
    ])
  }

  const allowedKeys = ['status', 'owner', 'label']
  const requestedKeys = Object.keys(updates)

  if (requestedKeys.length === 0) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'empty-updates', 'At least one task field must be provided for updates.'),
    ])
  }

  const unsupportedKeys = requestedKeys.filter((key) => !allowedKeys.includes(key))

  if (unsupportedKeys.length > 0) {
    return buildMutationResult('updated', false, record, [
      makeBlocker(
        'task',
        'unsupported-task-field',
        `Unsupported task update fields: ${unsupportedKeys.join(', ')}.`,
      ),
    ])
  }

  const task = getTask(record, taskId)

  if (!task) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'unknown-task', `Task ${taskId} does not exist on the record.`),
    ])
  }

  if ('status' in updates && !taskStatuses.includes(updates.status)) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'invalid-task-status', `Task ${taskId} has invalid status "${updates.status}".`),
    ])
  }

  if ('owner' in updates && !isNonEmptyString(updates.owner)) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'invalid-task-owner', `Task ${taskId} owner must be a non-empty string.`),
    ])
  }

  if ('label' in updates && !isNonEmptyString(updates.label)) {
    return buildMutationResult('updated', false, record, [
      makeBlocker('task', 'invalid-task-label', `Task ${taskId} label must be a non-empty string.`),
    ])
  }

  const changes = {}

  allowedKeys.forEach((key) => {
    if (!(key in updates) || updates[key] === task[key]) {
      return
    }

    changes[key] = {
      from: task[key],
      to: updates[key],
    }
  })

  if (Object.keys(changes).length === 0) {
    return buildMutationResult('updated', false, record, [
      makeBlocker(
        'task',
        'no-task-change',
        `Task ${taskId} already matches the requested values.`,
      ),
    ])
  }

  const nextRecord = structuredClone(record)
  const nextTask = nextRecord.tasks.find((item) => item.id === taskId)

  Object.entries(changes).forEach(([key, change]) => {
    nextTask[key] = change.to
  })

  return buildMutationResult(
    'updated',
    true,
    appendAuditEntry(nextRecord, {
      type: 'task-update',
      taskId,
      actor,
      at,
      changes,
    }),
  )
}

export function clearHold(record, code, actor, at = new Date().toISOString()) {
  const invalidContext = validateMutationContext(
    record,
    'cleared',
    actor,
    at,
    'Actor is required for hold clearance.',
    'Hold clearance timestamp must be ISO 8601.',
  )

  if (invalidContext) {
    return invalidContext
  }

  if (!isNonEmptyString(code)) {
    return buildMutationResult('cleared', false, record, [
      makeBlocker('hold', 'missing-hold-code', 'Hold code is required for hold clearance.'),
    ])
  }

  const hold = getHold(record, code)

  if (!hold) {
    return buildMutationResult('cleared', false, record, [
      makeBlocker('hold', 'unknown-hold', `Hold ${code} does not exist on the record.`),
    ])
  }

  if (hold.status === 'cleared') {
    return buildMutationResult('cleared', false, record, [
      makeBlocker('hold', 'already-cleared', `${toSentence(code)} is already cleared.`),
    ])
  }

  const nextRecord = structuredClone(record)
  const nextHold = nextRecord.holds.find((item) => item.code === code)

  nextHold.status = 'cleared'

  return buildMutationResult(
    'cleared',
    true,
    appendAuditEntry(nextRecord, {
      type: 'hold-status-change',
      holdCode: code,
      fromStatus: hold.status,
      toStatus: 'cleared',
      actor,
      at,
    }),
  )
}

export function buildOperationalAlerts(record) {
  const alerts = []

  criticalIntegrationKeys.forEach((key) => {
    const status = getIntegrationStatus(record, key)
    if (status !== 'complete') {
      alerts.push(
        makeBlocker(
          'integration',
          key,
          `${toSentence(key)} is ${status.replaceAll('-', ' ')}.`,
          status === 'failed' ? 'critical' : 'medium',
        ),
      )
    }
  })

  asArray(record.tasks)
    .filter((task) => task.status !== 'complete')
    .forEach((task) => {
      alerts.push(
        makeBlocker(
          'task',
          task.id,
          `${task.label} is ${task.status.replaceAll('-', ' ')}.`,
          task.status === 'blocked' ? 'high' : 'medium',
        ),
      )
    })

  if (!hasApprovedAiReview(record)) {
    alerts.push(
      makeBlocker(
        'ai-review',
        'manual-review',
        'AI output still needs review before staff should rely on it for decisions.',
        'medium',
      ),
    )
  }

  return alerts
}

export function buildFlowReadiness(record) {
  const validation = validateApplicationRecord(record)
  const currentStageIntegrity = evaluateCurrentStageIntegrity(record)
  const activationGate = canAdvanceToStage(record, 'activated')
  const operationalAlerts = buildOperationalAlerts(record)
  const integrationReady =
    getIntegrationStatus(record, 'crmSync') === 'complete' &&
    getIntegrationStatus(record, 'billing') === 'complete' &&
    (!stageReached(record, 'deposit-paid') ||
      (getIntegrationStatus(record, 'sisSync') === 'complete' &&
        getIntegrationStatus(record, 'identityProvisioning') === 'complete'))

  return [
    {
      label: 'Record schema validation',
      status: validation.valid ? 'pass' : 'fail',
      detail: validation.valid ? 'Record passes structural validation.' : validation.errors[0],
    },
    {
      label: 'Current stage integrity',
      status: currentStageIntegrity.valid ? 'pass' : 'fail',
      detail: currentStageIntegrity.valid
        ? `Record satisfies the persisted requirements for ${record.stage}.`
        : currentStageIntegrity.blockerMessages[0],
    },
    {
      label: 'AI governance',
      status: hasApprovedAiReview(record) ? 'pass' : 'warn',
      detail: hasApprovedAiReview(record)
        ? 'AI extraction and summary have approved human review.'
        : 'AI output requires human review or stronger confidence before irreversible actions.',
    },
    {
      label: 'Critical integrations',
      status: integrationReady ? 'pass' : 'warn',
      detail: integrationReady
        ? 'Critical downstream integrations are ready for the current lifecycle point.'
        : 'One or more downstream integrations still need completion.',
    },
    {
      label: 'Operational follow-through',
      status: operationalAlerts.length === 0 ? 'pass' : 'warn',
      detail:
        operationalAlerts[0]?.label ??
        'No pending tasks or downstream follow-through items are outstanding.',
    },
    buildStageGateStatus(record, 'review'),
    buildStageGateStatus(record, 'admitted'),
    buildStageGateStatus(record, 'deposit-paid'),
    {
      label: 'Activation gate',
      status: stageReached(record, 'activated')
        ? 'pass'
        : activationGate.allowed
          ? 'ready'
          : 'blocked',
      detail: stageReached(record, 'activated')
        ? 'Record has already reached activated.'
        : activationGate.blockerMessages[0] ?? 'Record can advance to activated.',
    },
  ]
}

function getRiskLevel(score) {
  if (score >= 40) {
    return 'critical'
  }
  if (score >= 24) {
    return 'elevated'
  }
  return 'routine'
}

export function buildOperatorQueue(records) {
  return [...records]
    .map((record) => {
      const validation = validateApplicationRecord(record)
      const nextStage = getNextStage(record.stage)
      const nextStepEvaluation = nextStage
        ? canAdvanceToStage(record, nextStage)
        : { allowed: true, blockers: [], blockerMessages: [] }
      const activation = canAdvanceToStage(record, 'activated')
      const openTasks = asArray(record.tasks).filter((task) => task.status !== 'complete').length
      const score =
        validation.errors.length * 20 +
        nextStepEvaluation.blockers.length * 12 +
        activation.blockers.length * 2 +
        openTasks * 3 +
        (record.priority === 'urgent' ? 10 : record.priority === 'high' ? 6 : 0) +
        ((1 - (record.aiReview?.extractionConfidence ?? 0)) * 10)

      return {
        id: record.id,
        student: getStudentDisplayName(record),
        stage: record.stage,
        nextStage,
        program: record.program,
        term: record.term,
        blockers: nextStepEvaluation.blockers.length,
        nextAction:
          nextStepEvaluation.blockerMessages[0] ??
          (nextStage ? `Ready to advance to ${nextStage}.` : 'Admissions flow is complete.'),
        readiness: buildFlowReadiness(record),
        riskLevel: getRiskLevel(score),
        score,
      }
    })
    .sort((first, second) => second.score - first.score)
}

export function summarizeApplication(record) {
  const nextStage = getNextStage(record.stage)
  const nextStageEvaluation = nextStage
    ? canAdvanceToStage(record, nextStage)
    : { allowed: true, blockers: [], blockerMessages: [] }
  const activation = canAdvanceToStage(record, 'activated')

  return {
    id: record.id,
    student: getStudentDisplayName(record),
    stage: record.stage,
    nextStage,
    stageProgressPercent: Math.round((getStageIndex(record.stage) / (applicationStages.length - 1)) * 100),
    blockers: nextStageEvaluation.blockers,
    nextAction:
      nextStageEvaluation.blockerMessages[0] ??
      (nextStage ? `Ready to advance to ${nextStage}.` : 'Admissions flow is complete.'),
    activationReady: activation.allowed,
  }
}

export function buildFlowPortfolio(records) {
  const evaluations = records.map((record) => {
    const validation = validateApplicationRecord(record)
    const summary = summarizeApplication(record)
    const readiness = buildFlowReadiness(record)
    const alerts = buildOperationalAlerts(record)

    return {
      id: record.id,
      validation,
      summary,
      readiness,
      alerts,
      activationReady: summary.activationReady,
    }
  })

  return {
    total: evaluations.length,
    validRecords: evaluations.filter((item) => item.validation.valid).length,
    invalidRecords: evaluations.filter((item) => !item.validation.valid).length,
    readyForActivation: evaluations.filter((item) => item.activationReady).length,
    needsHumanReview: evaluations.filter((item) =>
      item.alerts.some((alert) => alert.code === 'manual-review'),
    ).length,
    blockedRecords: evaluations.filter((item) => item.summary.blockers.length > 0).length,
    evaluations,
  }
}
