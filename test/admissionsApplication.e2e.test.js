import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { createJsonFileAdmissionsRepository } from '../src/data/jsonFileAdmissionsRepository.js'
import { sampleApplications } from '../src/domain/admissionsFlow.js'
import { createAdmissionsApplicationService } from '../src/services/admissionsApplicationService.js'

async function createJsonService() {
  const tempDir = await mkdtemp(join(tmpdir(), 'sis-open-e2e-'))
  const filePath = join(tempDir, 'admissions-records.json')

  return {
    filePath,
    service: createAdmissionsApplicationService({
      repository: createJsonFileAdmissionsRepository({ filePath }),
    }),
  }
}

test('json repository seeds itself and exposes the admissions queue end to end', async () => {
  const { filePath, service } = await createJsonService()

  const queue = await service.getQueueView({ limit: 2 })
  const rawFile = JSON.parse(await readFile(filePath, 'utf8'))

  assert.equal(queue.ok, true)
  assert.equal(queue.data.items.length, 2)
  assert.equal(rawFile.length >= 3, true)
  assert.equal(queue.data.items[0].id, 'APP-2026-0188')
})

test('json-backed stage advancement persists across service instances', async () => {
  const { filePath, service } = await createJsonService()

  const advanceResult = await service.advanceStage({
    id: 'APP-2026-0142',
    targetStage: 'activated',
    actor: 'registrar@institution.edu',
    at: '2026-03-07T18:30:00Z',
  })

  assert.equal(advanceResult.ok, true)
  assert.equal(advanceResult.data.record.stage, 'activated')

  const rereadService = createAdmissionsApplicationService({
    repository: createJsonFileAdmissionsRepository({ filePath }),
  })
  const reread = await rereadService.getRecord('APP-2026-0142')

  assert.equal(reread.ok, true)
  assert.equal(reread.data.record.stage, 'activated')
  assert.equal(reread.data.record.auditLog.at(-1).actor, 'registrar@institution.edu')
})

test('json-backed service returns structured blocking errors end to end', async () => {
  const { service } = await createJsonService()

  const blocked = await service.advanceStage({
    id: 'APP-2026-0188',
    targetStage: 'admitted',
    actor: 'registrar@institution.edu',
  })

  assert.equal(blocked.ok, false)
  assert.equal(blocked.error.code, 'stage-advance-blocked')
  assert.equal(
    blocked.error.details.blockerMessages.includes(
      'Decision Approved must be complete before admission can be posted.',
    ),
    true,
  )
})

test('json-backed service imports and resets full record snapshots on disk', async () => {
  const { filePath, service } = await createJsonService()
  const importedRecords = [structuredClone(sampleApplications[0])]

  const importResult = await service.importRecords({ records: importedRecords })
  const importedFile = JSON.parse(await readFile(filePath, 'utf8'))

  assert.equal(importResult.ok, true)
  assert.equal(importResult.data.items.length, 1)
  assert.equal(importedFile.length, 1)
  assert.equal(importedFile[0].id, 'APP-2026-0142')

  const resetResult = await service.resetRecords()
  const resetFile = JSON.parse(await readFile(filePath, 'utf8'))

  assert.equal(resetResult.ok, true)
  assert.equal(resetResult.data.items.length, sampleApplications.length)
  assert.equal(resetFile.length, sampleApplications.length)
  assert.equal(resetFile[0].id, sampleApplications[0].id)
})
