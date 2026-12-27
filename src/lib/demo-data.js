// The demo's stand-in for the API: every request is answered here, so nothing touches the network. The data lives in
// sessionStorage, so it survives moving between pages and is gone when the tab closes or the demo ends.
import { DEMO_STATE } from './demo.js'
import { isoDay } from './format.js'
import { session } from './storage.js'

const US = 'demo-org-1'
const PARTNER = 'demo-org-2'
const STAFF = 'Demo Admin'

const now = () => new Date().toISOString()
const inDays = (n) => isoDay(new Date(Date.now() + n * 864e5))
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString()

// ---- the sample data ----

function person(n, name, surname, dateOfBirth, gender, ageGroup, consentStatus, consentId, sharesWithPartners, more) {
  return {
    personId: `demo-p-${n}`, name, surname, dateOfBirth, gender, ageGroup, consentStatus, consentId, sharesWithPartners,
    hasIdNumber: !!dateOfBirth, familyId: null, ...more,
  }
}

const org = (n, name, suburb, city) => ({ organizationId: `demo-org-${n}`, name, suburb, city })
const project = (id, organizationId, name, projectType, description, more) => ({
  projectId: `demo-${id}`, organizationId, name, projectType, description, status: 'ACTIVE', mode: 'DISTRIBUTE', openHandout: false, ...more,
})

