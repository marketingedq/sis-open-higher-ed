import { sampleApplications } from '../domain/admissionsFlow.js'

function cloneRecord(record) {
  return structuredClone(record)
}

function cloneRecords(records) {
  return records.map((record) => cloneRecord(record))
}

export function createInMemoryAdmissionsRepository(seedRecords = sampleApplications) {
  const records = new Map(cloneRecords(seedRecords).map((record) => [record.id, record]))

  return {
    async listRecords() {
      return cloneRecords(Array.from(records.values()))
    },

    async getRecord(id) {
      const record = records.get(id)
      return record ? cloneRecord(record) : null
    },

    async saveRecord(record) {
      const nextRecord = cloneRecord(record)
      records.set(nextRecord.id, nextRecord)
      return cloneRecord(nextRecord)
    },
  }
}

export function createSampleAdmissionsRepository() {
  return createInMemoryAdmissionsRepository(sampleApplications)
}
