import assert from 'node:assert/strict'
import test from 'node:test'

import { createInMemoryAdmissionsRepository } from '../src/data/admissionsRepository.js'
import { sampleApplications } from '../src/domain/admissionsFlow.js'
import { createAdmissionsApplicationService } from '../src/services/admissionsApplicationService.js'

function createService() {
  return createAdmissionsApplicationService({
    repository: createInMemoryAdmissionsRepository(sampleApplications),
  })
}

test('listRecords returns validated admissions reads', async () => {
  const service = createService()
  const result = await service.listRecords({ stage: ['review', 'admitted'] })

  assert.equal(result.ok, true)
  assert.equal(result.meta.matchedRecords, 2)
  assert.equal(result.data.validation.valid, true)
  assert.deepEqual(
    result.data.items.map((item) => item.record.id),
    ['APP-2026-0188', 'APP-2026-0215'],
  )
  assert.equal(result.data.items[0].summary.stage, 'review')
})

test('getQueueView returns queue items ordered by operational risk', async () => {
  const service = createService()
  const result = await service.getQueueView({ riskLevel: 'critical' })

  assert.equal(result.ok, true)
  assert.equal(result.data.items.length > 0, true)
  assert.equal(result.data.items[0].id, 'APP-2026-0188')
  assert.equal(result.data.items.every((item) => item.riskLevel === 'critical'), true)
})

test('getRecord returns detailed readiness and alerts for a single record', async () => {
  const service = createService()
  const result = await service.getRecord('APP-2026-0188')

  assert.equal(result.ok, true)
  assert.equal(result.data.record.id, 'APP-2026-0188')
  assert.equal(result.data.validation.valid, true)
  assert.equal(result.data.readiness.some((item) => item.label === 'Activation gate'), true)
  assert.equal(result.data.alerts.some((item) => item.code === 'manual-review'), true)
})

test('getWorkbenchSnapshot returns a stable UI-facing read model from the service seam', async () => {
  const service = createService()
  const result = await service.getWorkbenchSnapshot()

  assert.equal(result.ok, true)
  assert.equal(result.data.applicant.record.id, 'APP-2026-0215')
  assert.equal(result.data.admissions.reviewRecord.id, 'APP-2026-0188')
  assert.equal(result.data.admissions.activationRecord.id, 'APP-2026-0142')
  assert.equal(result.data.admissions.operatorQueue[0].id, 'APP-2026-0188')
})

test('evaluateStageAdvance exposes blockers for records that cannot move forward', async () => {
  const service = createService()
  const result = await service.evaluateStageAdvance({
    id: 'APP-2026-0188',
    targetStage: 'admitted',
  })

  assert.equal(result.ok, true)
  assert.equal(result.data.allowed, false)
  assert.equal(
    result.data.blockerMessages.includes(
      'Decision Approved must be complete before admission can be posted.',
    ),
    true,
  )
})

test('exportRecords returns JSON-friendly record snapshots for automation work', async () => {
  const service = createService()
  const result = await service.exportRecords({ stage: ['review', 'admitted'], limit: 1 })

  assert.equal(result.ok, true)
  assert.equal(result.meta.matchedRecords, 2)
  assert.equal(result.meta.exportedRecords, 1)
  assert.equal(result.data.validation.valid, true)
  assert.equal(result.data.items[0].id, 'APP-2026-0188')
  assert.equal(result.data.items[0].student.firstName, 'Jordan')
})

test('importRecords replaces the full dataset after validating the record set', async () => {
  const service = createService()
  const importedRecords = [structuredClone(sampleApplications[0])]
  const importResult = await service.importRecords({ records: importedRecords })

  assert.equal(importResult.ok, true)
  assert.equal(importResult.data.action.type, 'records-import')
  assert.equal(importResult.meta.importedRecords, 1)
  assert.equal(importResult.data.items.length, 1)
  assert.equal(importResult.data.items[0].id, 'APP-2026-0142')

  const reread = await service.listRecords()
  assert.equal(reread.ok, true)
  assert.equal(reread.data.items.length, 1)
  assert.equal(reread.data.items[0].record.id, 'APP-2026-0142')
})

test('importRecords rejects invalid record sets before they reach the repository', async () => {
  const service = createService()
  const invalidImport = await service.importRecords({
    records: [
      {
        id: '',
        student: {},
      },
    ],
  })

  assert.equal(invalidImport.ok, false)
  assert.equal(invalidImport.error.code, 'invalid-record-set')
  assert.equal(invalidImport.error.details.validation.valid, false)
})

test('resetRecords restores the initial sample dataset after an import', async () => {
  const service = createService()

  await service.importRecords({
    records: [structuredClone(sampleApplications[0])],
  })

  const resetResult = await service.resetRecords()

  assert.equal(resetResult.ok, true)
  assert.equal(resetResult.data.action.type, 'records-reset')
  assert.equal(resetResult.meta.resetRecords, sampleApplications.length)
  assert.equal(resetResult.data.items.length, sampleApplications.length)

  const reread = await service.listRecords()
  assert.equal(reread.ok, true)
  assert.equal(reread.data.items.length, sampleApplications.length)
})

test('advanceStage persists successful direct transitions through the repository seam', async () => {
  const service = createService()
  const advanceResult = await service.advanceStage({
    id: 'APP-2026-0142',
    targetStage: 'activated',
    actor: 'registrar@institution.edu',
    at: '2026-03-06T15:30:00Z',
  })

  assert.equal(advanceResult.ok, true)
  assert.equal(advanceResult.data.record.stage, 'activated')
  assert.equal(advanceResult.data.action.fromStage, 'deposit-paid')
  assert.equal(advanceResult.data.action.toStage, 'activated')

  const reread = await service.getRecord('APP-2026-0142')
  assert.equal(reread.ok, true)
  assert.equal(reread.data.record.stage, 'activated')
  assert.equal(reread.data.record.auditLog.at(-1).actor, 'registrar@institution.edu')
})

test('advanceStage returns a structured error when a stage change is blocked', async () => {
  const service = createService()
  const result = await service.advanceStage({
    id: 'APP-2026-0188',
    targetStage: 'activated',
    actor: 'registrar@institution.edu',
  })

  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'stage-advance-blocked')
  assert.equal(result.error.details.currentStage, 'review')
  assert.equal(result.error.details.blockerMessages[0], 'Cannot move directly from review to activated.')
})