const seed = () => ({
  lastId: 100,
  organizations: [
    org(1, 'Sunrise Community Trust', 'Woodstock', 'Cape Town'),
    org(2, 'Hope Kitchen Collective', 'Woodstock', 'Cape Town'),
    org(3, 'Harbour Food Bank', 'Salt River', 'Cape Town'),
    org(4, 'Ubuntu Learning Project', 'Khayelitsha', 'Cape Town'),
    org(5, 'Bright Futures Foundation', 'Mitchells Plain', 'Cape Town'),
    org(6, 'Table Bay Soup Kitchen', 'Bo-Kaap', 'Cape Town'),
    org(7, 'Randburg Relief Centre', 'Randburg', 'Johannesburg'),
    org(8, 'Sandton Community Pantry', 'Sandton', 'Johannesburg'),
    org(9, 'Umhlanga Helping Hands', 'Umhlanga', 'Durban'),
  ],
  projects: [
    project('proj-1', US, 'Winter feeding scheme', 'FEEDING_SCHEME', 'Daily hot meals for learners at three local primary schools.', { startsOn: inDays(-20), endsOn: inDays(40) }),
    project('proj-2', US, 'Reading glasses drive', 'GLASSES_DRIVE', 'Eye tests and free reading glasses for pensioners.', { mode: 'BOTH', startsOn: inDays(10), endsOn: inDays(24) }),
    project('proj-3', US, 'Back-to-school supplies 2025', 'SCHOOL_SUPPLIES_DRIVE', 'Stationery packs for the start of the school year.', { status: 'ARCHIVED' }),
    project('proj-4', PARTNER, 'Saturday soup run', 'FEEDING_SCHEME', 'Community soup kitchen at the Hope Kitchen hall.', { joined: true }),
    project('ap-1', 'demo-org-3', 'Monthly food parcels', 'FEEDING_SCHEME', 'Parcels for 120 households.'),
    project('ap-2', 'demo-org-3', 'Winter blanket drive', 'OTHER', 'Collecting new and second-hand blankets.', { typeLabel: 'Blanket drive', mode: 'BOTH', startsOn: inDays(3), endsOn: inDays(30) }),
    project('ap-3', 'demo-org-4', 'Homework club', 'OTHER', 'Free homework help three afternoons a week.', { typeLabel: 'After-school club' }),
    project('ap-4', 'demo-org-6', 'Saturday soup run', 'FEEDING_SCHEME', 'Hot soup for anyone who needs it.', { openHandout: true }),
    project('ap-5', 'demo-org-7', 'School shoe drive', 'OTHER', 'Collecting school shoes for the new term.', { typeLabel: 'Shoe drive', mode: 'BOTH', startsOn: inDays(6), endsOn: inDays(20) }),
    project('ap-6', 'demo-org-8', 'Weekly pantry', 'FEEDING_SCHEME', 'Groceries for families in need.'),
    project('ap-7', 'demo-org-9', 'Beach clean-up and braai', 'OTHER', 'Community day raising money for the pantry.', { typeLabel: 'Fundraiser', openHandout: true }),
  ],
  requested: [], // projects of others we asked to join
  people: [
    person(1, 'Thandiwe', 'Mokoena', '1985-03-14', 'F', 'ADULT', 'VALID', 'demo-c-1', true),
    person(2, 'Sipho', 'Mokoena', '2014-07-02', 'M', 'CHILD', 'VALID', 'demo-c-1', true, { primaryPersonId: 'demo-p-1', relationship: 'CHILD' }),
    person(3, 'Lerato', 'Mokoena', '2017-11-21', 'F', 'CHILD', 'VALID', 'demo-c-1', true, { primaryPersonId: 'demo-p-1', relationship: 'CHILD' }),
    person(4, 'Johan', 'van der Merwe', '1958-09-05', 'M', 'ADULT', 'VALID', 'demo-c-2', false),
    person(5, 'Aisha', 'Patel', '1991-01-30', 'F', 'ADULT', 'MISSING', null, false),
    person(6, 'Naledi', 'Dlamini', '1979-06-18', 'F', 'ADULT', 'WITHDRAWN', 'demo-c-3', false),
    person(7, 'Bongani', 'Dlamini', '2006-12-01', 'M', 'ADULT', 'NEEDS_OWN_CONSENT', null, false, { primaryPersonId: 'demo-p-6', relationship: 'CHILD' }),
    // captured with only what the school knew: a child with no parent on record, and a name only
    person(8, 'Lwazi', 'Ndlovu', null, 'M', 'CHILD', 'MISSING', null, false, { school: 'Sunshine Primary' }),
    person(9, 'Priya', 'Naidoo', null, null, 'UNKNOWN', 'MISSING', null, false),
  ],
  enrolments: [
    { projectId: 'demo-proj-1', personId: 'demo-p-2', attributes: { school: 'Sunshine Primary' }, createdDate: ago(40) },
    { projectId: 'demo-proj-1', personId: 'demo-p-3', attributes: { school: 'Sunshine Primary' }, createdDate: ago(40) },
    { projectId: 'demo-proj-2', personId: 'demo-p-4', attributes: { prescription: '+1.50 both eyes' }, createdDate: ago(12) },
    { projectId: 'demo-proj-4', personId: 'x-1', name: 'Zanele', surname: 'Khumalo', gender: 'F', createdDate: ago(21) },
    { projectId: 'demo-proj-4', personId: 'x-2', name: 'Pieter', surname: 'Jacobs', gender: 'M', createdDate: ago(9) },
  ],
  stock: [{ stockItemId: 'demo-si-1', projectId: 'demo-proj-2', name: 'Reading glasses', targetQuantity: 100 }],
  receipts: [{ receiptId: 'demo-rc-1', projectId: 'demo-proj-2', organizationId: US, stockItemId: 'demo-si-1', quantity: 24, donor: 'Local optometrist', receivedOn: inDays(-20) }],
  handouts: [],
  events: [
    { eventId: 'demo-ev-1', organizationId: PARTNER, title: 'Bake sale at the market', eventType: 'FUNDRAISER', startsOn: inDays(5), endsOn: inDays(5), timeNote: '09:00 to 13:00', location: 'Biscuit Mill market', description: 'Funds for the soup kitchen.' },
    { eventId: 'demo-ev-2', organizationId: 'demo-org-3', title: 'Blanket collection day', eventType: 'DRIVE', startsOn: inDays(8), endsOn: inDays(9), location: 'Salt River hall' },
    { eventId: 'demo-ev-3', organizationId: 'demo-org-4', title: 'Volunteer meet-up', eventType: 'MEETING', startsOn: inDays(12), endsOn: inDays(12), timeNote: '18:00' },
    { eventId: 'demo-ev-4', organizationId: 'demo-org-9', title: 'Umhlanga fundraising braai', eventType: 'FUNDRAISER', startsOn: inDays(7), endsOn: inDays(7), timeNote: '12:00 to 16:00', location: 'Umhlanga promenade' },
  ],
  families: [],
  referrals: [],
  partnerships: [{ partnershipId: 'demo-pt-1', requesterOrganizationId: US, partnerOrganizationId: PARTNER, status: 'ACTIVE' }],
  profileRequests: [],
  careItems: [],
  careEvents: [],
  operators: [{
    createdDate: ago(30), changedByName: STAFF, changedFields: [], legalName: 'Vouchr (Pty) Ltd', registrationNumber: '2025/000000/07',
    physicalAddress: '1 Example Street, Cape Town, 8001', contactDetails: 'privacy@example.org', informationOfficer: 'Demo Information Officer',
  }],
})

