import { useState } from 'react'
import { useAuth, useDialogs, useToast } from '../../app/context.js'
import { Icon } from '../../components/Icon.jsx'
import PageHero from '../../components/PageHero.jsx'
import { SearchBox } from '../../components/form.jsx'
import { Badge, Empty, Load, Sheet } from '../../components/ui.jsx'
import { api, openConsentPdf, useApi, useSave } from '../../lib/api.js'
import { fullName, initials } from '../../lib/format.js'
import { AGE_LABELS, CONSENT_LABELS, consentTone } from '../../lib/labels.js'
import { useWide } from '../../lib/useWide.js'
import CarePlanSheet from '../care/CarePlanSheet.jsx'
import HistorySheet from '../care/HistorySheet.jsx'
import ConsentFlow from './ConsentFlow.jsx'
import PersonDetail from './PersonDetail.jsx'
import PersonSheet from './PersonSheet.jsx'
import { AskPartnerSheet } from './ProfileRequests.jsx'

const PAGE_SIZE = 40

export default function People() {
  const { activeOrgId, activeOrg } = useAuth()
  const toast = useToast()
  const { prompt } = useDialogs()
  const people = useApi(`/organizations/${activeOrgId}/people`)
  const wide = useWide()
  const [text, setText] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [sheet, setSheet] = useState(null) // { type: 'add' | 'edit' | 'care' | 'history' | 'ask' | 'consent', person }
  const close = () => setSheet(null)

  const all = people.data ?? []
  const selected = all.find((p) => p.personId === selectedId)
  const signed = all.filter((p) => p.consentStatus === 'VALID').length
  const q = text.trim().toLowerCase()
  const found = all.filter((p) => `${fullName(p)} ${p.school || ''}`.toLowerCase().includes(q)).sort((a, b) => fullName(a).localeCompare(fullName(b)))
  const withdraw = useSave(({ consentId, reason }) => api.post(`/consents/${consentId}/withdraw`, { reason }), 'Consent withdrawn.')

  async function onWithdraw({ consentId }) {
    // one consent can cover a guardian and their children, and withdrawing it withdraws it for all of them
    const covered = all.filter((p) => p.consentId === consentId).map(fullName).join(', ')
    const reason = await prompt({
      title: 'Withdraw this consent?', label: 'Reason (optional)', confirmLabel: 'Withdraw consent',
      message: `It covers: ${covered}.\n\nNone of them can be enrolled in a project any more, and they will be hidden from partner organisations.`,
    })
    if (reason !== null) withdraw.mutate({ consentId, reason })
  }
  const onViewCopy = async ({ consentId }) => {
    const problem = await openConsentPdf(consentId)
    if (problem) toast(problem, 'error')
  }
  function onSaved(person, captureConsent) {
    close()
    if (!captureConsent) return
    // a new child is in no family yet, and only an adult in the family can sign for them
    if (person.ageGroup === 'CHILD') toast(`Put ${person.name} in a family with a parent or guardian on the Families tab, then capture consent.`)
    else setSheet({ type: 'consent', person })
  }

  const detail = selected && (
    <PersonDetail
      key={selected.personId} person={selected} people={all} open={(type) => setSheet({ type, person: selected })}
      onConsent={() => setSheet({ type: 'consent', person: selected })} onWithdraw={() => onWithdraw(selected)} onViewCopy={() => onViewCopy(selected)}
    />
  )
  return (
    <>
      <PageHero
        eyebrow={activeOrg.name}
        title="People"
        stats={{ People: people.data?.length, 'Consent signed': people.data && signed, 'Need consent': people.data && all.length - signed }}
        action={{ label: 'Add a person', onClick: () => setSheet({ type: 'add' }) }}
      />
      <div className="page-body">
        <div className="split">
          <section className="card">
            <SearchBox label="Find a person" value={text} onChange={setText} placeholder="Search by name or school…" />
            <Load from={people} count={4} height={52} error="Failed to load people.">
              {() => (
                <>
                  {all.length === 0 && (
                    <Empty title="Nobody has been added yet">Tap the yellow button to add the first person. Only a name and surname are needed.</Empty>
                  )}
                  {all.length > 0 && found.length === 0 && <Empty title="No one found" />}
                  <ul>
                    {found.slice(0, PAGE_SIZE).map((p) => (
                      <li key={p.personId}>
                        <button type="button" className={`row-button${p === selected && wide ? ' is-selected' : ''}`} onClick={() => setSelectedId(p.personId)}>
                          <div className="avatar">{initials(fullName(p))}</div>
                          <div className="grow">
                            <strong>{fullName(p)}</strong>
                            <div className="meta">{[AGE_LABELS[p.ageGroup], p.school].filter(Boolean).join(' · ')}</div>
                          </div>
                          <Badge tone={consentTone(p.consentStatus)}>{p.consentStatus === 'VALID' ? 'Signed' : CONSENT_LABELS[p.consentStatus]}</Badge>
                          <Icon name="forward" small />
                        </button>
                      </li>
                    ))}
                  </ul>
                  {found.length > PAGE_SIZE && <p className="muted small mt">Showing {PAGE_SIZE} of {found.length}. Search to narrow the list.</p>}
                </>
              )}
            </Load>
          </section>
          {wide && (detail || <section className="card"><Empty title="Select a person">Their details, consent and care plan show here.</Empty></section>)}
        </div>
      </div>
      {!wide && selected && <Sheet title={fullName(selected)} onClose={() => setSelectedId(null)}>{detail}</Sheet>}
      {(sheet?.type === 'add' || sheet?.type === 'edit') && (
        <PersonSheet orgId={activeOrgId} personId={sheet.person?.personId} people={all} onDone={onSaved} onClose={close} />
      )}
      {sheet?.type === 'consent' && <ConsentFlow orgId={activeOrgId} people={all} person={sheet.person} onClose={close} />}
      {sheet?.type === 'ask' && <AskPartnerSheet orgId={activeOrgId} person={sheet.person} onClose={close} />}
      {sheet?.type === 'history' && <HistorySheet person={sheet.person} onClose={close} />}
      {sheet?.type === 'care' && <CarePlanSheet orgId={activeOrgId} subject={sheet.person} onClose={close} />}
    </>
  )
}
