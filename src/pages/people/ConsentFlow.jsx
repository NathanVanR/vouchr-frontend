// Staff-only witnessed consent, on one device, in four steps: who signs and which children are covered; the signer reads the
// contract and makes the optional choices; the signer signs, which is also where the required clause is agreed; the staff member
// confirms they witnessed it. Everyone it covers is already registered.
import { useRef, useState } from 'react'
import { useToast } from '../../app/context.js'
import SignaturePad from '../../components/SignaturePad.jsx'
import { Field, PeoplePicker } from '../../components/form.jsx'
import { Load, Loading, Problem, Sheet } from '../../components/ui.jsx'
import { FRESH, api, openConsentPdf, useApi, useSave } from '../../lib/api.js'
import { fullName, todayIso } from '../../lib/format.js'
import { plural } from '../../lib/labels.js'
import { birthFromId, identityProblem, isAdult } from '../../lib/validation.js'

const STEPS = { who: 'Who signs?', read: 'Please read', sign: 'Sign', witness: 'Staff witness' }
const OPTIONAL = ['PARTNER_SHARING', 'REFERRALS', 'SPECIAL_INFORMATION', 'ANONYMISED_RESEARCH']
const isOptional = (clause) => OPTIONAL.includes(clause.type)
/** Agreed by signing, under the statement shown above the signature. */
const isRequired = (clause) => clause.mandatory && clause.type !== 'ANONYMISED_RESEARCH'

/** One step: where we are, its content, what went wrong, and the buttons. */
function Step({ name, error, onBack, next, children }) {
  const number = Object.keys(STEPS).indexOf(name) + 1
  return (
    <>
      <div className="wizard-steps" aria-hidden="true">{Object.keys(STEPS).map((s, i) => <i key={s} className={i < number ? 'on' : ''} />)}</div>
      <h3 style={{ marginBottom: 10 }}>Step {number} of 4 — {STEPS[name]}</h3>
      {children}
      <Problem>{error}</Problem>
      <div className="sheet-actions">
        {onBack && <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>}
        {next && <button type="button" className="btn" {...next} />}
      </div>
    </>
  )
}

const Tick = ({ checked, onChange, children }) => (
  <label className="check-row"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>
)

function ReadStep({ form, choices, onChoose, onBack, onNext }) {
  const [atEnd, setAtEnd] = useState(false)
  const check = (box) => box && !atEnd && box.scrollTop + box.clientHeight >= box.scrollHeight - 4 && setAtEnd(true)
  const optional = form.clauses.filter(isOptional)
  return (
    <Step name="read" onBack={onBack} next={{ disabled: !atEnd, onClick: onNext, children: 'Next' }}>
      <p className="message warn">
        <strong>Hand the device to the person signing.</strong> They must read everything below and make their choices. They agree to it by signing on the next screen.
      </p>
      <div className="consent-scroll mt" tabIndex={0} onScroll={(e) => check(e.currentTarget)} ref={check}>
        {form.clauses.filter((c) => !isOptional(c)).map((c) => (
          <section className="consent-clause" key={c.id}>{c.title && <h3>{c.title}</h3>}<p>{c.text}</p></section>
        ))}
      </div>
      {!atEnd && <p className="muted small mt">Scroll to the end of the text to continue.</p>}
      {optional.length > 0 && (
        <div className="mt">
          <h3>Your choices</h3>
          <p className="muted small" style={{ margin: '4px 0 8px' }}>These are optional. Saying no does not stop you being considered for help.</p>
          {optional.map((c) => (
            <div className="consent-clause" key={c.id}>
              {c.title && <strong>{c.title}</strong>}
              <p>{c.text}</p>
              <Tick checked={!!choices[c.id]} onChange={(yes) => onChoose({ ...choices, [c.id]: yes })}>Yes, I agree to this</Tick>
            </div>
          ))}
        </div>
      )}
    </Step>
  )
}

function Saved({ consent, onClose }) {
  const toast = useToast()
  const view = async () => {
    const problem = await openConsentPdf(consent.consentId)
    if (problem) toast(problem, 'error')
  }
  return (
    <>
      <p>The signed consent has been recorded and a sealed copy has been stored. It covers {plural(consent.personIds.length, 'person', 'people')}.</p>
      <div className="sheet-actions">
        <button type="button" className="btn btn-ghost" onClick={view}>View signed copy (PDF)</button>
        <button type="button" className="btn" onClick={onClose}>Done</button>
      </div>
    </>
  )
}

