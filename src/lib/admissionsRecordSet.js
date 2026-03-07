export function cloneAdmissionsRecord(record) {
  return structuredClone(record)
}

export function cloneAdmissionsRecords(records) {
  assertAdmissionsRecordSet(records)
  return records.map((record) => cloneAdmissionsRecord(record))
}

export function assertAdmissionsRecordSet(records) {
  if (!Array.isArray(records)) {
    throw new TypeError('Admissions record set must be an array.')
  }
}
