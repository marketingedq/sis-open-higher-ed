const stageLabels = {
  inquiry: 'Inquiry',
  applicant: 'Applicant',
  review: 'Review',
  admitted: 'Admitted',
  'deposit-paid': 'Deposit paid',
  activated: 'Activated',
}

const labelOverrides = {
  transcript: 'Transcript',
  'residency-proof': 'Residency proof',
  'immunization-record': 'Immunization record',
  essay: 'Essay',
  'application-complete': 'Application complete',
  'decision-approved': 'Decision approved',
  'orientation-booked': 'Orientation booked',
  'credential-activation': 'Credential activation',
  'deposit-cleared': 'Deposit cleared',
  'billing-plan': 'Billing plan',
  'residency-exception': 'Residency exception',
  crmSync: 'CRM sync',
  sisSync: 'SIS sync',
  identityProvisioning: 'Identity provisioning',
  billing: 'Billing',
}

export function formatStatusLabel(value) {
  if (!value) {
    return ''
  }

  if (stageLabels[value]) {
    return stageLabels[value]
  }

  if (labelOverrides[value]) {
    return labelOverrides[value]
  }

  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
