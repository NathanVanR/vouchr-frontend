// Partnerships between organisations, and what partners have asked us to provide. Admins agree partnerships here after agreeing
// them in real life. A partner only ever sees a person's name and the requested service, never anything about their other help.
import { useState } from 'react'
import { useAuth, useDialogs } from '../../app/context.js'
import OrgSearch from '../../components/OrgSearch.jsx'
import PageHero from '../../components/PageHero.jsx'
import { SearchBox } from '../../components/form.jsx'
import { Action, Badge, Card, Empty, Load, Row } from '../../components/ui.jsx'
import { api, query, useApi, useSave } from '../../lib/api.js'
import { checkInLabel } from '../../lib/format.js'
import { CARE_STATUS_LABELS, OPEN_CARE, PARTNERSHIP_BADGES, missingNames, otherSide, serviceName } from '../../lib/labels.js'
import { useDebounced } from '../../lib/useDebounced.js'
import { CompleteProfileSheet } from '../people/ProfileRequests.jsx'

/** What we may do next with something asked of us, by its status: [new status, button]. */
const NEXT = {
  PENDING: [['ATTENDING', 'Accept'], ['DECLINED', 'Decline']],
  ATTENDING: [['LAPSED', 'Lapsed']],
  LAPSED: [['ATTENDING', 'Attending again']],
}

const Box = ({ title, children }) => (
  <article className="card" style={{ boxShadow: 'none', border: '1.5px solid var(--line)' }}><h3>{title}</h3>{children}</article>
)

/** Something a partner asked us to provide for a person or a family. */
function AskedItem({ item }) {
  const { confirm } = useDialogs()
  const setStatus = useSave((status) => api.patch(`/care-items/${item.itemId}`, { status }), 'Updated.')
  const checkIn = useSave(() => api.post(`/care-items/${item.itemId}/check-ins`), 'Checked in.')
  const busy = setStatus.isPending || checkIn.isPending
  const remove = async () => {
    const sure = { title: 'Remove this item?', message: 'It stops counting towards any prerequisite.', confirmLabel: 'Remove', danger: true }
    if (await confirm(sure)) setStatus.mutate('CLOSED')
  }
  return (
    <Box title={item.familyId ? `${item.familyName} family` : item.personName || 'A person (no longer shared)'}>
      {item.memberNames?.length > 0 && <p className="muted small">{item.memberNames.join(', ')}</p>}
      <p className="muted small">from {item.requestingOrganizationName}</p>
      <p className="mt">
        <strong>{serviceName(item.serviceType, item.serviceLabel)}</strong>{item.schedule ? ` · ${item.schedule}` : ''} — {CARE_STATUS_LABELS[item.status]}
      </p>
      <p className="muted small">{checkInLabel(item, 'Last check-in:', 'Not checked in yet')}</p>
      {item.canUpdateStatus && (
        <div className="actions mt">
          {item.status === 'ATTENDING' && <Action disabled={busy} onClick={() => checkIn.mutate()}>Check in</Action>}
          {(NEXT[item.status] || []).map(([status, label]) => (
            <Action key={status} quiet danger={status !== 'ATTENDING'} disabled={busy} onClick={() => setStatus.mutate(status)}>{label}</Action>
          ))}
          {/* nothing can be set to completed any more, but an item that already is can be removed */}
          {[...OPEN_CARE, 'COMPLETED'].includes(item.status) && <Action danger disabled={busy} onClick={remove}>Remove</Action>}
        </div>
      )}
    </Box>
  )
}

const Asked = ({ items }) => <div className="stack">{items.map((i) => <AskedItem key={i.itemId} item={i} />)}</div>

/** Partly filled profiles a partner has asked us to complete. */
function ProfilesToComplete({ orgId }) {
  const requests = useApi(`/organizations/${orgId}/profile-requests`)
  const [open, setOpen] = useState(null)
  if (requests.data?.length === 0) return null
  return (
    <Card
      title="Profiles to complete"
      intro="Partners have asked us to fill in details they are missing, for example on a home visit. You only see the name and what is missing, and the person disappears from this list once you save."
    >
      <div className="stack mt">
        <Load from={requests} height={80} error="Could not load requests.">
          {(list) => list.map((r) => (
            <Box key={r.requestId} title={r.personName}>
              <p className="muted small">from {r.requestingOrganizationName}{r.note ? ` · ${r.note}` : ''}</p>
              <p className="mt">Missing: {missingNames(r) || 'nothing'}</p>
              <div className="actions mt"><Action onClick={() => setOpen(r)}>Complete details</Action></div>
            </Box>
          ))}
        </Load>
      </div>
      {open && <CompleteProfileSheet request={open} onClose={() => setOpen(null)} />}
    </Card>
  )
}

