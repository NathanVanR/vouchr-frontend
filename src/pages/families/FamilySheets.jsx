import { useState } from 'react'
import OrgSearch from '../../components/OrgSearch.jsx'
import { Input, PeoplePicker, Submit, TextArea } from '../../components/form.jsx'
import { Action, Load, Problem, Row, Sheet, SheetActions } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { fullName } from '../../lib/format.js'
import { AGE_LABELS, CONSENT_LABELS } from '../../lib/labels.js'
import { useForm } from '../../lib/forms.js'

/** Family members with their age group, school and consent. */
export const Members = ({ members, empty }) => (
  <ul className="mt">
    {members.map((m) => (
      <Row
        key={m.personId} title={fullName(m)}
        meta={`${AGE_LABELS[m.ageGroup].toLowerCase()}${m.school ? `, ${m.school}` : ''} · ${CONSENT_LABELS[m.consentStatus]}`}
      />
    ))}
    {members.length === 0 && <li className="muted">{empty}</li>}
  </ul>
)

/** A new family, or changes to one. Members taken out are only marked until it is saved. */
export function FamilySheet({ orgId, family, people, onClose }) {
  const form = useForm({ name: family?.name || '', needs: family?.needs || '' })
  const [adding, setAdding] = useState([])
  const [removing, setRemoving] = useState([])
  const [error, setError] = useState('')
  const save = useSave(
    () => (family
      ? api.patch(`/families/${family.familyId}`, { ...form.values, add: adding, remove: removing })
      : api.post(`/organizations/${orgId}/families`, { ...form.values, personIds: adding })),
    family ? 'Family saved.' : 'Family created.', onClose, { quiet: true },
  )
  function submit(e) {
    e.preventDefault()
    setError(form.values.name.trim() ? '' : 'Enter the family surname.')
    if (form.values.name.trim()) save.mutate(null, { onError: (err) => setError(err.message || 'Could not save the family') })
  }
  return (
    <Sheet title={family ? 'Edit family' : 'New family'} onClose={onClose}>
      <form onSubmit={submit}>
        <Input form={form} name="name" label="Family surname" maxLength={255} placeholder="Dlamini" autoFocus={!family} />
        <TextArea form={form} name="needs" label={`What the family needs${family ? '' : ' (optional)'}`} maxLength={4000} />
        <h3>Members{family ? '' : ' (optional)'}</h3>
        {family && (
          <>
            <ul className="mt">
              {family.members.map((m) => {
                const out = removing.includes(m.personId)
                const toggle = () => setRemoving(out ? removing.filter((id) => id !== m.personId) : [...removing, m.personId])
                return (
                  <Row
                    key={m.personId} title={<span className={out ? 'muted' : ''} style={{ textDecoration: out ? 'line-through' : 'none' }}>{fullName(m)}</span>}
                    actions={<Action quiet danger={!out} onClick={toggle}>{out ? 'Undo' : 'Remove'}</Action>}
                  />
                )
              })}
              {family.members.length === 0 && <li className="muted">No members yet.</li>}
            </ul>
            <h4 className="mt">Add members</h4>
          </>
        )}
        <div className="mt">
          <PeoplePicker people={people.filter((p) => !p.familyId)} selected={adding} onChange={setAdding} empty="Everyone is already in a family." />
        </div>
        <Problem>{error}</Problem>
        <SheetActions onCancel={onClose}>
          <Submit saving={save.isPending} label={family ? 'Save' : 'Create family'} busyLabel={family ? 'Saving…' : 'Creating…'} />
        </SheetActions>
      </form>
    </Sheet>
  )
}

export function ReferSheet({ orgId, family, onClose }) {
  const [chosen, setChosen] = useState(null)
  const form = useForm({ reason: '' })
  const send = useSave(() => api.post(`/families/${family.familyId}/referrals`, { ...form.values, toOrganizationId: chosen.organizationId }), 'Referral sent.', onClose)
  return (
    <Sheet title={`Refer ${family.name}`} onClose={onClose}>
      <p className="muted">
        The other organisation first sees the family&apos;s name and needs. It only sees members after it accepts, and only members who have a valid
        consent that allows sharing with partners.
      </p>
      <div className="mt">
        <OrgSearch orgId={orgId} label="Find an organisation" action="Choose" onChoose={setChosen} />
        <p className="muted">{chosen ? `Referring to: ${chosen.name}` : 'No organisation chosen yet.'}</p>
      </div>
      <div className="mt"><TextArea form={form} name="reason" label="Why, and what help is needed (optional)" maxLength={1000} /></div>
      <SheetActions onCancel={onClose}>
        <button type="button" className="btn" disabled={!chosen || send.isPending} onClick={() => send.mutate()}>{send.isPending ? 'Sending…' : 'Send referral'}</button>
      </SheetActions>
    </Sheet>
  )
}

/** A family another organisation referred to us, once we accepted: only the members we may see. */
export function ReferredFamilySheet({ familyId, onClose }) {
  const family = useApi(`/families/${familyId}`)
  return (
    <Sheet title="Referred family" onClose={onClose}>
      <Load from={family} height={120} error="Could not load the family">
        {(f) => (
          <>
            <h3>{f.name} <span className="muted small">from {f.organizationName}</span></h3>
            <p className="mt">{f.needs ? <><strong>Needs:</strong> {f.needs}</> : <span className="muted">No needs recorded.</span>}</p>
            <h4 className="mt">Members you can see</h4>
            <Members members={f.members} empty="None." />
            {f.hiddenMemberCount > 0 && (
              <p className="muted small mt">
                {f.hiddenMemberCount} of {f.memberCount} members are not shown: they have no valid consent, or did not agree to be shared with partner organisations.
              </p>
            )}
          </>
        )}
      </Load>
    </Sheet>
  )
}
