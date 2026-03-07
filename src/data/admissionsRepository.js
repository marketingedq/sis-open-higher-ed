import { sampleApplications } from '../domain/admissionsFlow.js'
import {
  assertAdmissionsRecordSet,
  cloneAdmissionsRecord,
  cloneAdmissionsRecords,
} from '../lib/admissionsRecordSet.js'

export function createInMemoryAdmissionsRepository(seedRecords = sampleApplications) {
  const initialRecords = cloneAdmissionsRecords(seedRecords)
  let records = new Map(initialRecords.map((record) => [record.id, record]))

  function exportCurrentRecords() {
    return cloneAdmissionsRecords(Array.from(records.values()))
  }

  return {
    async listRecords() {
      return exportCurrentRecords()
    },

    async exportRecords() {
      return exportCurrentRecords()
    },

    async getRecord(id) {
      const record = records.get(id)
      return record ? cloneAdmissionsRecord(record) : null
    },

    async saveRecord(record) {
      const nextRecord = cloneAdmissionsRecord(record)
      records.set(nextRecord.id, nextRecord)
      return cloneAdmissionsRecord(nextRecord)
    },

    async replaceRecords(nextRecords) {
      assertAdmissionsRecordSet(nextRecords)

      records = new Map(cloneAdmissionsRecords(nextRecords).map((record) => [record.id, record]))
      return exportCurrentRecords()
    },

    async resetRecords() {
      records = new Map(cloneAdmissionsRecords(initialRecords).map((record) => [record.id, record]))
      return exportCurrentRecords()
    },
  }
}

export function createSampleAdmissionsRepository() {
  return createInMemoryAdmissionsRepository(sampleApplications)
}
