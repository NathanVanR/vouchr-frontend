import { Icon } from '../../components/Icon.jsx'
import { Action, Badge, Row } from '../../components/ui.jsx'
import { FRESH, api, useApi, useSave } from '../../lib/api.js'
import { formatDay, fullName, initials } from '../../lib/format.js'
import { AGE_LABELS, CONSENT_LABELS, OPEN_CARE, RELATIONSHIP_LABELS, consentTone, missingNames } from '../../lib/labels.js'
import CareItem from '../care/CareItem.jsx'

/** Requests to partners to complete this profile that are still open, with a way to take them back. */
function AwaitingPartner({ requests }) {
  const cancel = useSave((id) => api.delete(`/profile-requests/${id}`), 'Request cancelled.')
  return requests.filter((r) => r.status === 'OPEN').map((r) => (
    <p key={r.requestId} className="message mt">
      {r.assigneeOrganizationName} has been asked to complete this profile.{' '}
      <Action danger onClick={() => cancel.mutate(r.requestId)}>Cancel request</Action>
    </p>
  ))
}

/** The services this person gets, their family's included. */
function Care({ person: p }) {
  const own = useApi(`/people/${p.personId}/care-plan`, FRESH)
  const family = useApi(p.familyId && `/families/${p.familyId}/care-plan`, FRESH)
  const items = [...(own.data ?? []), ...(family.data ?? [])].filter((i) => OPEN_CARE.includes(i.status))
  if (!own.data || !items.length) return null
  return <div className="mt"><h3>Care and check-ins</h3><ul className="mt">{items.map((i) => <CareItem key={i.itemId} item={i} canCheckIn />)}</ul></div>
}

/** What this person has been given through projects. */
const Received = ({ handouts }) => (
  <div className="mt">
    <h3>Received</h3>
    <ul className="mt">
      {handouts.map((h) => (
        <Row
          key={h.handoutId} title={<strong>{h.stockItemName || h.description}{h.quantity > 1 ? ` × ${h.quantity}` : ''}</strong>}
          meta={`${formatDay(h.handedOn)} · ${h.projectName} · ${h.organizationName}${h.givenByName ? ` (${h.givenByName})` : ''}`}
        />
      ))}
    </ul>
  </div>
)

const Tile = ({ icon, danger, onClick, children }) => (
  <button type="button" className={`action-tile${danger ? ' danger' : ''}`} onClick={onClick}><Icon name={icon} />{children}</button>
)

/** One person's record with everything staff can do with it. */
export default function PersonDetail({ person: p, people, open, onConsent, onWithdraw, onViewCopy }) {
  const history = useApi(`/people/${p.personId}/history`, FRESH).data
  const adult = people.find((x) => x.personId === p.primaryPersonId)
  const missing = missingNames(p)
  const valid = p.consentStatus === 'VALID'
  const isChild = p.ageGroup === 'CHILD'
  // a child is covered by an adult in their own family, so there must be one
  const canSign = !isChild || people.some((x) => p.familyId && x.familyId === p.familyId && x.ageGroup !== 'CHILD')
  return (
    <section className="card">
      <div className="person-hero">
        <div className="avatar avatar-lg">{initials(fullName(p))}</div>
        <h2 className="mt">{fullName(p)}</h2>
        <p className="muted">{[AGE_LABELS[p.ageGroup], p.school].filter(Boolean).join(' · ')}</p>
        <div className="badges mt" style={{ justifyContent: 'center' }}>
          <Badge tone={consentTone(p.consentStatus)}>{CONSENT_LABELS[p.consentStatus]}</Badge>
          {valid && <Badge>{p.sharesWithPartners ? 'Shared with partners' : 'Not shared with partners'}</Badge>}
        </div>
      </div>
      <div className="mt">
        {p.relationship && (
          <div className="kv"><span>Registered under</span><span>{RELATIONSHIP_LABELS[p.relationship]} of {adult ? fullName(adult) : '—'}</span></div>
        )}
        <div className="kv"><span>Not on file yet</span><span>{missing || 'Complete'}</span></div>
      </div>
      {history && <AwaitingPartner requests={history.profileRequests} />}
      <Care person={p} />
      {history?.received.length > 0 && <Received handouts={history.received} />}
      <div className="action-grid mt">
        <Tile icon="edit" onClick={() => open('edit')}>Edit details</Tile>
        <Tile icon="heart" onClick={() => open('care')}>Care plan</Tile>
        <Tile icon="history" onClick={() => open('history')}>History</Tile>
        {missing && <Tile icon="partners" onClick={() => open('ask')}>Ask a partner to complete</Tile>}
        {valid && <Tile icon="doc" onClick={onViewCopy}>View signed copy</Tile>}
        {canSign && !(isChild && valid) && <Tile icon="sign" onClick={onConsent}>{valid ? 'Add children' : 'Capture consent'}</Tile>}
        {valid && <Tile icon="x" danger onClick={onWithdraw}>Withdraw consent</Tile>}
      </div>
      {!canSign && !valid && <p className="muted small mt">Add them to a family with a parent or guardian (Families tab) to capture consent.</p>}
    </section>
  )
}
