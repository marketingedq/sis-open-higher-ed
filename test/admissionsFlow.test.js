import assert from 'node:assert/strict'
import test from 'node:test'

import {
  advanceApplication,
  evaluateCurrentStageIntegrity,
  buildFlowPortfolio,
  buildFlowReadiness,
  buildOperationalAlerts,
  buildOperatorQueue,
  canAdvanceToStage,
  canTransitionDirectly,
  getBlockingItems,
  sampleApplications,
  selectCurrentStageRequirements,
  summarizeApplication,
  validateApplicationRecord,
  validateApplicationSet,
} from '../src/domain/admissionsFlow.js'

test('sample applications validate as production-safe records', () => {
  sampleApplications.forEach((record) => {
    const validation = validateApplicationRecord(record)
    assert.equal(validation.valid, true)
    assert.deepEqual(validation.errors, [])
  })

  const datasetValidation = validateApplicationSet(sampleApplications)
  assert.equal(datasetValidation.valid, true)
  assert.deepEqual(datasetValidation.errors, [])
})

test('record validation rejects duplicate document types and missing integrations', () => {
  const invalidRecord = structuredClone(sampleApplications[0])
  invalidRecord.documents.push({
    type: 'transcript',
    status: 'verified',
    required: false,
    updatedAt: '2026-03-04T10:00:00Z',
  })
  invalidRecord.integrations.billing = 'unknown'

  const validation = validateApplicationRecord(invalidRecord)

  assert.equal(validation.valid, false)
  assert.equal(validation.errors.some((error) => error.includes('duplicated')), true)
  assert.equal(validation.errors.includes('Integration billing has invalid or missing status.'), true)
})

test('blocking items expose stage sequence, documents, holds, and AI blockers', () => {
  const blockers = getBlockingItems(sampleApplications[1], 'activated')
  const blockerCodes = blockers.map((blocker) => blocker.code)

  assert.equal(blockerCodes.includes('sequential-progress'), true)
  assert.equal(blockerCodes.includes('immunization-record'), true)
  assert.equal(blockerCodes.includes('active-hold'), true)
  assert.equal(blockerCodes.includes('human-approval'), true)
})

test('activation gate blocks records that still have unresolved requirements', () => {
  const activationCheck = canAdvanceToStage(sampleApplications[1], 'activated')

  assert.equal(activationCheck.allowed, false)
  assert.equal(activationCheck.blockers.length > 0, true)
  assert.equal(activationCheck.blockerMessages[0].length > 0, true)
})

test('activation gate passes records that have cleared the critical workflow', () => {
  const activationCheck = canAdvanceToStage(sampleApplications[0], 'activated')

  assert.equal(activationCheck.allowed, true)
  assert.deepEqual(activationCheck.blockers, [])
})

test('direct transition validation rejects non-linear stage jumps', () => {
  const transitionCheck = canTransitionDirectly(sampleApplications[1], 'activated')

  assert.equal(transitionCheck.allowed, false)
  assert.equal(transitionCheck.blockerMessages[0], 'Cannot move directly from review to activated.')
})

test('advanceApplication appends an audit log entry without mutating the source record', () => {
  const source = sampleApplications[0]
  const originalAuditCount = source.auditLog.length
  const result = advanceApplication(
    source,
    'activated',
    'registrar@institution.edu',
    '2026-03-05T12:00:00Z',
  )

  assert.equal(result.advanced, true)
  assert.equal(result.record.stage, 'activated')
  assert.equal(result.record.auditLog.at(-1).to, 'activated')
  assert.equal(result.record.auditLog.length, originalAuditCount + 1)
  assert.equal(source.stage, 'deposit-paid')
  assert.equal(source.auditLog.length, originalAuditCount)
})

test('advanceApplication rejects missing actor context', () => {
  const result = advanceApplication(sampleApplications[0], 'activated', '')

  assert.equal(result.advanced, false)
  assert.equal(result.blockerMessages[0], 'Actor is required for stage changes.')
})

test('dataset validation catches duplicate application ids', () => {
  const duplicateDataset = [sampleApplications[0], structuredClone(sampleApplications[0])]
  const validation = validateApplicationSet(duplicateDataset)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes(`Duplicate application id detected: ${sampleApplications[0].id}.`),
    true,
  )
})

test('operational alerts surface pending integrations, tasks, and manual review needs', () => {
  const alerts = buildOperationalAlerts(sampleApplications[1])
  const alertCodes = alerts.map((alert) => alert.code)

  assert.equal(alertCodes.includes('sisSync'), true)
  assert.equal(alertCodes.includes('TASK-1102'), true)
  assert.equal(alertCodes.includes('manual-review'), true)
})

test('operator queue prioritizes the riskiest records first', () => {
  const queue = buildOperatorQueue(sampleApplications)

  assert.equal(queue[0].id, sampleApplications[1].id)
  assert.equal(queue[1].id, sampleApplications[2].id)
  assert.equal(queue.at(-1).id, sampleApplications[0].id)
  assert.equal(queue[0].riskLevel, 'critical')
  assert.equal(queue.at(-1).riskLevel, 'routine')
})

