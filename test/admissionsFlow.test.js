import assert from 'node:assert/strict'
import test from 'node:test'

import {
  advanceApplication,
  buildFlowPortfolio,
  buildFlowReadiness,
  buildOperationalAlerts,
  buildOperatorQueue,
  canAdvanceToStage,
  canTransitionDirectly,
  getBlockingItems,
  sampleApplications,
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
  const activationGate = readiness.find((item) => item.label === 'Activation gate')
  const followThrough = readiness.find((item) => item.label === 'Operational follow-through')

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
