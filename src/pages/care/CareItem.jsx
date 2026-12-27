import { Action, Row } from '../../components/ui.jsx'
import { api, useSave } from '../../lib/api.js'
import { checkInLabel } from '../../lib/format.js'
import { CARE_STATUS_LABELS, OPEN_CARE, serviceName } from '../../lib/labels.js'

/** One service on a care plan. We can check somebody in when we provide it and they are attending. */
export default function CareItem({ item, canCheckIn, canRemove }) {
  const checkIn = useSave(() => api.post(`/care-items/${item.itemId}/check-ins`), 'Checked in.')
  const remove = useSave(() => api.patch(`/care-items/${item.itemId}`, { status: 'CLOSED' }), 'Removed.')
  return (
    <Row
      title={<><strong>{serviceName(item.serviceType, item.serviceLabel)}</strong> — {item.internal ? 'us' : item.providerOrganizationName}</>}
      meta={[CARE_STATUS_LABELS[item.status], item.schedule, checkInLabel(item, 'last check-in', 'not checked in yet')].filter(Boolean).join(' · ')}
      actions={(
        <>
          {canCheckIn && item.canUpdateStatus && item.status === 'ATTENDING' && (
            <Action disabled={checkIn.isPending} onClick={() => checkIn.mutate()}>Check in</Action>
          )}
          {canRemove && (OPEN_CARE.includes(item.status) || item.status === 'COMPLETED') && <Action danger onClick={() => remove.mutate()}>Remove</Action>}
        </>
      )}
    />
  )
}