const CONSENT_FORM = {
  formVersionId: 'demo-form-v1',
  clauses: [
    { id: 'c-intro', type: 'INFORMATION', title: 'About this demo',
      text: 'This is sample wording so you can see how consent capture works. In the real app, the contract is the organisation\'s POPIA consent, read and signed by the person being helped.' },
    { id: 'c-use', type: 'INFORMATION', title: 'How we use your information',
      text: 'We keep your details so the organisation can enrol you in the projects it runs and keep a record of the help you receive. Only authorised staff can see them.' },
    { id: 'c-rights', type: 'INFORMATION', title: 'Your rights',
      text: 'You may ask to see, correct or delete your information, or withdraw this consent at any time, without losing access to other help.\n\n(Keep scrolling: the Continue button unlocks once you reach the end.)\n\n\n\n\nThank you for reading.' },
    { id: 'c-partner', type: 'PARTNER_SHARING', title: 'Sharing with partner organisations',
      text: 'May partner organisations working with us on a project see that you are enrolled in it?' },
    { id: 'c-referrals', type: 'REFERRALS', title: 'Referrals', text: 'May we refer you to another organisation that could help you?' },
    { id: 'c-agree', type: 'ACKNOWLEDGEMENT', mandatory: true,
      text: 'I have read and understood this form and I agree to the organisation processing my information as described.' },
  ],
}

/** A one-page PDF with two lines of text, built by hand so that no library is needed. Readers rebuild its index. */
const samplePdf = () => {
  const text = 'BT /F1 22 Tf 72 740 Td (Vouchr demo: sample signed consent) Tj /F1 12 Tf 0 -30 Td (This is a placeholder. No real consent was recorded.) Tj ET'
  return new Blob([[
    '%PDF-1.4', '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${text.length} >> stream\n${text}\nendstream endobj`, '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'trailer << /Size 6 /Root 1 0 R >>', '%%EOF',
  ].join('\n')], { type: 'application/pdf' })
}

// ---- looking things up, and showing them the way the API does ----

let db

const nextId = (kind) => `demo-${kind}-${++db.lastId}`
const orgOf = (id) => db.organizations.find((o) => o.organizationId === id)
const personOf = (id) => db.people.find((p) => p.personId === id)
const fullName = (p) => `${p.name} ${p.surname}`
const bySide = (prefix, id) => ({ [`${prefix}OrganizationId`]: id, [`${prefix}OrganizationName`]: orgOf(id).name })
const ageGroup = (birth, category) => (birth ? (new Date().getFullYear() - birth.slice(0, 4) >= 18 ? 'ADULT' : 'CHILD') : category || 'UNKNOWN')

