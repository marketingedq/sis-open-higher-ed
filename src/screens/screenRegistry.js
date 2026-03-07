import {
  AdmissionsActivationScreen,
  AdmissionsCaseworkScreen,
  AdmissionsQueueScreen,
  ApplicantChecklistScreen,
  ApplicantJourneyScreen,
  ApplicantOverviewScreen,
} from './WorkbenchScreens.jsx'

export const screenRegistry = {
  applicant: {
    checklist: ApplicantChecklistScreen,
    journey: ApplicantJourneyScreen,
    overview: ApplicantOverviewScreen,
  },
  admissions: {
    activation: AdmissionsActivationScreen,
    casework: AdmissionsCaseworkScreen,
    queue: AdmissionsQueueScreen,
  },
}
