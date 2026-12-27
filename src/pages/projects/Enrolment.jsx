import { useState } from 'react'
import { Input, SearchBox, Submit } from '../../components/form.jsx'
import { Badge, Card, Empty, Load, Results, Row, Sheet, SheetActions } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { formatDate, fullName } from '../../lib/format.js'
import { CONSENT_LABELS, EXTRA_FIELDS } from '../../lib/labels.js'
import { clean, useForm } from '../../lib/forms.js'

const extrasOf = (project) => EXTRA_FIELDS[project.projectType] || []

function DetailsSheet({ person, extras, saving, onSubmit, onClose }) {
  const form = useForm(Object.fromEntries(extras.map((f) => [f.key, ''])))
  return (
    <Sheet title={`Enrol ${fullName(person)}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(clean(form.values)) }}>
        {extras.map((f) => <Input key={f.key} form={form} name={f.key} label={f.label} placeholder={f.placeholder} maxLength={255} />)}
        <SheetActions onCancel={onClose}><Submit saving={saving} label="Enrol" busyLabel="Enrolling…" /></SheetActions>
      </form>
    </Sheet>
  )
}

/** Enrol somebody with a valid consent. Some types of project ask for extra details first. */
export function EnrolCard({ project, orgId, enrolled }) {
  const people = useApi(`/organizations/${orgId}/people`)
  const [text, setText] = useState('')
  const [person, setPerson] = useState(null)
  const extras = extrasOf(project)
  const q = text.trim().toLowerCase()
  const found = (people.data ?? []).filter(
    (p) => p.consentStatus === 'VALID' && !enrolled.some((e) => e.personId === p.personId) && fullName(p).toLowerCase().includes(q),
  )
  const enrol = useSave(
    ({ who, attributes }) => api.post(`/projects/${project.projectId}/enrolments`, { personId: who.personId, attributes }),
    (_, { who }) => `${fullName(who)} enrolled.`,
    () => { setPerson(null); setText('') },
  )
  return (
    <Card title="Enrol a person" intro="Only people with a signed consent can be enrolled.">
      <div className="mt">
        <SearchBox label="Find a person" value={text} onChange={setText} placeholder="Search by name…">
          {q && (
            <Results
              items={found.slice(0, 8)} label={fullName} action="Enrol" disabled={enrol.isPending}
              empty="No one found. Only people with a signed consent can be enrolled."
              onPick={(who) => (extras.length ? setPerson(who) : enrol.mutate({ who, attributes: {} }))}
            />
          )}
        </SearchBox>
      </div>
      {person && (
        <DetailsSheet
          person={person} extras={extras} saving={enrol.isPending} onClose={() => setPerson(null)}
          onSubmit={(attributes) => enrol.mutate({ who: person, attributes })}
        />
      )}
    </Card>
  )
}

const Requirement = ({ met }) => <Badge tone={met ? 'ok' : 'bad'}>{met ? 'Met' : 'Not met'}</Badge>

/** Everyone enrolled that we may see: our own people, and other organisations' people who agreed to be shared. */
export function EnrolledPeople({ project, enrolments, showOrg }) {
  const extras = extrasOf(project)
  const required = !!project.requiredServiceType
  return (
    <Card title="People">
      <Load from={enrolments} height={90} error="Failed to load people.">
        {(rows) => (rows.length === 0 ? <Empty title="Nobody has been enrolled yet" /> : (
          <>
            <ul className="show-mobile mt">
              {rows.map((p) => (
                <Row
                  key={p.beneficiaryId || p.personId} title={<strong>{fullName(p)}</strong>}
                  meta={[CONSENT_LABELS[p.consentStatus], showOrg && p.organizationName, ...extras.map((f) => p.attributes?.[f.key] && `${f.label}: ${p.attributes[f.key]}`)].filter(Boolean).join(' · ')}
                  actions={required && p.requirementMet != null && <Requirement met={p.requirementMet} />}
                >
                  <div className="meta">Enrolled {formatDate(p.createdDate)} by {p.registeredByName}</div>
                </Row>
              ))}
            </ul>
            <div className="table-wrap hide-mobile mt">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th><th>Gender</th>{extras.map((f) => <th key={f.key}>{f.label}</th>)}{showOrg && <th>Organisation</th>}
                    <th>Consent</th>{required && <th>Prerequisite</th>}<th>Enrolled by</th><th>Added</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.beneficiaryId || p.personId}>
                      <td><strong>{fullName(p)}</strong></td><td>{p.gender || '—'}</td>
                      {extras.map((f) => <td key={f.key}>{p.attributes?.[f.key] ?? '—'}</td>)}{showOrg && <td>{p.organizationName}</td>}
                      <td>{CONSENT_LABELS[p.consentStatus]}</td>{required && <td>{p.requirementMet == null ? '—' : <Requirement met={p.requirementMet} />}</td>}
                      <td>{p.registeredByName}</td><td>{formatDate(p.createdDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
      </Load>
    </Card>
  )
}
