import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { createAdmissionsApi, createAdmissionsApiHandlers } from '../src/api/admissionsApi.js'
import { createJsonFileAdmissionsRepository } from '../src/data/jsonFileAdmissionsRepository.js'
import { sampleApplications } from '../src/domain/admissionsFlow.js'
import { createAdmissionsApplicationService } from '../src/services/admissionsApplicationService.js'

async function createJsonApi() {
  const tempDir = await mkdtemp(join(tmpdir(), 'sis-open-api-'))
  const filePath = join(tempDir, 'admissions-records.json')
  const service = createAdmissionsApplicationService({
    repository: createJsonFileAdmissionsRepository({ filePath }),
  })

  return {
    api: createAdmissionsApi({ service }),
  }
}

test('api exposes the admissions workbench snapshot end to end', async () => {
  const { api } = await createJsonApi()

  const response = await api.handle({
    method: 'GET',
    url: '/api/admissions/workbench',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.ok, true)
  assert.equal(response.body.data.applicant.record.id, 'APP-2026-0215')
  assert.equal(response.body.data.admissions.reviewRecord.id, 'APP-2026-0188')
  assert.equal(response.body.data.admissions.activationRecord.id, 'APP-2026-0142')
  assert.equal(response.body.data.admissions.readyToActivate.length, 1)
})

test('api queue filters and limits records consistently', async () => {
  const { api } = await createJsonApi()

  const response = await api.handle({
    method: 'GET',
    url: '/api/admissions/queue?riskLevel=critical&limit=1',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.ok, true)
  assert.equal(response.body.data.items.length, 1)
  assert.equal(response.body.data.items[0].id, 'APP-2026-0188')
  assert.equal(response.body.meta.queuedRecords, 1)
})

test('api exposes raw admissions exports for UI or automation snapshots', async () => {
  const { api } = await createJsonApi()

  const response = await api.handle({
    method: 'GET',
    url: '/api/admissions/management/export?stage=review&limit=1',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.ok, true)
  assert.equal(response.body.meta.matchedRecords, 1)
  assert.equal(response.body.meta.exportedRecords, 1)
  assert.equal(response.body.data.items[0].id, 'APP-2026-0188')
})

test('api handler helpers can be invoked directly by future transport adapters', async () => {
  const tempDir = await mkdtemp(join(tmpdir(), 'sis-open-api-handlers-'))
  const filePath = join(tempDir, 'admissions-records.json')
  const service = createAdmissionsApplicationService({
    repository: createJsonFileAdmissionsRepository({ filePath }),
  })
  const handlers = createAdmissionsApiHandlers({ service })

  const response = await handlers.exportRecords({
    request: {
      method: 'GET',
      url: '/api/admissions/management/export?stage=admitted',
    },
    url: new URL('/api/admissions/management/export?stage=admitted', 'https://sis-open.local'),
    params: {},
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.ok, true)
  assert.equal(response.body.data.items.length, 1)
  assert.equal(response.body.data.items[0].id, 'APP-2026-0215')
})

test('api persists guarded stage advancement through the JSON repository', async () => {
  const { api } = await createJsonApi()

  const advance = await api.handle({
    method: 'POST',
    url: '/api/admissions/actions/stage-advance',
    body: {
      id: 'APP-2026-0142',
      targetStage: 'activated',
      actor: 'registrar@institution.edu',
      at: '2026-03-07T19:00:00Z',
    },
  })

  assert.equal(advance.status, 200)
  assert.equal(advance.body.ok, true)
  assert.equal(advance.body.data.record.stage, 'activated')

  const reread = await api.handle({
    method: 'GET',
    url: '/api/admissions/records/APP-2026-0142',
  })

  assert.equal(reread.status, 200)
  assert.equal(reread.body.ok, true)
  assert.equal(reread.body.data.record.stage, 'activated')
  assert.equal(reread.body.data.record.auditLog.at(-1).actor, 'registrar@institution.edu')
})

test('api imports and resets admissions record snapshots through the management endpoints', async () => {
  const { api } = await createJsonApi()

  const importResponse = await api.handle({
    method: 'POST',
    url: '/api/admissions/management/import',
    body: {
      records: [structuredClone(sampleApplications[0])],
    },
  })

  assert.equal(importResponse.status, 200)
  assert.equal(importResponse.body.ok, true)
  assert.equal(importResponse.body.meta.importedRecords, 1)
  assert.equal(importResponse.body.data.items[0].id, 'APP-2026-0142')

  const exportedAfterImport = await api.handle({
    method: 'GET',
    url: '/api/admissions/management/export',
  })

  assert.equal(exportedAfterImport.status, 200)
  assert.equal(exportedAfterImport.body.data.items.length, 1)

  const resetResponse = await api.handle({
    method: 'POST',
    url: '/api/admissions/management/reset',
  })

  assert.equal(resetResponse.status, 200)
  assert.equal(resetResponse.body.ok, true)
  assert.equal(resetResponse.body.meta.resetRecords, sampleApplications.length)
  assert.equal(resetResponse.body.data.items.length, sampleApplications.length)
})

test('api returns structured request and blocking errors', async () => {
  const { api } = await createJsonApi()

  const invalidRequest = await api.handle({
    method: 'POST',
    url: '/api/admissions/actions/stage-advance',
    body: '{"id":"APP-2026-0142"',
  })

  assert.equal(invalidRequest.status, 400)
  assert.equal(invalidRequest.body.ok, false)
  assert.equal(invalidRequest.body.error.code, 'invalid-json')

  const blocked = await api.handle({
    method: 'POST',
    url: '/api/admissions/actions/stage-advance',
    body: {
      id: 'APP-2026-0188',
      targetStage: 'admitted',
      actor: 'registrar@institution.edu',
    },
  })

  assert.equal(blocked.status, 409)
  assert.equal(blocked.body.ok, false)
  assert.equal(blocked.body.error.code, 'stage-advance-blocked')

  const invalidImport = await api.handle({
    method: 'POST',
    url: '/api/admissions/management/import',
    body: {
      records: [{ id: '', student: {} }],
    },
  })

  assert.equal(invalidImport.status, 422)
  assert.equal(invalidImport.body.ok, false)
  assert.equal(invalidImport.body.error.code, 'invalid-record-set')
})
