// Labels shared across the app. They match the backend enums (ServiceType, project types, Relationship...).

export const SERVICE_LABELS = {
  FOOD: 'Food',
  CLOTHING: 'Clothing',
  COUNSELLING: 'Counselling',
  COURSE: 'Course / training',
  DOCTOR_VISIT: 'Doctor visit',
  NURSE_VISIT: 'Nurse visit',
  BUDGETING_HELP: 'Help with budgeting',
  SPIRITUAL_CARE: 'Church / spiritual care',
  MEDICATION: 'Medication',
  CHECK_IN: 'Check-in',
  OTHER: 'Other',
}

/** The services a project can require someone to be receiving before they take part. */
export const PREREQUISITE_SERVICES = Object.fromEntries(
  ['COUNSELLING', 'COURSE', 'BUDGETING_HELP', 'CHECK_IN'].map((type) => [type, SERVICE_LABELS[type]]),
)

export const PROJECT_TYPE_LABELS = {
  FEEDING_SCHEME: 'Feeding scheme',
  GLASSES_DRIVE: 'Reading glasses drive',
  SCHOOL_SUPPLIES_DRIVE: 'School supplies drive',
  CLOTHING_DRIVE: 'Clothing drive',
  OTHER: 'Other',
}

export const PROJECT_MODE_LABELS = {
  COLLECT: 'Collecting donations',
  DISTRIBUTE: 'Giving things out',
  BOTH: 'Collecting and giving out',
}

/** Names of the details a profile can be missing (match Person.missingFields on the backend). */
export const MISSING_FIELD_LABELS = {
  gender: 'gender',
  dateOfBirth: 'date of birth',
  idNumber: 'ID number',
  phoneNumber: 'phone number',
  address: 'address',
  school: 'school',
}

export const EVENT_TYPE_LABELS = {
  FUNDRAISER: 'Fundraiser',
  DRIVE: 'Collection drive',
  HANDOUT: 'Handout',
  MEETING: 'Meeting',
  OTHER: 'Other',
}

/** How the viewing organisation relates to a project in the area view. */
export const AREA_RELATIONSHIP_LABELS = {
  OWNER: ['ok', 'Ours'],
  PARTICIPANT: ['ok', 'Taking part'],
  REQUESTED: ['info', 'Requested'],
  INVITED: ['info', 'Invited'],
}

export const CARE_STATUS_LABELS = {
  PENDING: 'Waiting for a reply',
  ATTENDING: 'Attending',
  COMPLETED: 'Completed',
  LAPSED: 'Lapsed',
  DECLINED: 'Declined',
  CLOSED: 'Closed',
}

/** Relationship of a dependent to the adult they are registered under. */
export const RELATIONSHIP_LABELS = {
  CHILD: 'Child',
  STEPCHILD: 'Stepchild',
  FOSTER_CHILD: 'Foster child',
  GRANDCHILD: 'Grandchild',
  SIBLING: 'Sibling',
  NIECE_NEPHEW: 'Niece / nephew',
  SPOUSE_PARTNER: 'Spouse / partner',
  PARENT: 'Parent',
  OTHER_RELATIVE: 'Other relative',
  OTHER: 'Other',
}

/** Extra details asked when enrolling someone, by type of project. They are kept with the enrolment. */
export const EXTRA_FIELDS = {
  GLASSES_DRIVE: [{ key: 'prescription', label: 'Prescription / notes', placeholder: 'e.g. +1.50 both eyes' }],
  SCHOOL_SUPPLIES_DRIVE: [{ key: 'grade', label: 'Grade', placeholder: 'e.g. 4' }],
  CLOTHING_DRIVE: [{ key: 'sizes', label: 'Sizes', placeholder: 'e.g. child 6-7, adult M' }],
}

export const GENDER_LABELS = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' }

/** Care plan items that still count. */
export const OPEN_CARE = ['PENDING', 'ATTENDING', 'LAPSED']

export const CONSENT_LABELS = {
  VALID: 'Consent signed',
  MISSING: 'No consent yet',
  WITHDRAWN: 'Consent withdrawn',
  NEEDS_OWN_CONSENT: 'Needs own consent',
}

export const AGE_LABELS = { ADULT: 'Adult', CHILD: 'Child', UNKNOWN: 'Age unknown' }

/** A service's name; "Other" shows the free text somebody typed in. */
export const serviceName = (type, label) =>
  type === 'OTHER' && label ? label : SERVICE_LABELS[type] || type

/** A project's kind; "Other" shows the free text somebody typed in. */
export const projectTypeName = (type, label) =>
  type === 'OTHER' && label ? label : PROJECT_TYPE_LABELS[type] || type

/** "2 people", "1 person". */
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** What a profile is missing, in words. */
export const missingNames = (item) => (item.missingFields || []).map((f) => MISSING_FIELD_LABELS[f] || f).join(', ')

export const consentTone = (status) => (status === 'VALID' ? 'ok' : 'bad')

/** [badge colour, text] of an organisation's part in a project, of a partnership and of a referral. */
export const PARTICIPANT_BADGES = {
  PENDING: ['info', 'Invited'],
  REQUESTED: ['info', 'Asked to join'],
  ACTIVE: ['ok', 'Taking part'],
  DECLINED: ['bad', 'Declined'],
  ENDED: ['bad', 'Ended'],
}

export const PARTNERSHIP_BADGES = {
  PENDING: ['info', 'Waiting for a reply'],
  ACTIVE: ['ok', 'Active'],
}

export const REFERRAL_BADGES = {
  PENDING: ['info', 'Waiting for a reply'],
  ACCEPTED: ['ok', 'Accepted'],
  DECLINED: ['bad', 'Declined'],
  CLOSED: ['bad', 'Closed'],
}

/** The organisation on the other side of a partnership: { id, name }. */
export const otherSide = (partnership, orgId) =>
  partnership.requesterOrganizationId === orgId
    ? { id: partnership.partnerOrganizationId, name: partnership.partnerOrganizationName }
    : { id: partnership.requesterOrganizationId, name: partnership.requesterOrganizationName }

export const activePartners = (partnerships, orgId) =>
  (partnerships || []).filter((p) => p.status === 'ACTIVE').map((p) => otherSide(p, orgId))