/** Nothing is loaded until somebody searches: a busy provider can have thousands of people asked of it. */
function AskedOfUs({ orgId }) {
  const [text, setText] = useState('')
  const q = useDebounced(text.trim())
  const searching = q.length > 1
  const items = useApi(searching && `/organizations/${orgId}/care-items${query({ q })}`)
  return (
    <Card
      title="Asked of us"
      intro="Search for someone who has come to us by name or surname. Check them in when they attend and keep their status up to date: the status and last check-in are all the other organisation sees, and they can decide whether that organisation is allowed to give aid."
    >
      <div className="mt"><SearchBox label="Search by name or surname" value={text} onChange={setText} placeholder="Start typing a name…" /></div>
      {!searching && <p className="muted">Type at least 2 letters to find someone.</p>}
      {searching && (
        <Load from={items} height={110} error="Search failed.">
          {(list) => (list.length
            ? <Asked items={list} />
            : <p className="muted">Nobody found. They may not have been asked of us yet, or may not have agreed to share their details.</p>)}
        </Load>
      )}
    </Card>
  )
}

function Partnership({ partnership: p, orgId, isAdmin }) {
  const { confirm } = useDialogs()
  const answer = useSave(
    (status) => api.patch(`/partnerships/${p.partnershipId}`, { status }),
    (_, status) => ({ ACTIVE: 'Partnership active.', DECLINED: 'Request declined.', ENDED: 'Partnership ended.' })[status],
  )
  const [tone, label] = PARTNERSHIP_BADGES[p.status]
  const pending = p.status === 'PENDING'
  const weAsked = p.requesterOrganizationId === orgId
  const end = async () => {
    const message = 'Open items handed over through it close and the other organisation loses access straight away.'
    const words = pending ? { title: 'Withdraw this request?', confirmLabel: 'Withdraw' } : { title: 'End this partnership?', confirmLabel: 'End partnership' }
    if (await confirm({ ...words, message, danger: true })) answer.mutate('ENDED')
  }
  return (
    <Row
      top title={<strong>{otherSide(p, orgId).name}</strong>}
      actions={isAdmin && (
        <div className="actions">
          {pending && !weAsked && <><Action onClick={() => answer.mutate('ACTIVE')}>Accept</Action><Action danger onClick={() => answer.mutate('DECLINED')}>Decline</Action></>}
          {pending && weAsked && <Action danger onClick={end}>Withdraw</Action>}
          {!pending && <Action danger onClick={end}>End partnership</Action>}
        </div>
      )}
    >
      <div style={{ marginTop: 6 }}>
        <Badge tone={tone}>{label}</Badge> {pending && <span className="muted small">{weAsked ? 'Waiting for their admin' : 'Asked by their admin'}</span>}
      </div>
    </Row>
  )
}

export default function Partners() {
  const { activeOrgId, activeOrg, isAdmin } = useAuth()
  const partnerships = useApi(`/organizations/${activeOrgId}/partnerships`)
  const waiting = useApi(`/organizations/${activeOrgId}/care-items`)
  const propose = useSave(
    (org) => api.post(`/organizations/${activeOrgId}/partnerships`, { partnerOrganizationId: org.organizationId }),
    'Request sent. Their admin needs to accept it.',
  )
  const count = (status) => partnerships.data?.filter((p) => p.status === status).length
  return (
    <>
      <PageHero
        eyebrow={activeOrg.name} title="Partners"
        stats={{ 'Active partners': count('ACTIVE'), Pending: count('PENDING'), 'Awaiting our reply': waiting.data?.length }}
      />
      <div className="page-body">
        <Card title="Waiting for our reply" intro="Partners have asked us to provide these. Accept to start, or decline if we cannot help.">
          <div className="mt">
            <Load from={waiting} height={110} error="Could not load requests.">
              {(items) => (items.length ? <Asked items={items} /> : <p className="muted">Nothing is waiting for us.</p>)}
            </Load>
          </div>
        </Card>
        <ProfilesToComplete orgId={activeOrgId} />
        <Card
          title="Partner organisations"
          intro="Organisations that have agreed to work with us, for example a church that offers counselling alongside our food parcels. Only organisation admins set these up, after both organisations have agreed in real life. Staff can ask a partner to provide something on a family's care plan, but only for partners listed here."
        >
          <div className="mt">
            <Load from={partnerships} count={2} height={70} error="Failed to load partners.">
              {(all) => {
                const open = all.filter((p) => PARTNERSHIP_BADGES[p.status])
                if (!open.length) return <Empty title="No partners yet">An admin can propose one below once both organisations have agreed to work together.</Empty>
                return <ul>{open.map((p) => <Partnership key={p.partnershipId} partnership={p} orgId={activeOrgId} isAdmin={isAdmin} />)}</ul>
              }}
            </Load>
          </div>
        </Card>
        {isAdmin && (
          <Card title="Propose a partnership" intro="Search for the other organisation. Their admin has to accept before anything is shared.">
            <div className="mt"><OrgSearch orgId={activeOrgId} action="Propose partnership" onChoose={propose.mutate} disabled={propose.isPending} /></div>
          </Card>
        )}
        <AskedOfUs orgId={activeOrgId} />
      </div>
    </>
  )
}