const showPerson = (p) => ({
  ...p,
  missingFields: [
    !p.gender && 'gender', !p.dateOfBirth && 'dateOfBirth', !p.hasIdNumber && 'idNumber', !p.phoneNumber && 'phoneNumber',
    !p.address?.streetAddress && 'address', p.ageGroup === 'CHILD' && !p.school && 'school',
  ].filter(Boolean),
})
const showProject = (p) => {
  const ours = p.organizationId === US
  return { ...p, organizationName: orgOf(p.organizationId).name, canEdit: ours, canAdmin: ours, participant: !ours }
}
const showEnrolment = (e) => {
  const p = personOf(e.personId)
  return p
    ? { ...e, ...p, attributes: e.attributes, createdDate: e.createdDate, organizationId: US, organizationName: orgOf(US).name, registeredByName: STAFF }
    : { ...e, consentStatus: 'VALID', organizationName: orgOf(PARTNER).name, registeredByName: 'Partner staff' }
}
const showStock = (i) => {
  const total = (list) => list.filter((e) => e.stockItemId === i.stockItemId).reduce((n, e) => n + e.quantity, 0)
  const [received, given] = [total(db.receipts), total(db.handouts)]
  return { ...i, received, given, onHand: received - given }
}
const showEntry = (e) => ({
  ...e, organizationName: orgOf(e.organizationId).name, stockItemName: db.stock.find((i) => i.stockItemId === e.stockItemId)?.name,
  projectName: db.projects.find((p) => p.projectId === e.projectId).name, personName: e.personId && fullName(personOf(e.personId)),
  givenByName: STAFF, canDelete: true,
})
const showEvent = (e) => ({
  ...e, organizationName: orgOf(e.organizationId).name, projectName: db.projects.find((p) => p.projectId === e.projectId)?.name, canEdit: e.organizationId === US,
})
const showFamily = (f) => {
  const members = db.people.filter((p) => p.familyId === f.familyId)
  return { ...f, members, memberCount: members.length, hiddenMemberCount: 0, referrals: db.referrals.filter((r) => r.familyId === f.familyId) }
}
const showPartnership = (p) => ({ ...p, ...bySide('requester', p.requesterOrganizationId), ...bySide('partner', p.partnerOrganizationId) })

/** The organisations in the place asked for: everywhere, a city and/or suburb, or our own city. */
function orgsIn({ all, city, suburb }) {
  const is = (value, wanted) => !wanted || value.toLowerCase() === wanted.toLowerCase()
  return db.organizations.filter((o) => all || (is(o.city, city || (suburb ? '' : 'Cape Town')) && is(o.suburb, suburb)))
}
const overlap = (a, b) => a.startsOn <= (b.endsOn || b.startsOn) && (a.endsOn || a.startsOn) >= b.startsOn
const isFundraiser = (e) => e.eventType === 'FUNDRAISER'

function recordCare(item, eventType, more) {
  db.careEvents.unshift({ ...item, eventId: nextId('ce'), eventType, occurredAt: now(), actedByName: STAFF, actedByOrganizationName: orgOf(US).name, ...more })
}
function addCareItem(subject, body) {
  const ours = body.providerOrganizationId === US
  const item = {
    ...body, ...subject, itemId: nextId('ci'), ...bySide('requesting', US), ...bySide('provider', body.providerOrganizationId), internal: ours,
    status: ours ? 'ATTENDING' : 'PENDING', canUpdateStatus: ours,
  }
  db.careItems.push(item)
  recordCare(item, 'CREATED', { toStatus: item.status })
  return item
}
function savePerson(p, details) {
  const given = Object.entries(details).filter(([, v]) => v !== null && v !== undefined)
  Object.assign(p, Object.fromEntries(given.map(([key, v]) => [key, v === '' ? null : v])))
  if (details.address && !Object.values(details.address).some(Boolean)) p.address = null
  if (details.idNumber !== undefined && details.idNumber !== null) p.hasIdNumber = !!details.idNumber
  p.ageGroup = ageGroup(p.dateOfBirth, p.ageCategory)
  return showPerson(p)
}
function signConsent({ signer, coveredPersonIds, acknowledgements }) {
  const adult = personOf(signer.personId)
  savePerson(adult, { dateOfBirth: signer.dateOfBirth, idNumber: signer.idNumber })
  const covered = [...(adult.consentStatus === 'VALID' ? [] : [adult]), ...coveredPersonIds.map(personOf)]
  const consentId = nextId('c')
  covered.forEach((p) => Object.assign(p, { consentId, consentStatus: 'VALID', sharesWithPartners: !!acknowledgements['c-partner'] }))
  return { consentId, personIds: covered.map((p) => p.personId) }
}
function join(familyId, add = [], remove = []) {
  remove.forEach((id) => { personOf(id).familyId = null })
  add.forEach((id) => { personOf(id).familyId = familyId })
}

