import { useState } from 'react'
import { useAuth, useDialogs } from '../../app/context.js'
import { Icon } from '../../components/Icon.jsx'
import PageHero from '../../components/PageHero.jsx'
import { SearchBox } from '../../components/form.jsx'
import { Action, Badge, Card, Empty, Load, Row, Sheet } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { REFERRAL_BADGES, plural } from '../../lib/labels.js'
import { useWide } from '../../lib/useWide.js'
import CarePlanSheet from '../care/CarePlanSheet.jsx'
import { FamilySheet, Members, ReferSheet, ReferredFamilySheet } from './FamilySheets.jsx'

const isOpen = (referral) => referral.status === 'PENDING' || referral.status === 'ACCEPTED'
const Status = ({ of }) => <Badge tone={REFERRAL_BADGES[of.status][0]}>{REFERRAL_BADGES[of.status][1]}</Badge>

/** Answering or ending a referral: [answer(referral, status), end(referral), busy] */
function useReferral() {
  const { confirm } = useDialogs()
  const save = useSave(
    ({ referral, status }) => api.patch(`/referrals/${referral.referralId}`, { status }),
    (_, { status }) => ({ ACCEPTED: 'Referral accepted.', DECLINED: 'Referral declined.', CLOSED: 'Referral ended.' })[status],
  )
  const answer = (referral, status) => save.mutate({ referral, status })
  const end = async (referral) => {
    const sure = { title: 'End this referral?', message: 'The other organisation loses access to the family straight away.', confirmLabel: 'End referral', danger: true }
    if (await confirm(sure)) answer(referral, 'CLOSED')
  }
  return [answer, end, save.isPending]
}

function FamilyCard({ family: f, open }) {
  const { confirm } = useDialogs()
  const [, endReferral] = useReferral()
  const setStatus = useSave((status) => api.patch(`/families/${f.familyId}`, { status }), (_, status) => (status === 'CLOSED' ? 'Family archived.' : 'Family restored.'))
  const closed = f.status === 'CLOSED'
  const archive = async () => {
    const message = 'Any open referrals will end and the other organisations lose access. You can restore it later.'
    if (await confirm({ title: `Archive the ${f.name} family?`, message, confirmLabel: 'Archive family', danger: true })) setStatus.mutate('CLOSED')
  }
  return (
    <section className="card">
      <div className="card-head"><h2>{f.name} {closed && <Badge>Archived</Badge>}</h2></div>
      <p>{f.needs ? <><strong>Needs:</strong> {f.needs}</> : <span className="muted">No needs recorded yet.</span>}</p>
      <h4 className="mt">Members</h4>
      <Members members={f.members} empty="No members yet." />
      {f.referrals.length > 0 && (
        <>
          <h4 className="mt">Referrals</h4>
          <ul className="mt">
            {f.referrals.map((r) => (
              <Row
                key={r.referralId} title={<>Referred to <strong>{r.toOrganizationName}</strong> <Status of={r} /></>} meta={r.reason}
                actions={isOpen(r) && <Action danger onClick={() => endReferral(r)}>End referral</Action>}
              />
            ))}
          </ul>
        </>
      )}
      <div className="actions mt">
        <Action onClick={() => open('edit')}>Edit</Action>
        {!closed && <button type="button" className="btn btn-ghost btn-sm" onClick={() => open('care')}>Care plan</button>}
        {!closed && <button type="button" className="btn btn-ghost btn-sm" onClick={() => open('refer')}>Refer to another organisation</button>}
        {closed ? <Action quiet onClick={() => setStatus.mutate('ACTIVE')}>Restore family</Action> : <Action danger onClick={archive}>Archive family</Action>}
      </div>
    </section>
  )
}

/** Families other organisations asked us to help. */
function IncomingReferral({ referral: r, onView }) {
  const [answer, end, busy] = useReferral()
  return (
    <Row top title={<><strong>{r.familyName}</strong> <Status of={r} /></>} meta={`from ${r.fromOrganizationName}`}>
      {r.familyNeeds && <div className="meta">Needs: {r.familyNeeds}</div>}
      {r.reason && <div className="meta">{r.reason}</div>}
      <div className="actions" style={{ marginTop: 6 }}>
        {r.status === 'PENDING' && (
          <><Action disabled={busy} onClick={() => answer(r, 'ACCEPTED')}>Accept</Action><Action danger disabled={busy} onClick={() => answer(r, 'DECLINED')}>Decline</Action></>
        )}
        {r.status === 'ACCEPTED' && (
          <><button type="button" className="btn btn-ghost btn-sm" onClick={onView}>View family</button><Action danger onClick={() => end(r)}>End referral</Action></>
        )}
      </div>
    </Row>
  )
}

