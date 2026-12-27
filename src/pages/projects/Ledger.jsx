// What a project collects and gives out: optional counts, recording a donation or a handover, and the list of both.
import { Input, PastDate, Select, Submit } from '../../components/form.jsx'
import { Action, Card, Load, Loading, Row } from '../../components/ui.jsx'
import { api, useApi, useSave } from '../../lib/api.js'
import { formatDay, fullName, todayIso } from '../../lib/format.js'
import { clean, useForm } from '../../lib/forms.js'

const useStock = (project) => useApi(`/projects/${project.projectId}/stock`)
const AMOUNT = { type: 'number', min: 1, max: 1000000 }

function AddItem({ project }) {
  const form = useForm({ name: '', targetQuantity: '' })
  const add = useSave(() => api.post(`/projects/${project.projectId}/stock`, clean(form.values)), 'Item added.', form.reset)
  return (
    <form className="mt" onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
      <Input form={form} name="name" label="Track a new item (optional)" maxLength={100} placeholder="e.g. Reading glasses" required />
      <Input form={form} name="targetQuantity" label="Target (optional)" {...AMOUNT} placeholder="e.g. 200" />
      <Submit className="btn btn-sm" saving={add.isPending} label="Add item" busyLabel="Adding…" />
    </form>
  )
}

/** Counts are optional: a project that does not want them simply has no items. */
export function StockCard({ project }) {
  const stock = useStock(project)
  const collects = project.mode !== 'DISTRIBUTE'
  if (stock.data?.length === 0 && !project.canAdmin) return null
  return (
    <Card
      title="Counts"
      intro={`Optional. Track how many of a particular item ${collects ? 'have come in, been given out and are left' : 'have been given out'}. You can also record things without tracking counts.`}
    >
      <Load from={stock} height={80} error="Could not load counts.">
        {(items) => (
          <ul className="mt">
            {items.map((i) => {
              const reached = Math.min(100, Math.round(((collects ? i.received : i.given) / i.targetQuantity) * 100))
              return (
                <Row
                  key={i.stockItemId} title={<strong>{i.name}</strong>}
                  meta={[collects && `${i.received} received`, `${i.given} given`, collects && `${i.onHand} on hand`, i.targetQuantity && `target ${i.targetQuantity}`].filter(Boolean).join(' · ')}
                >
                  {i.targetQuantity && <progress value={reached} max="100" aria-label={`${reached}% of target`} style={{ width: '100%' }} />}
                </Row>
              )
            })}
            {items.length === 0 && <li className="muted">No items are being counted.</li>}
          </ul>
        )}
      </Load>
      {project.canAdmin && <AddItem project={project} />}
    </Card>
  )
}

/** Which counted item it is, or what it was in words. */
function What({ form, items, label, placeholder, count }) {
  return (
    <>
      {items.length > 0 && (
        <Select
          form={form} name="stockItemId" label="Item (optional)" empty="Not one of the counted items"
          options={items.map((i) => [i.stockItemId, count ? `${i.name} (${i.onHand} on hand)` : i.name])}
        />
      )}
      {!form.values.stockItemId && <Input form={form} name="description" label={label} maxLength={255} placeholder={placeholder} required />}
    </>
  )
}

/** A donation received by one of the organisations taking part. */
export function ReceiveCard({ project, orgId }) {
  const stock = useStock(project)
  const form = useForm({ stockItemId: '', description: '', quantity: '', donor: '', receivedOn: todayIso() })
  const add = useSave(
    () => api.post(`/projects/${project.projectId}/receipts`, { ...clean(form.values), organizationId: orgId }), 'Recorded.',
    () => form.set({ description: '', quantity: '', donor: '' }),
  )
  const counted = !!form.values.stockItemId
  return (
    <Card title="Record a donation">
      <form className="mt" onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
        <What form={form} items={stock.data ?? []} label="What was it?" placeholder="e.g. Kitchen items from an estate" />
        <Input form={form} name="quantity" label={counted ? 'How many?' : 'How many? (optional)'} {...AMOUNT} required={counted} />
        <Input form={form} name="donor" label="From (optional)" hint="Free text. Leave blank if you do not need to record who gave it." maxLength={150} />
        <PastDate form={form} name="receivedOn" label="Date" required />
        <Submit saving={add.isPending} label="Record donation" />
      </form>
    </Card>
  )
}