/** Adds a row with a new id and gives it back. */
function add(list, idField, kind, row) {
  const saved = { [idField]: nextId(kind), createdDate: now(), ...row }
  db[list].push(saved)
  return saved
}
const find = (list, idField, id) => {
  const row = db[list].find((r) => r[idField] === id)
  if (!row) throw new Error('Not found')
  return row
}
const change = (list, idField) => (id, body) => Object.assign(find(list, idField, id), body)
const remove = (list, idField) => (id) => { db[list] = db[list].filter((r) => r[idField] !== id) }
const ofProject = (list, show) => (id) => db[list].filter((r) => r.projectId === id).map(show)
const nothing = () => [] // nobody else uses the demo, so nothing is ever asked of us

// ---- every request: (id in the address, body, query) => reply ----

const ROUTES = {
  'GET /me': () => ({
    role: 'STAFF', platformAdmin: true,
    userOrganizations: { [US]: { ...orgOf(US), role: 'ADMIN' }, 'demo-org-3': { ...orgOf('demo-org-3'), role: 'STAFF' } },
  }),
  'GET /organizations': (_, __, { q }) => db.organizations.slice(3, 6).filter((o) => o.name.toLowerCase().includes(q.toLowerCase())),
  'POST /organizations/:id/staff': () => ({}),
  'GET /operator-details': () => db.operators,
  'PUT /operator-details': (_, body) => {
    const changedFields = Object.keys(body).filter((k) => k !== 'changeReason' && body[k] !== db.operators[0][k])
    db.operators.unshift({ ...body, createdDate: now(), changedByName: STAFF, changedFields })
  },

  'GET /organizations/:id/people': () => db.people.map(showPerson),
  'POST /organizations/:id/people': (_, body) => savePerson(add('people', 'personId', 'p', { consentStatus: 'MISSING', sharesWithPartners: false, familyId: null }), body),
  'GET /people/:id': (id) => showPerson(find('people', 'personId', id)),
  'PATCH /people/:id': (id, body) => savePerson(find('people', 'personId', id), body),
  'GET /people/:id/history': (id) => ({
    careEvents: db.careEvents.filter((e) => e.personId === id || (e.familyId && e.familyId === personOf(id).familyId)),
    received: db.handouts.filter((h) => h.personId === id).map(showEntry),
    profileRequests: db.profileRequests.filter((r) => r.personId === id),
  }),
  'POST /people/:id/profile-requests': (personId, body) => add('profileRequests', 'requestId', 'pr', { personId, ...body, ...bySide('assignee', body.assigneeOrganizationId), status: 'OPEN' }),
  'DELETE /profile-requests/:id': (id) => { find('profileRequests', 'requestId', id).status = 'CANCELLED' },
  'GET /organizations/:id/profile-requests': nothing,
  'GET /organizations/:id/consent-form': () => CONSENT_FORM,
  'POST /organizations/:id/consents': (_, body) => signConsent(body),
  'POST /consents/:id/withdraw': (id) => { db.people.filter((p) => p.consentId === id).forEach((p) => { p.consentStatus = 'WITHDRAWN' }) },
  'GET /consents/:id/pdf': samplePdf,

  'GET /organizations/:id/families': (id) => db.families.filter((f) => f.organizationId === id).map(showFamily),
  'POST /organizations/:id/families': (organizationId, { personIds, ...body }) => {
    const family = add('families', 'familyId', 'f', { organizationId, ...body, status: 'ACTIVE' })
    join(family.familyId, personIds)
    return showFamily(family)
  },
  'GET /families/:id': (id) => showFamily(find('families', 'familyId', id)),
  'PATCH /families/:id': (id, { add: joining, remove: leaving, ...body }) => {
    join(id, joining, leaving)
    if (body.status === 'CLOSED') db.referrals.filter((r) => r.familyId === id).forEach((r) => { r.status = 'CLOSED' })
    return showFamily(change('families', 'familyId')(id, body))
  },
  'POST /families/:id/referrals': (familyId, body) => add('referrals', 'referralId', 'r', { familyId, ...body, ...bySide('to', body.toOrganizationId), status: 'PENDING' }),
  'GET /organizations/:id/referrals': nothing,
  'PATCH /referrals/:id': change('referrals', 'referralId'),

  'GET /organizations/:id/partnerships': (id) => db.partnerships.filter((p) => [p.requesterOrganizationId, p.partnerOrganizationId].includes(id)).map(showPartnership),
  'POST /organizations/:id/partnerships': (id, body) => add('partnerships', 'partnershipId', 'pt', { requesterOrganizationId: id, ...body, status: 'PENDING' }),
  'PATCH /partnerships/:id': change('partnerships', 'partnershipId'),
  'GET /people/:id/care-plan': (id) => db.careItems.filter((i) => i.personId === id),
  'POST /people/:id/care-plan': (personId, body) => addCareItem({ personId }, body),
  'GET /families/:id/care-plan': (id) => db.careItems.filter((i) => i.familyId === id),
  'POST /families/:id/care-plan': (familyId, body) => addCareItem({ familyId, familyName: find('families', 'familyId', familyId).name }, body),
  'GET /organizations/:id/care-items': nothing,
  'PATCH /care-items/:id': (id, { status }) => {
    const item = find('careItems', 'itemId', id)
    recordCare(item, 'STATUS_CHANGED', { fromStatus: item.status, toStatus: status })
    item.status = status
  },
  'POST /care-items/:id/check-ins': (id) => {
    recordCare(find('careItems', 'itemId', id), 'CHECKED_IN')
    find('careItems', 'itemId', id).lastCheckedInAt = now()
  },

  'GET /organizations/:id/projects': (id) => db.projects.filter((p) => id === US && (p.organizationId === US || p.joined)).map(showProject),
  'POST /organizations/:id/projects': (organizationId, body) => showProject(add('projects', 'projectId', 'proj', { organizationId, ...body, status: 'ACTIVE' })),
  'GET /projects/:id': (id) => showProject(find('projects', 'projectId', id)),
  'PATCH /projects/:id': (id, body) => showProject(change('projects', 'projectId')(id, body)),
  'GET /projects/:id/enrolments': ofProject('enrolments', showEnrolment),
  'POST /projects/:id/enrolments': (projectId, body) => add('enrolments', 'beneficiaryId', 'b', { projectId, ...body }),
  'GET /projects/:id/participants': nothing,
  'GET /organizations/:id/participants': nothing,
  'POST /projects/:id/participants': (id) => { db.requested.push(id) },
  'GET /projects/:id/stock': ofProject('stock', showStock),
  'POST /projects/:id/stock': (projectId, body) => add('stock', 'stockItemId', 'si', { projectId, ...body, targetQuantity: Number(body.targetQuantity) || null }),
  'GET /projects/:id/receipts': ofProject('receipts', showEntry),
  'POST /projects/:id/receipts': (projectId, body) => add('receipts', 'receiptId', 'rc', { projectId, ...body, quantity: Number(body.quantity) || null }),
  'DELETE /receipts/:id': remove('receipts', 'receiptId'),
  'GET /projects/:id/handouts': (id) => ({ entries: ofProject('handouts', showEntry)(id), hiddenCount: 0 }),
  'POST /projects/:id/handouts': (projectId, body) => add('handouts', 'handoutId', 'ho', { projectId, ...body, quantity: Number(body.quantity) }),
  'DELETE /handouts/:id': remove('handouts', 'handoutId'),

  'GET /projects/:id/events': (id) => ofProject('events', showEvent)(id).sort((a, b) => a.startsOn.localeCompare(b.startsOn)),
  'POST /organizations/:id/events': (organizationId, body) => add('events', 'eventId', 'ev', { organizationId, ...body, endsOn: body.endsOn || body.startsOn }),
  'PUT /events/:id': (id, body) => change('events', 'eventId')(id, { ...body, endsOn: body.endsOn || body.startsOn }),
  'DELETE /events/:id': remove('events', 'eventId'),
  'GET /organizations/:id/area/places': (_, __, { q = '' }) => {
    const count = (field, matching) => {
      const names = [...new Set(matching.map((o) => o[field]))].sort()
      return names.map((name) => {
        const there = matching.filter((o) => o[field] === name)
        return { city: there[0].city, suburb: field === 'suburb' ? name : null, organizationCount: there.length }
      })
    }
    const matching = (field) => db.organizations.filter((o) => o[field].toLowerCase().includes(q.toLowerCase()))
    return [...count('city', matching('city')), ...(q ? count('suburb', matching('suburb')) : [])]
  },
  'GET /organizations/:id/area/organizations': (_, __, place) => orgsIn(place).filter((o) => o.organizationId !== US).map((o) => ({
    ...o, projectCount: db.projects.filter((p) => p.organizationId === o.organizationId && !p.joined).length,
    partner: db.partnerships.some((p) => p.status === 'ACTIVE' && [p.requesterOrganizationId, p.partnerOrganizationId].includes(o.organizationId)),
  })),
  'GET /organizations/:id/area/projects': (_, __, { of }) => db.projects.filter((p) => p.organizationId === of && !p.joined)
    .map((p) => ({ ...p, relationship: db.requested.includes(p.projectId) ? 'REQUESTED' : 'NONE' })),
  'GET /organizations/:id/area/events': (_, __, { from, to, ...place }) => {
    const here = orgsIn(place).map((o) => o.organizationId)
    const shown = (e) => here.includes(e.organizationId) && e.startsOn && overlap(e, { startsOn: from, endsOn: to })
    const events = db.events.filter(shown)
    const clashes = (e) => isFundraiser(e) && events.some((o) => isFundraiser(o) && o.organizationId !== e.organizationId && overlap(e, o))
    const runs = db.projects.filter((p) => p.status === 'ACTIVE' && shown(p))
      .map((p) => ({ ...showEvent({ ...p, eventId: p.projectId, title: p.name, endsOn: p.endsOn || p.startsOn }), projectRun: true, canEdit: false }))
    return [...events.map((e) => ({ ...showEvent(e), clash: clashes(e) })), ...runs].sort((a, b) => a.startsOn.localeCompare(b.startsOn))
  },
  'GET /organizations/:id/area/clashes': (id, _, dates) => db.events.filter((e) => isFundraiser(e) && e.organizationId !== id && overlap(e, dates)).map(showEvent),
}

/** Answers like the API: the reply, or an error. */
export function demoRequest(method, address, body) {
  const [path, search] = address.split('?')
  const [, collection, id, ...rest] = path.split('/')
  const route = ROUTES[`${method} /${[collection, ...(id ? [':id'] : []), ...rest].join('/')}`]
  if (!route) throw new Error(`The demo does not support ${path}`)
  db = JSON.parse(session.get(DEMO_STATE)) || seed()
  const reply = route(id, body, Object.fromEntries(new URLSearchParams(search)))
  session.set(DEMO_STATE, JSON.stringify(db))
  return reply instanceof Blob ? reply : structuredClone(reply ?? {})
}