export default function Families() {
  const { activeOrgId, activeOrg } = useAuth()
  const wide = useWide()
  const families = useApi(`/organizations/${activeOrgId}/families`)
  const incoming = useApi(`/organizations/${activeOrgId}/referrals`)
  const people = useApi(`/organizations/${activeOrgId}/people`).data ?? []
  const [text, setText] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [sheet, setSheet] = useState(null) // { type: 'new' | 'edit' | 'refer' | 'care' | 'referred', family or familyId }
  const close = () => setSheet(null)

  const all = families.data ?? []
  const selected = all.find((f) => f.familyId === selectedId)
  const found = all.filter((f) => f.name.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 40)
  const detail = selected && <FamilyCard key={selected.familyId} family={selected} open={(type) => setSheet({ type, family: selected })} />
  return (
    <>
      <PageHero
        eyebrow={activeOrg.name}
        title="Families"
        stats={{
          Families: families.data?.filter((f) => f.status !== 'CLOSED').length,
          'Referred out': families.data?.flatMap((f) => f.referrals).filter(isOpen).length,
          'Waiting for us': incoming.data?.filter((r) => r.status === 'PENDING').length,
        }}
        action={{ label: 'New family', onClick: () => setSheet({ type: 'new' }) }}
      />
      <div className="page-body">
        <Card
          title="Families"
          intro="Group people who belong together as you learn more about them, record what the family needs, and refer the family to another organisation that can help, such as a local social welfare organisation."
        />
        <div className="split">
          <section className="card">
            <SearchBox label="Find a family" value={text} onChange={setText} placeholder="Search by family surname…" />
            <Load from={families} count={3} height={52} error="Failed to load families.">
              {() => (
                <>
                  {all.length === 0 && <Empty title="No families yet">Tap the yellow button to group people into a family.</Empty>}
                  {all.length > 0 && found.length === 0 && <Empty title="No families found" />}
                  <ul>
                    {found.map((f) => (
                      <li key={f.familyId}>
                        <button type="button" className={`row-button${f === selected && wide ? ' is-selected' : ''}`} onClick={() => setSelectedId(f.familyId)}>
                          <div className="avatar"><Icon name="family" /></div>
                          <div className="grow"><strong>{f.name}</strong><div className="meta">{plural(f.memberCount, 'member')}</div></div>
                          {f.status === 'CLOSED' && <Badge>Archived</Badge>}
                          <Icon name="forward" small />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Load>
          </section>
          {wide && (detail || <section className="card"><Empty title="Select a family">Its members, needs and referrals show here.</Empty></section>)}
        </div>
        <Card title="Referred to us" intro="Families other organisations have asked this organisation to help.">
          <div className="mt">
            <Load from={incoming} height={60}>
              {(list) => (list.length === 0
                ? <p className="muted">No families have been referred to this organisation.</p>
                : <ul>{list.map((r) => <IncomingReferral key={r.referralId} referral={r} onView={() => setSheet({ type: 'referred', familyId: r.familyId })} />)}</ul>)}
            </Load>
          </div>
        </Card>
      </div>
      {!wide && selected && <Sheet title={selected.name} onClose={() => setSelectedId(null)}>{detail}</Sheet>}
      {(sheet?.type === 'new' || sheet?.type === 'edit') && <FamilySheet orgId={activeOrgId} family={sheet.family} people={people} onClose={close} />}
      {sheet?.type === 'refer' && <ReferSheet orgId={activeOrgId} family={sheet.family} onClose={close} />}
      {sheet?.type === 'care' && <CarePlanSheet orgId={activeOrgId} subject={sheet.family} onClose={close} />}
      {sheet?.type === 'referred' && <ReferredFamilySheet familyId={sheet.familyId} onClose={close} />}
    </>
  )
}
