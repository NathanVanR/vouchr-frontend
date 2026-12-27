// Everything that happened for one person, newest first: care plan check-ins and changes (closed items too), what they were
// given through projects, and profiles a partner completed.
import { Load, Row, Sheet } from '../../components/ui.jsx'
import { FRESH, useApi } from '../../lib/api.js'
import { formatDateTime, fullName } from '../../lib/format.js'
import { CARE_STATUS_LABELS, serviceName } from '../../lib/labels.js'

const statusName = (s) => CARE_STATUS_LABELS[s].toLowerCase()

/** What happened to a care plan item, e.g. "now attending (was waiting for a reply)". */
function careAction({ eventType, fromStatus, toStatus }) {
  if (eventType === 'CHECKED_IN') return 'checked in'
  if (eventType === 'CREATED') return toStatus === 'ATTENDING' ? 'added to the plan, attending' : 'added to the plan'
  if (toStatus === 'CLOSED') return 'removed'
  return `now ${statusName(toStatus)} (was ${statusName(fromStatus)})`
}

/** One list out of the three kinds of history: [key, moment, title, details]. */
const entries = ({ careEvents, received, profileRequests }) => [
  ...careEvents.map((e) => [
    e.eventId, e.occurredAt,
    `${serviceName(e.serviceType, e.serviceLabel)} (${e.internal ? 'us' : e.providerOrganizationName})${e.familyName ? `, ${e.familyName} family` : ''}: ${careAction(e)}`,
    [e.note, e.actedByName && `by ${e.actedByName}`, e.actedByOrganizationName],
  ]),
  ...received.map((h) => [
    h.handoutId, `${h.handedOn}T12:00:00`, `${h.stockItemName || h.description}${h.quantity > 1 ? ` × ${h.quantity}` : ''}: received`,
    [h.projectName, h.givenByName && `by ${h.givenByName}`, h.organizationName],
  ]),
  ...profileRequests.filter((r) => r.status === 'COMPLETED').map((r) => [
    r.requestId, r.completedAt, `Profile completed by ${r.assigneeOrganizationName}`, [r.completedByName && `by ${r.completedByName}`, r.note],
  ]),
].sort((a, b) => b[1].localeCompare(a[1]))

export default function HistorySheet({ person, onClose }) {
  const history = useApi(`/people/${person.personId}/history`, FRESH)
  return (
    <Sheet title={`History for ${fullName(person)}`} onClose={onClose}>
      <Load from={history} height={160} error="Could not load the history">
        {(data) => (
          <>
            <p className="muted">Check-ins and changes on their care plan (and their family&apos;s), and what they have received through projects.</p>
            <ul className="mt">
              {entries(data).map(([key, at, title, details]) => (
                <Row key={key} title={<strong>{title}</strong>} meta={[formatDateTime(at), ...details].filter(Boolean).join(' · ')} />
              ))}
              {entries(data).length === 0 && <li className="muted">Nothing has happened yet.</li>}
            </ul>
          </>
        )}
      </Load>
    </Sheet>
  )
}
