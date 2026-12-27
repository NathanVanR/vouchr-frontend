// Asking a partner to complete a partly filled profile, e.g. on a home visit. The person stays with us: the partner only sees
// their name and which details are missing, can only fill those in, and sees nothing once it has.
import { useState } from 'react'
import { AddressFields, Input, Select, Submit } from '../../components/form.jsx'
import { Load, Problem, Sheet, SheetActions } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { fullName } from '../../lib/format.js'
import { activePartners, missingNames } from '../../lib/labels.js'
import { BirthDate, Gender, IdNumber } from './PersonFields.jsx'
import { EMPTY_ADDRESS, clean, useForm } from '../../lib/forms.js'
import { addressOf, detailsProblem } from '../../lib/validation.js'

function AskForm({ person, partners, onClose }) {
  const form = useForm({ assigneeOrganizationId: partners[0].id, note: '' })
  const ask = useSave(() => api.post(`/people/${person.personId}/profile-requests`, clean(form.values)), 'Request sent.', onClose)
  return (
    <form onSubmit={(e) => { e.preventDefault(); ask.mutate() }}>
      <p className="muted">
        They will see {fullName(person)} and that these details are missing: {missingNames(person) || 'none'}. They can only fill
        those in, and lose sight of {person.name} once they submit. {person.name} stays registered with us.
      </p>
      <Select form={form} name="assigneeOrganizationId" label="Which partner?" options={partners.map((p) => [p.id, p.name])} />
      <Input form={form} name="note" label="Note (optional)" hint="e.g. Home visit on Tuesday. They see this note." maxLength={500} />
      <SheetActions onCancel={onClose}><Submit saving={ask.isPending} label="Send request" busyLabel="Sending…" /></SheetActions>
    </form>
  )
}

export function AskPartnerSheet({ orgId, person, onClose }) {
  const partnerships = useApi(`/organizations/${orgId}/partnerships`)
  return (
    <Sheet title={`Ask a partner to complete ${person.name}'s profile`} onClose={onClose}>
      <Load from={partnerships} height={120}>
        {(all) => {
          const partners = activePartners(all, orgId)
          return partners.length
            ? <AskForm person={person} partners={partners} onClose={onClose} />
            : <p className="muted">You have no active partners yet. An admin can set one up on the Partners page.</p>
        }}
      </Load>
    </Sheet>
  )
}

/** The partner's side: fills in what is missing. The server refuses anything else. */
export function CompleteProfileSheet({ request, onClose }) {
  const asked = (field) => request.missingFields.includes(field)
  const form = useForm({ gender: '', dateOfBirth: '', idNumber: '', phoneNumber: '', school: '', ...EMPTY_ADDRESS })
  const f = form.values
  const [error, setError] = useState('')
  const save = useSave((details) => api.patch(`/profile-requests/${request.requestId}`, details), 'Details saved. Thank you.', onClose, { quiet: true })

  function submit(e) {
    e.preventDefault()
    const address = addressOf(f)
    const all = { ...f, address: Object.values(address).some(Boolean) ? address : '' }
    const given = Object.entries(clean(all)).filter(([field, value]) => value && asked(field))
    const problem = detailsProblem(f) || (given.length ? '' : 'Fill in at least one of the missing details.')
    setError(problem)
    if (!problem) save.mutate(Object.fromEntries(given), { onError: (err) => setError(err.message || 'Could not save these details') })
  }
  return (
    <Sheet title={`Complete ${request.personName}'s details`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted">
          Requested by {request.requestingOrganizationName}{request.note ? `: ${request.note}` : ''}. Only the details that are still
          missing are shown. Once you save, this request is finished and you will no longer see {request.personName}.
        </p>
        {asked('gender') && <Gender form={form} label="Gender" />}
        <div className="field-row">
          {asked('idNumber') && <IdNumber form={form} label="South African ID number" fillBirth={asked('dateOfBirth')} />}
          {asked('dateOfBirth') && <BirthDate form={form} label="Date of birth" />}
        </div>
        {asked('phoneNumber') && <Input form={form} name="phoneNumber" label="Phone number" type="tel" />}
        {asked('school') && <Input form={form} name="school" label="School" maxLength={255} />}
        {asked('address') && <><h3>Address</h3><AddressFields form={form} /></>}
        <Problem>{error}</Problem>
        <SheetActions onCancel={onClose}><Submit saving={save.isPending} label="Save details" /></SheetActions>
      </form>
    </Sheet>
  )
}
