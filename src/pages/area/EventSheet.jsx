// Schedule (or edit) an event so other organisations in the area can see it. A fundraiser on dates another organisation already
// has one gets a warning before saving: the point is to talk to each other, so it never blocks.
import { useState } from 'react'
import { useDialogs } from '../../app/context.js'
import { Check, DateInput, Input, Select, Submit } from '../../components/form.jsx'
import { Problem, Sheet } from '../../components/ui.jsx'
import { api, query, useApi, useSave } from '../../lib/api.js'
import { eventDates, today } from '../../lib/format.js'
import { EVENT_TYPE_LABELS } from '../../lib/labels.js'
import { clean, useForm } from '../../lib/forms.js'

/** projectId: set when opened from a project's page; the event then belongs to that project. */
export default function EventSheet({ orgId, event, day, projectId, onClose }) {
  const { confirm } = useDialogs()
  const [error, setError] = useState('')
  const form = useForm({
    title: event?.title || '', eventType: event?.eventType || 'FUNDRAISER', typeLabel: event?.typeLabel || '',
    startsOn: event?.startsOn || day || today(), endsOn: event && event.endsOn !== event.startsOn ? event.endsOn : '',
    timeNote: event?.timeNote || '', location: event?.location || '', description: event?.description || '',
    projectId: event?.projectId || projectId || '', hiddenFromArea: !!event?.hiddenFromArea,
  })
  const f = form.values
  const clashes = useApi(
    f.startsOn && f.eventType === 'FUNDRAISER' && `/organizations/${orgId}/area/clashes${query({ startsOn: f.startsOn, endsOn: f.endsOn, type: f.eventType })}`,
  )
  const projects = useApi(!projectId && `/organizations/${orgId}/projects`)
  const ownProjects = (projects.data ?? []).filter((p) => p.organizationId === orgId && p.status === 'ACTIVE')
  const save = useSave(
    () => (event ? api.put(`/events/${event.eventId}`, clean(f)) : api.post(`/organizations/${orgId}/events`, clean(f))),
    event ? 'Event updated.' : 'Event added.', onClose,
  )
  const remove = useSave(() => api.delete(`/events/${event.eventId}`), 'Event removed.', onClose)

  function submit(e) {
    e.preventDefault()
    let problem = ''
    if (!f.title.trim()) problem = 'Give the event a title.'
    else if (f.eventType === 'OTHER' && !f.typeLabel.trim()) problem = 'Say what kind of event this is.'
    else if (f.endsOn && f.endsOn < f.startsOn) problem = 'The event cannot end before it starts.'
    setError(problem)
    if (!problem) save.mutate()
  }
  const onRemove = async () => {
    if (await confirm({ title: 'Remove this event?', message: 'It disappears from the calendar.', confirmLabel: 'Remove', danger: true })) remove.mutate()
  }
  return (
    <Sheet title={event ? 'Edit event' : 'Add an event'} onClose={onClose}>
      <form onSubmit={submit}>
        <Input form={form} name="title" label="Title" maxLength={120} placeholder="e.g. Bake sale at the market" autoFocus />
        <Select form={form} name="eventType" label="Type" options={EVENT_TYPE_LABELS} />
        {f.eventType === 'OTHER' && <Input form={form} name="typeLabel" label="What kind of event?" maxLength={100} />}
        <div className="field-row">
          <DateInput form={form} name="startsOn" label="Starts" required />
          <DateInput form={form} name="endsOn" label="Ends (optional)" min={f.startsOn} />
        </div>
        {clashes.data?.length > 0 && (
          <div className="message" role="status">
            <strong>Heads up:</strong> another organisation already has a fundraiser on these dates.
            <ul>{clashes.data.map((c) => <li key={c.eventId}>{c.organizationName}: {c.title} ({eventDates(c)})</li>)}</ul>
            You can still go ahead, but it may be worth talking to them first.
          </div>
        )}
        <Input form={form} name="timeNote" label="Time (optional)" maxLength={100} placeholder="e.g. 09:00 to 13:00" />
        <Input form={form} name="location" label="Where (optional)" maxLength={255} />
        <Input form={form} name="description" label="Details (optional)" maxLength={1000} />
        {ownProjects.length > 0 && (
          <Select form={form} name="projectId" label="Part of a project (optional)" empty="Not part of a project" options={ownProjects.map((p) => [p.projectId, p.name])} />
        )}
        <Check form={form} name="hiddenFromArea">Keep this out of the area view (other organisations will not see it)</Check>
        <Problem>{error}</Problem>
        <div className="sheet-actions">
          {event && <button type="button" className="btn btn-ghost" disabled={remove.isPending} onClick={onRemove}>Remove</button>}
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <Submit saving={save.isPending} label={event ? 'Save' : 'Add event'} />
        </div>
      </form>
    </Sheet>
  )
}