test('flow readiness exposes activation gate and operational follow-through', () => {
  const readiness = buildFlowReadiness(sampleApplications[1])
  const currentStageIntegrity = readiness.find((item) => item.label === 'Current stage integrity')
  const activationGate = readiness.find((item) => item.label === 'Activation gate')
  const followThrough = readiness.find((item) => item.label === 'Operational follow-through')

  assert.equal(Boolean(currentStageIntegrity), true)
  assert.equal(currentStageIntegrity.status, 'pass')
  assert.equal(Boolean(activationGate), true)
  assert.equal(activationGate.status, 'blocked')
  assert.equal(Boolean(followThrough), true)
  assert.equal(followThrough.status, 'warn')
})

test('summary returns next stage, progress, and next blocking action', () => {
  const summary = summarizeApplication(sampleApplications[1])

  assert.equal(summary.nextStage, 'admitted')
  assert.equal(summary.blockers.length > 0, true)
  assert.equal(typeof summary.nextAction, 'string')
  assert.equal(summary.nextAction.length > 0, true)
  assert.equal(summary.stageProgressPercent > 0, true)
  assert.equal(summary.activationReady, false)
})

test('portfolio summary aggregates validation and activation readiness across records', () => {
  const portfolio = buildFlowPortfolio(sampleApplications)

  assert.equal(portfolio.total, 3)
  assert.equal(portfolio.validRecords, 3)
  assert.equal(portfolio.readyForActivation, 1)
  assert.equal(portfolio.needsHumanReview, 1)
  assert.equal(portfolio.blockedRecords, 2)
})

test('activated records must satisfy the activation integrity rules', () => {
  const invalidActivated = structuredClone(sampleApplications[1])
  invalidActivated.stage = 'activated'

  const validation = validateApplicationRecord(invalidActivated)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes('Activated records must have Orientation Booked complete.'),
    true,
  )
  assert.equal(
    validation.errors.includes('Activated records cannot contain active holds.'),
    true,
  )
})

test('current-stage requirements expose stable dependency arrays for persisted records', () => {
  const driftedDeposit = structuredClone(sampleApplications[0])
  driftedDeposit.checklist.find((item) => item.code === 'decision-approved').status = 'open'
  driftedDeposit.integrations.billing = 'pending'

  const requirements = selectCurrentStageRequirements(driftedDeposit)

  assert.equal(requirements.stage, 'deposit-paid')
  assert.equal(requirements.knownStage, true)
  assert.deepEqual(requirements.incompleteChecklistCodes, ['decision-approved'])
  assert.deepEqual(requirements.pendingCriticalIntegrations, ['billing'])
  assert.deepEqual(requirements.unclearedHoldCodes, [])
  assert.equal(requirements.missingApprovedAdmitDecision, false)
})

test('current-stage integrity flags persisted billing drift for deposit-paid records', () => {
  const driftedDeposit = structuredClone(sampleApplications[0])
  driftedDeposit.integrations.billing = 'pending'

  const integrity = evaluateCurrentStageIntegrity(driftedDeposit)

  assert.equal(integrity.valid, false)
  assert.deepEqual(integrity.requirements.pendingCriticalIntegrations, ['billing'])
  assert.equal(
    integrity.blockerMessages.includes(
      'Billing integration must be complete once a record reaches deposit paid or later.',
    ),
    true,
  )
})

test('validation rejects admitted records that lose decision approval', () => {
  const invalidAdmitted = structuredClone(sampleApplications[2])
  invalidAdmitted.checklist.find((item) => item.code === 'decision-approved').status = 'open'

  const validation = validateApplicationRecord(invalidAdmitted)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes(
      'Decision Approved must be complete once a record reaches admitted or later.',
    ),
    true,
  )
})

test('validation rejects deposit-paid records that lose billing confirmation', () => {
  const invalidDeposit = structuredClone(sampleApplications[0])
  invalidDeposit.integrations.billing = 'pending'

  const validation = validateApplicationRecord(invalidDeposit)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes(
      'Billing integration must be complete once a record reaches deposit paid or later.',
    ),
    true,
  )
})

test('validation rejects activated records that lose admitted-stage governance', () => {
  const activatedResult = advanceApplication(
    sampleApplications[0],
    'activated',
    'registrar@institution.edu',
    '2026-03-05T12:00:00Z',
  )
  const invalidActivated = structuredClone(activatedResult.record)
  invalidActivated.aiReview.humanApproved = false

  const validation = validateApplicationRecord(invalidActivated)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes(
      'AI extraction and summary must remain human-approved once a record reaches admitted or later.',
    ),
    true,
  )
})

test('validation rejects audit trails with skipped transitions and current-stage mismatches', () => {
  const invalidAudit = structuredClone(sampleApplications[0])
  invalidAudit.auditLog[1] = {
    ...invalidAudit.auditLog[1],
    to: 'activated',
  }

  const validation = validateApplicationRecord(invalidAudit)

  assert.equal(validation.valid, false)
  assert.equal(
    validation.errors.includes(
      'Audit log transition from admitted to activated must follow direct stage progression.',
    ),
    true,
  )
  assert.equal(
    validation.errors.includes('Latest stage-change audit entry must match the current record stage.'),
    true,
  )
})
