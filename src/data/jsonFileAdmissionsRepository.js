import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { sampleApplications } from '../domain/admissionsFlow.js'

function cloneRecord(record) {
  return structuredClone(record)
}

function cloneRecords(records) {
  return records.map((record) => cloneRecord(record))
}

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

  if (!Array.isArray(parsed)) {
    throw new TypeError('Admissions JSON store must contain an array of records.')
  }

  return parsed
}

export function createJsonFileAdmissionsRepository({
  filePath,
  seedRecords = sampleApplications,
} = {}) {
  if (typeof filePath !== 'string' || filePath.length === 0) {
    throw new TypeError('filePath is required for the JSON admissions repository.')
  }

  async function loadRecords() {
    try {
      return await readJsonFile(filePath)
    } catch (error) {
      if (error && typeof error === 'object' && error.code === 'ENOENT') {
        const initialRecords = cloneRecords(seedRecords)
        await writeJsonFile(filePath, initialRecords)
        return initialRecords
      }

      throw error
    }
  }

  return {
    async listRecords() {
      return cloneRecords(await loadRecords())
    },

    async getRecord(id) {
      const records = await loadRecords()
      const record = records.find((item) => item.id === id)
      return record ? cloneRecord(record) : null
    },

    async saveRecord(record) {
      const records = await loadRecords()
      const nextRecord = cloneRecord(record)
      const index = records.findIndex((item) => item.id === nextRecord.id)

      if (index >= 0) {
        records[index] = nextRecord
      } else {
        records.push(nextRecord)
      }

      await writeJsonFile(filePath, records)
      return cloneRecord(nextRecord)
    },
  }
}
