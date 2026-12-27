// A month of what organisations in the area have scheduled. Tapping a day lists its events; otherwise the whole month is listed.
import { useState } from 'react'
import { Icon } from '../../components/Icon.jsx'
import { Action, Badge, Load, Row } from '../../components/ui.jsx'
import { query, useApi } from '../../lib/api.js'
import { coversDay, eventDates, longDay, monthDays, today } from '../../lib/format.js'
import { EVENT_TYPE_LABELS } from '../../lib/labels.js'

export const EventRow = ({ event: e, showOrg, onEdit }) => (
  <Row
    top
    title={<strong>{e.title}</strong>}
    meta={[`${e.projectRun ? 'Runs ' : ''}${eventDates(e)}`, e.timeNote, showOrg && e.organizationName, e.location].filter(Boolean).join(' · ')}
    actions={onEdit && <Action quiet onClick={() => onEdit(e)}>Edit</Action>}
  >
    {showOrg && e.description && <div className="muted small">{e.description}</div>}
    <div className="badges" style={{ marginTop: 6 }}>
      <Badge>{e.projectRun ? 'Project' : (e.eventType === 'OTHER' && e.typeLabel) || EVENT_TYPE_LABELS[e.eventType]}</Badge>
      {showOrg && e.projectName && !e.projectRun && <Badge tone="info">{e.projectName}</Badge>}
      {e.clash && <Badge tone="bad">Overlaps another fundraiser</Badge>}
      {e.hiddenFromArea && <Badge tone="warn">Hidden from the area</Badge>}
    </div>
  </Row>
)

const dot = (e) => `cal-dot${e.clash ? ' clash' : e.canEdit ? ' mine' : ''}`

export default function AreaCalendar({ orgId, place, onAdd, onOpen }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(null)
  const days = monthDays(month.getFullYear(), month.getMonth())
  const events = useApi(`/organizations/${orgId}/area/events${query({ from: days[0].iso, to: days.at(-1).iso, ...place })}`)
  const list = events.data ?? []
  const shown = list.filter((e) => (selected ? coversDay(e, selected) : days.some((d) => d.inMonth && coversDay(e, d.iso))))
  const title = month.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })
  const move = (delta) => { setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1)); setSelected(null) }
  return (
    <section className="card">
      <div className="cal-head">
        <button type="button" className="btn btn-ghost btn-sm" aria-label="Previous month" onClick={() => move(-1)}><Icon name="back" small /></button>
        <h3>{title}</h3>
        <button type="button" className="btn btn-ghost btn-sm" aria-label="Next month" onClick={() => move(1)}><Icon name="forward" small /></button>
      </div>
      <div className="cal-grid" role="grid" aria-label={title}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {days.map((d) => {
          const onDay = list.filter((e) => coversDay(e, d.iso))
          return (
            <button
              key={d.iso} type="button" aria-pressed={selected === d.iso}
              className={`cal-day${d.inMonth ? '' : ' out'}${d.iso === today() ? ' today' : ''}${selected === d.iso ? ' on' : ''}`}
              aria-label={`${longDay(d.iso, { day: 'numeric', month: 'long' })}, ${onDay.length} events`}
              onClick={() => setSelected(selected === d.iso ? null : d.iso)}
            >
              <span>{d.day}</span>
              <span className="cal-dots">{onDay.slice(0, 3).map((e) => <span key={e.eventId} className={dot(e)} />)}</span>
            </button>
          )
        })}
      </div>
      <p className="muted small mt">Green dots are other organisations, orange are ours, red are fundraisers that overlap. Projects with dates show for the days they run.</p>
      <div className="row-between mt">
        <h3>{selected ? longDay(selected, { weekday: 'long', day: 'numeric', month: 'long' }) : 'This month'}</h3>
        <Action onClick={() => onAdd(selected)}>Add an event</Action>
      </div>
      <Load from={events} height={80} error="Could not load the calendar.">
        {() => (
          <ul className="mt">
            {shown.map((e) => <EventRow key={e.eventId} event={e} showOrg onEdit={e.canEdit && onOpen} />)}
            {shown.length === 0 && <li className="muted">{selected ? 'Nothing scheduled on this day.' : 'Nothing scheduled this month.'}</li>}
          </ul>
        )}
      </Load>
    </section>
  )
}