/** person: an adult who signs for themselves, or a child, for whom an adult in the family signs. */
function Flow({ orgId, people, person, onClose }) {
  const forChild = person.ageGroup === 'CHILD'
  const signers = forChild ? people.filter((p) => p.ageGroup !== 'CHILD' && person.familyId && p.familyId === person.familyId) : [person]
  const [signerId, setSignerId] = useState(signers[0]?.personId)
  const signer = people.find((p) => p.personId === signerId)
  const [step, setStep] = useState('who')
  const [error, setError] = useState('')
  const [typed, setTyped] = useState({}) // the signer's ID number and date of birth, once staff change them
  const [picked, setPicked] = useState(forChild ? [person.personId] : [])
  const [choices, setChoices] = useState({})
  const [relationship, setRelationship] = useState('PARENT')
  const [signature, setSignature] = useState('')
  const [witnessed, setWitnessed] = useState(false)
  const pad = useRef(null)

  // children in the signer's family who still need a consent
  const coverable = people.filter((p) => p.ageGroup === 'CHILD' && p.consentStatus !== 'VALID' && p.familyId && p.familyId === signer?.familyId)
  const children = picked.filter((id) => coverable.some((p) => p.personId === id))
  const signsForSelf = signer?.consentStatus !== 'VALID'
  // the list has no ID numbers, so it comes from the signer's own record
  const record = useApi(signer?.hasIdNumber && `/people/${signerId}`, FRESH)
  const loadingRecord = signer?.hasIdNumber && record.isPending
  const idNumber = typed.idNumber ?? record.data?.idNumber ?? ''
  const birth = typed.birth ?? ((typed.idNumber && birthFromId(typed.idNumber)) || signer?.dateOfBirth || birthFromId(idNumber))
  const form = useApi(step !== 'who' && `/organizations/${orgId}/consent-form`)
  const save = useSave((consent) => api.post(`/organizations/${orgId}/consents`, consent), 'Consent saved.', null, { quiet: true })

  const go = (next) => { setError(''); setStep(next) }

  function whoProblem() {
    if (loadingRecord) return 'Loading the details on file. Try again in a moment.'
    if (!idNumber && !signer.hasIdNumber) return 'Enter a valid 13-digit South African ID number.'
    if (!birth) return 'Enter the date of birth.'
    if (identityProblem(idNumber, birth)) return identityProblem(idNumber, birth)
    if (!isAdult(birth)) return 'The person signing must be 18 or older.'
    if (signsForSelf || children.length) return ''
    return 'This person already has a consent. To add children, tick at least one child in their family. Other adults sign their own consent.'
  }
  function submit() {
    const asked = form.data.clauses.filter((c) => c.type !== 'INFORMATION')
    save.mutate({
      formVersionId: form.data.formVersionId,
      signer: { personId: signerId, dateOfBirth: birth, idNumber: idNumber || null },
      coveredPersonIds: children,
      relationshipToDependents: children.length ? relationship : null,
      acknowledgements: Object.fromEntries(asked.map((c) => [c.id, isRequired(c) || !!choices[c.id]])),
      signaturePng: signature,
      witnessConfirmed: true,
    }, { onError: (err) => setError(err.message || 'Could not save the consent') })
  }

  if (save.data) return <Saved consent={save.data} onClose={onClose} />

  if (!signer) {
    return (
      <Step name="who">
        <p>A child is covered by the consent of a registered parent or legal guardian in the same family.</p>
        <p className="muted mt">
          Add the parent or guardian as a person, give them a consent, and put them and the child in the same family on the Families tab first.
        </p>
      </Step>
    )
  }
  const name = fullName(signer)

  if (step === 'who') {
    const next = () => { const problem = whoProblem(); if (problem) setError(problem); else go('read') }
    return (
      <Step name="who" error={error} next={{ onClick: next, children: 'Next' }}>
        <p className="muted">
          {forChild
            ? 'A child is covered by the consent of a registered parent or legal guardian in the same family.'
            : <><strong>{name}</strong> signs for themselves. A parent or legal guardian&apos;s signature can also cover children under 18 in their family.</>}
        </p>
        {forChild && signers.length > 1 && (
          <div className="mt">
            <Field label="Who is signing?">
              <select value={signerId} onChange={(e) => { setSignerId(e.target.value); setTyped({}) }}>
                {signers.map((p) => <option key={p.personId} value={p.personId}>{fullName(p)}{p.consentStatus === 'VALID' ? ' (has a consent: add children)' : ''}</option>)}
              </select>
            </Field>
          </div>
        )}
        {forChild && signers.length === 1 && <p className="mt"><strong>Signer:</strong> {name}</p>}
        {loadingRecord ? <Loading height={44} /> : (
          <>
            <Field label="South African ID number">
              <input inputMode="numeric" maxLength={13} value={idNumber} onChange={(e) => setTyped({ ...typed, idNumber: e.target.value.trim() })} />
            </Field>
            <Field label="Date of birth">
              <input type="date" value={birth} max={todayIso()} onChange={(e) => setTyped({ ...typed, birth: e.target.value })} />
            </Field>
            <p className="muted small" style={{ margin: '-4px 0 10px' }}>
              Saved to {name}&apos;s record when they sign. The date follows the ID number; both can be corrected here.
            </p>
          </>
        )}
        <h3 className="mt">Children covered by this signature</h3>
        <p className="muted small" style={{ margin: '4px 0 10px' }}>Children in the same family as the signer who still need a consent. Add as many as needed.</p>
        <PeoplePicker
          people={coverable} selected={children} onChange={setPicked} placeholder="Search children by name or school…"
          empty={signer.familyId
            ? 'No children in this family are waiting for a consent.'
            : 'This person is not in a family yet, so there are no children to cover. Add them to a family on the Families tab.'}
        />
      </Step>
    )
  }
  if (step === 'read') {
    if (!form.data) return <Step name="read" onBack={() => go('who')}><Load from={form} height={160} error="Could not load the consent form" /></Step>
    return <ReadStep form={form.data} choices={choices} onChoose={setChoices} onBack={() => go('who')} onNext={() => go('sign')} />
  }
  if (step === 'sign') {
    const next = () => {
      if (pad.current.isEmpty()) return setError('Please sign in the box.')
      setSignature(pad.current.toDataUrl())
      return go('witness')
    }
    return (
      <Step name="sign" error={error} onBack={() => go('read')} next={{ onClick: next, children: 'Next' }}>
        <p><strong>{name}</strong>, please sign below.</p>
        {children.length > 0 && (
          <div className="mt">
            <Field label={`Your relationship to the ${children.length === 1 ? 'child' : 'children'} covered by your signature`}>
              <select value={relationship} onChange={(e) => setRelationship(e.target.value)}>
                <option value="PARENT">Parent</option>
                <option value="LEGAL_GUARDIAN">Legal guardian</option>
              </select>
            </Field>
          </div>
        )}
        <div className="message warn mt" style={{ fontWeight: 500 }}>
          <p><strong>By signing below, I confirm that:</strong></p>
          <ul style={{ listStyle: 'disc', paddingLeft: 20 }}>
            {form.data.clauses.filter(isRequired).map((c) => <li key={c.id}>{c.checkboxLabel || 'I have read this document and I agree to it.'}</li>)}
          </ul>
        </div>
        <p className="label mt">Signature: sign with your finger or a mouse</p>
        <SignaturePad ref={pad} />
        <button type="button" className="link-btn" onClick={() => pad.current.clear()}>Clear signature</button>
      </Step>
    )
  }
  const signsFor = [signsForSelf && 'for themselves', children.length && `for ${plural(children.length, 'child', 'children')}`].filter(Boolean).join(' and ')
  return (
    <Step
      name="witness" error={error} onBack={() => go('sign')}
      next={{ disabled: !witnessed || save.isPending, onClick: submit, children: save.isPending ? 'Saving…' : 'Save signed consent' }}
    >
      <p><strong>Hand the device back to the staff member.</strong></p>
      <p className="mt">{name} is signing {signsFor}.</p>
      <img src={signature} alt="Signature" className="signature-preview mt" />
      <Tick checked={witnessed} onChange={setWitnessed}>
        I am the staff member logged in on this device, and I watched this person read the consent and sign it
        {children.length > 0 && ', and I have checked that they are the parent or legal guardian of the children covered'}.
      </Tick>
    </Step>
  )
}

export default function ConsentFlow({ onClose, ...rest }) {
  return <Sheet title="Capture consent" onClose={onClose} closeLabel="Cancel"><Flow onClose={onClose} {...rest} /></Sheet>
}
