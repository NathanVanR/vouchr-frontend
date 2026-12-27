// Forms: `const form = useForm({ name: '' })`, then `<Input form={form} name="name" label="Name" />`.
import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import { dmyToIso, isoToDmy, maskDate, todayIso } from '../lib/format.js'
import { Icon } from './Icon.jsx'
import { Results } from './ui.jsx'

/** A labelled control: <Field label="Name"><input /></Field>. The label is tied to it automatically. */
export function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

const bind = (form, name) => ({ value: form.values[name], onChange: (e) => form.set({ [name]: e.target.value }) })

export const Input = ({ form, name, label, hint, ...rest }) => (
  <Field label={label} hint={hint}><input {...bind(form, name)} {...rest} /></Field>
)

export const TextArea = ({ form, name, label, ...rest }) => (
  <Field label={label}><textarea rows={3} {...bind(form, name)} {...rest} /></Field>
)

/** options: { VALUE: 'Label' } or [['VALUE', 'Label']]. empty: the label of the "nothing chosen" option. */
export function Select({ form, name, label, hint, options, empty, ...rest }) {
  const list = Array.isArray(options) ? options : Object.entries(options)
  return (
    <Field label={label} hint={hint}>
      <select {...bind(form, name)} {...rest}>
        {empty !== undefined && <option value="">{empty}</option>}
        {list.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Field>
  )
}

export const Check = ({ form, name, children }) => (
  <label className="check-row">
    <input type="checkbox" checked={form.values[name]} onChange={(e) => form.set({ [name]: e.target.checked })} /> {children}
  </label>
)

/** Radio buttons shown as chips. */
export const Choice = ({ form, name, options, ...rest }) => (
  <div className="choice-row" role="radiogroup" {...rest}>
    {options.map(([value, label]) => (
      <label className="choice" key={value}>
        <input type="radio" name={name} value={value} checked={form.values[name] === value} onChange={() => form.set({ [name]: value })} /> {label}
      </label>
    ))}
  </div>
)

export const Submit = ({ saving, label, busyLabel = 'Saving…', ...rest }) => (
  <button type="submit" className="btn" disabled={saving} {...rest}>{saving ? busyLabel : label}</button>
)

/** A day up to today, in the browser's own date picker. */
export const PastDate = (props) => <Input type="date" max={todayIso()} {...props} />

function DayInput({ id, value, onChange, min, required }) {
  const [text, setText] = useState(isoToDmy(value)) // read once: the field then keeps its own text
  const input = useRef(null)
  const picker = useRef(null)
  const iso = dmyToIso(text)
  let problem = ''
  if (text && !iso) problem = 'Enter the date as day/month/year, for example 19/11/2026.'
  else if (iso && min && iso < min) problem = 'That date is too early.'
  useEffect(() => input.current.setCustomValidity(problem), [problem])
  const type = (next) => { setText(next); onChange(dmyToIso(next)) }
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input
        ref={input} id={id} inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy" maxLength={10} required={required}
        value={text} onChange={(e) => type(maskDate(e.target.value))} style={{ flex: 1, minWidth: 0 }}
      />
      <button type="button" className="btn btn-ghost btn-sm" aria-label="Pick a date from a calendar" onClick={() => picker.current.showPicker?.()}>
        <Icon name="calendar" small />
      </button>
      {/* only used to pick: its own display format is never shown */}
      <input
        ref={picker} type="date" tabIndex={-1} aria-hidden="true" min={min} value={iso} onChange={(e) => type(isoToDmy(e.target.value))}
        style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}
      />
    </div>
  )
}

/** A date that always reads day/month/year, whatever the browser's language. The value is "YYYY-MM-DD", or '' until it is complete. */
export const DateInput = ({ form, name, label, hint, ...rest }) => (
  <Field label={label} hint={hint}><DayInput value={form.values[name]} onChange={(day) => form.set({ [name]: day })} {...rest} /></Field>
)

export const AddressFields = ({ form }) => (
  <>
    <div className="field-row" style={{ marginTop: 10 }}>
      <Input form={form} name="unitNumber" label="Unit number" />
      <Input form={form} name="complexName" label="Complex / building" />
    </div>
    <Input form={form} name="streetAddress" label="Street address" maxLength={255} placeholder="12 Mandela Way" />
    <div className="field-row">
      <Input form={form} name="suburb" label="Suburb" />
      <Input form={form} name="city" label="City" />
      <Input form={form} name="province" label="Province" />
    </div>
  </>
)

/** A search box. With a form it is `<SearchBox label="Find a person" value={query} onChange={setQuery} />`. */
export function SearchBox({ label, value, onChange, hint, children, ...rest }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" {...rest} />
      {hint && <span className="field-hint">{hint}</span>}
      {children}
    </div>
  )
}

export const Chip = ({ label, onRemove }) => (
  <span className="mp-chip">{label}<button type="button" aria-label={`Remove ${label}`} onClick={onRemove}>×</button></span>
)

/** Type to find people, tap Add, remove with the ×. `selected` holds the chosen person ids. */
export function PeoplePicker({ people, selected, onChange, empty, placeholder = 'Search by name or school…' }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const name = (p) => `${p.name} ${p.surname}`
  const found = people.filter((p) => !selected.includes(p.personId) && `${name(p)} ${p.school || ''}`.toLowerCase().includes(q))
  return (
    <div>
      <input
        type="search" aria-label="Search people" autoComplete="off" placeholder={placeholder} disabled={people.length === 0}
        value={query} onChange={(e) => setQuery(e.target.value)}
      />
      {q && (
        <Results
          items={found.slice(0, 8)} action="Add" empty="No one found." onPick={(p) => { onChange([...selected, p.personId]); setQuery('') }}
          label={(p) => (
            <>{name(p)}<span className="muted small">{p.ageGroup === 'CHILD' ? ' · child' : ''}{p.school ? ` · ${p.school}` : ''}</span></>
          )}
        />
      )}
      {people.length === 0 && <p className="muted small mt">{empty}</p>}
      <div className={selected.length ? 'mt' : undefined}>
        {people.filter((p) => selected.includes(p.personId)).map((p) => (
          <Chip key={p.personId} label={name(p)} onRemove={() => onChange(selected.filter((id) => id !== p.personId))} />
        ))}
      </div>
    </div>
  )
}