/** Something given out: to an enrolled person of ours, or on an open handout just a quantity and a headcount. */
export function HandoutCard({ project, orgId, enrolled }) {
  const stock = useStock(project)
  const form = useForm({ personId: '', stockItemId: '', description: '', quantity: '1', peopleCount: '', handedOn: todayIso() })
  const open = project.openHandout
  const people = enrolled.filter((p) => p.organizationId === orgId)
  const add = useSave(
    () => api.post(`/projects/${project.projectId}/handouts`, { ...clean(form.values), organizationId: orgId }), 'Recorded.',
    () => form.set({ personId: '', description: '', quantity: '1', peopleCount: '' }),
  )
  return (
    <Card
      title={open ? 'Record a handout' : 'Record a handover'}
      intro={open && 'No names are recorded for this project: just what was given out and how many people it reached.'}
    >
      <form className="mt" onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
        {!open && (
          <Select
            form={form} name="personId" label="Who received it?" empty="Choose a person" options={people.map((p) => [p.personId, fullName(p)])}
            hint={people.length === 0 && 'Enrol someone below first.'} required
          />
        )}
        <What form={form} items={stock.data ?? []} label="What was given?" placeholder="e.g. Food parcel" count={project.mode === 'BOTH'} />
        <Input form={form} name="quantity" label="Quantity" {...AMOUNT} required />
        {open && <Input form={form} name="peopleCount" label="People reached (optional)" {...AMOUNT} />}
        <PastDate form={form} name="handedOn" label="Date" required />
        <Submit saving={add.isPending} label="Record" />
      </form>
    </Card>
  )
}

/** What was collected and given out, newest first, with an undo for what our organisation recorded. */
export function ActivityCard({ project }) {
  const collects = project.mode !== 'DISTRIBUTE'
  const receipts = useApi(collects && `/projects/${project.projectId}/receipts`)
  const handouts = useApi(`/projects/${project.projectId}/handouts`)
  const undo = useSave((path) => api.delete(path), 'Removed.')
  const entries = [
    ...(receipts.data ?? []).map((r) => ({
      ...r, path: `/receipts/${r.receiptId}`, day: r.receivedOn, line: [`Received${r.donor ? ` from ${r.donor}` : ''}`, r.organizationName],
    })),
    ...(handouts.data?.entries ?? []).map((h) => ({
      ...h, path: `/handouts/${h.handoutId}`, day: h.handedOn,
      line: [`Given${h.personName ? ` to ${h.personName}` : ''}`, h.peopleCount && `${h.peopleCount} people`, h.organizationName],
    })),
  ].sort((a, b) => b.day.localeCompare(a.day))
  const loading = handouts.isPending || (collects && receipts.isPending)
  const hidden = handouts.data?.hiddenCount
  return (
    <Card title="Activity">
      {loading && <Loading height={80} />}
      {(handouts.isError || receipts.isError) && <p className="message error">Could not load the activity.</p>}
      <ul className="mt">
        {entries.map((e) => (
          <Row
            key={e.path} title={<strong>{e.stockItemName || e.description}{e.quantity ? ` × ${e.quantity}` : ''}</strong>}
            meta={[formatDay(e.day), ...e.line].filter(Boolean).join(' · ')}
            actions={e.canDelete && <Action danger onClick={() => undo.mutate(e.path)}>Undo</Action>}
          />
        ))}
        {!loading && entries.length === 0 && <li className="muted">Nothing recorded yet.</li>}
      </ul>
      {hidden > 0 && <p className="muted small">{hidden} more handed to other organisations&apos; people who have not agreed to share their details.</p>}
    </Card>
  )
}
