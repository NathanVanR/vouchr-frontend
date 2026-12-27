import { useState } from 'react'
import { AddressFields, Chip, Choice, Field, Input, Select, Submit } from '../../components/form.jsx'
import { Load, Problem, Results, Sheet, SheetActions } from '../../components/ui.jsx'
import { FRESH, api, useApi, useSave } from '../../lib/api.js'
import { fullName } from '../../lib/format.js'
import { RELATIONSHIP_LABELS } from '../../lib/labels.js'
import { BirthDate, Gender, IdNumber } from './PersonFields.jsx'
import { EMPTY_ADDRESS, useForm } from '../../lib/forms.js'
import { addressOf, detailsProblem } from '../../lib/validation.js'

/** Search for the adult this person is registered under. */
function AdultPicker({ adults, value, onChange }) {
  const [text, setText] = useState('')
  const chosen = adults.find((p) => p.personId === value)
  const q = text.trim().toLowerCase()
  if (chosen) return <div className="field"><label>Adult</label><div><Chip label={fullName(chosen)} onRemove={() => onChange('')} /></div></div>
  return (
    <div>
      <Field label="Adult"><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search adults by name…" autoComplete="off" /></Field>
      {q && (
        <Results
          items={adults.filter((p) => fullName(p).toLowerCase().includes(q)).slice(0, 8)} label={fullName} action="Choose" empty="No adult found."
          onPick={(p) => { onChange(p.personId); setText('') }}
        />
      )}
    </div>
  )
}

const TEXT = ['name', 'surname', 'gender', 'school', 'idNumber', 'dateOfBirth', 'phoneNumber', 'email', 'relationship']

function PersonForm({ orgId, person, people, onDone, onClose }) {
  const adults = people.filter((p) => p.ageGroup !== 'CHILD' && p.personId !== person?.personId)
  const form = useForm({
    ...EMPTY_ADDRESS,
    ...Object.fromEntries(Object.entries(person?.address || {}).map(([key, v]) => [key, v || ''])),
    ...Object.fromEntries(TEXT.map((key) => [key, person?.[key] || ''])),
    ageCategory: person?.ageGroup || 'ADULT',
    primaryPersonId: adults.find((p) => p.personId === person?.primaryPersonId)?.personId || '',
    consentWhen: 'later',
  })
  const f = form.values
  const [error, setError] = useState('')
  const save = useSave(
    (details) => (person ? api.patch(`/people/${person.personId}`, details) : api.post(`/organizations/${orgId}/people`, details)),
    person ? 'Details saved.' : 'Person added.', (saved) => onDone(saved, f.consentWhen === 'now'), { quiet: true },
  )

  function submit(e) {
    e.preventDefault()
    const problem = f.name.trim() && f.surname.trim() ? detailsProblem(f) : 'Enter the first name and surname.'
    setError(problem)
    if (problem) return
    // blank text clears what is on file; choices that were not made stay as they are
    const details = {
      ...Object.fromEntries(TEXT.map((key) => [key, f[key].trim()])), address: addressOf(f), primaryPersonId: f.primaryPersonId || null,
      gender: f.gender || null, dateOfBirth: f.dateOfBirth || null, relationship: f.relationship || null,
      ageCategory: f.ageCategory === 'UNKNOWN' ? null : f.ageCategory,
    }
    save.mutate(details, { onError: (err) => setError(err.message || 'Could not save this person') })
  }
  return (
    <form onSubmit={submit}>
      <p className="muted">
        Only a name and surname are needed. Add whatever else you know now and fill in the rest later.
        {!person && ' Consent can be captured now or later; a person needs a valid consent before they can take part in a project or have anything shared.'}
      </p>
      <div className="mt">
        <Choice form={form} name="ageCategory" options={[['ADULT', 'Adult'], ['CHILD', 'Child (under 18)'], ['UNKNOWN', 'Not sure yet']]} aria-label="Age group" />
      </div>
      <div className="field-row">
        <Input form={form} name="name" label="First name" maxLength={255} autoComplete="off" autoFocus={!person} />
        <Input form={form} name="surname" label="Surname" maxLength={255} autoComplete="off" />
      </div>
      <div className="field-row">
        <Gender form={form} label="Gender (optional)" />
        <Input form={form} name="school" label="School (optional)" maxLength={255} />
      </div>
      <div className="field-row">
        <IdNumber form={form} label="South African ID number (optional)" />
        <BirthDate form={form} label="Date of birth (optional)" />
      </div>
      <div className="field-row">
        <Input form={form} name="phoneNumber" label="Phone number (optional)" type="tel" />
        <Input form={form} name="email" label="Email (optional)" type="email" />
      </div>
      <h3>Address (optional)</h3>
      <AddressFields form={form} />
      <h3>Registered under (optional)</h3>
      <p className="muted small" style={{ margin: '4px 0 10px' }}>Leave empty for a child with no parent on record.</p>
      <div className="field-row">
        <AdultPicker adults={adults} value={f.primaryPersonId} onChange={(primaryPersonId) => form.set({ primaryPersonId })} />
        <Select form={form} name="relationship" label="Relationship to them" empty="—" options={RELATIONSHIP_LABELS} />
      </div>
      {!person && (
        <>
          <h3>Consent</h3>
          <div style={{ marginTop: 10 }}>
            <Choice form={form} name="consentWhen" options={[['later', 'Capture consent later'], ['now', 'Capture consent now']]} aria-label="Consent" />
          </div>
        </>
      )}
      <Problem>{error}</Problem>
      <SheetActions onCancel={onClose}><Submit saving={save.isPending} label={person ? 'Save changes' : 'Add person'} /></SheetActions>
    </form>
  )
}

/** Add a person (no personId) or fill in more of their details. onDone(person, captureConsentNow) runs after saving. */
export default function PersonSheet({ personId, onClose, ...rest }) {
  const person = useApi(personId && `/people/${personId}`, FRESH)
  return (
    <Sheet title={personId ? 'Update person' : 'Add a person'} onClose={onClose}>
      {personId
        ? <Load from={person} height={200} error="Could not load this person">{(data) => <PersonForm person={data} onClose={onClose} {...rest} />}</Load>
        : <PersonForm onClose={onClose} {...rest} />}
    </Sheet>
  )
}
