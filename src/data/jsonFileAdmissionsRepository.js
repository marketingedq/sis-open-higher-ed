import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { sampleApplications } from '../domain/admissionsFlow.js'
import {
  assertAdmissionsRecordSet,
  cloneAdmissionsRecord,
  cloneAdmissionsRecords,
} from '../lib/admissionsRecordSet.js'

async function ensureDirectory(filePath) {
  await mkdir(dirname(filePath), { recursive: true })
}

async function writeJsonFile(filePath, records) {
  const payload = `${JSON.stringify(records, null, 2)}\n`
  const tempPath = `${filePath}.tmp`

  await ensureDirectory(filePath)
  await writeFile(tempPath, payload, 'utf8')
  await rename(tempPath, filePath)
}

async function readJsonFile(filePath) {
  const contents = await readFile(filePath, 'utf8')
  const parsed = JSON.parse(contents)

  assertAdmissionsRecordSet(parsed)

  return parsed
}

export function createJsonFileAdmissionsRepository({
  filePath,
  seedRecords = sampleApplications,
} = {}) {
  if (typeof filePath !== 'string' || filePath.length === 0) {
    throw new TypeError('filePath is required for the JSON admissions repository.')
  }

  const initialRecords = cloneAdmissionsRecords(seedRecords)

  async function loadRecords() {
    try {
      return await readJsonFile(filePath)
    } catch (error) {
      if (error && typeof error === 'object' && error.code === 'ENOENT') {
        await writeJsonFile(filePath, initialRecords)
        return cloneAdmissionsRecords(initialRecords)
      }

      throw error
    }
  }

  return {
    async listRecords() {
      return cloneAdmissionsRecords(await loadRecords())
    },

    async exportRecords() {
      return cloneAdmissionsRecords(await loadRecords())
    },

    async getRecord(id) {
      const records = await loadRecords()
      const record = records.find((item) => item.id === id)
      return record ? cloneAdmissionsRecord(record) : null
    },

    async saveRecord(record) {
      const records = await loadRecords()
      const nextRecord = cloneAdmissionsRecord(record)
      const index = records.findIndex((item) => item.id === nextRecord.id)

      if (index >= 0) {
        records[index] = nextRecord
      } else {
        records.push(nextRecord)
      }

      await writeJsonFile(filePath, records)
      return cloneAdmissionsRecord(nextRecord)
    },

    async replaceRecords(nextRecords) {
      assertAdmissionsRecordSet(nextRecords)

      const writableRecords = cloneAdmissionsRecords(nextRecords)
      await writeJsonFile(filePath, writableRecords)
      return cloneAdmissionsRecords(writableRecords)
    },

    async resetRecords() {
      await writeJsonFile(filePath, initialRecords)
      return cloneAdmissionsRecords(initialRecords)
    },
  }
}
