import { useAuth } from '../../app/context.js'
import { Check, DateInput, Input, Select, Submit } from '../../components/form.jsx'
import { Card, Sheet, SheetActions } from '../../components/ui.jsx'
import { api, useSave } from '../../lib/api.js'
import { PREREQUISITE_SERVICES, PROJECT_MODE_LABELS, PROJECT_TYPE_LABELS, serviceName } from '../../lib/labels.js'
import { clean, useForm } from '../../lib/forms.js'

const OPEN = 'Open handout: record quantities and headcounts only, no names'
const HIDE = 'Keep out of the area view (other organisations cannot see it or ask to join)'

const Dates = ({ form }) => (
  <div className="field-row">
    <DateInput form={form} name="startsOn" label="Starts (optional)" />
    <DateInput form={form} name="endsOn" label="Ends (optional)" hint="Shown on the area calendar." min={form.values.startsOn} />
  </div>
)

/** What is sent: only a project that gives things out can be an open handout, and an end date needs a start date. */
const settings = (f) => ({
  ...clean(f), openHandout: f.mode !== 'COLLECT' && f.openHandout, endsOn: (f.startsOn && f.endsOn) || null,
})

/** Adds a project to the active organisation (admins only). */
export function NewProjectSheet({ onClose }) {
  const { activeOrgId } = useAuth()
  const form = useForm({
    name: '', projectType: 'FEEDING_SCHEME', typeLabel: '', description: '', requiredServiceType: '', mode: 'DISTRIBUTE',
    openHandout: false, hiddenFromArea: false, startsOn: '', endsOn: '',
  })
  const create = useSave(() => api.post(`/organizations/${activeOrgId}/projects`, settings(form.values)), 'Project added.', onClose)
  const { projectType, mode, openHandout } = form.values
  return (
    <Sheet title="Add a project" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); create.mutate() }}>
        <Input form={form} name="name" label="Project name" maxLength={255} placeholder="e.g. Winter feeding scheme" required autoFocus />
        <Select form={form} name="projectType" label="Type" options={PROJECT_TYPE_LABELS} required />
        {projectType === 'OTHER' && <Input form={form} name="typeLabel" label="What kind of project is it?" maxLength={100} placeholder="e.g. Winter blanket drive" />}
        <Select form={form} name="mode" label="What does it do?" options={PROJECT_MODE_LABELS} />
        {mode !== 'COLLECT' && <Check form={form} name="openHandout">{OPEN}</Check>}
        <Dates form={form} />
        <Input form={form} name="description" label="Description (optional)" maxLength={1000} />
        {!openHandout && (
          <Select
            form={form} name="requiredServiceType" label="Must be receiving (optional)" empty="No prerequisite" options={PREREQUISITE_SERVICES}
            hint="A service people need to be receiving before they take part."
          />
        )}
        <Check form={form} name="hiddenFromArea">{HIDE}</Check>
        <SheetActions onCancel={onClose}><Submit saving={create.isPending} label="Add project" busyLabel="Adding…" /></SheetActions>
      </form>
    </Sheet>
  )
}

/** Project settings (admins of the owning organisation only). */
export function SettingsCard({ project }) {
  const form = useForm({
    status: project.status, mode: project.mode, openHandout: project.openHandout, hiddenFromArea: !!project.hiddenFromArea,
    startsOn: project.startsOn || '', endsOn: project.endsOn || '', requiredServiceType: project.requiredServiceType || '',
  })
  const save = useSave(() => {
    const changes = settings(form.values)
    return api.patch(`/projects/${project.projectId}`, {
      ...changes, clearStartsOn: !changes.startsOn, clearEndsOn: !changes.endsOn, clearRequiredService: !changes.requiredServiceType,
    })
  }, 'Settings saved.')
  // a project that already requires something else keeps showing it
  const current = project.requiredServiceType && { [project.requiredServiceType]: serviceName(project.requiredServiceType) }
  return (
    <Card title="Project settings">
      <form className="mt" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        <Select form={form} name="status" label="Status" options={{ ACTIVE: 'Active', ARCHIVED: 'Archived (no new people can be added)' }} />
        <Select form={form} name="mode" label="What does it do?" options={PROJECT_MODE_LABELS} />
        {form.values.mode !== 'COLLECT' && <Check form={form} name="openHandout">{OPEN}</Check>}
        <Select
          form={form} name="requiredServiceType" label="Must be receiving (optional)" empty="No prerequisite" options={{ ...PREREQUISITE_SERVICES, ...current }}
          hint="Shown as Met / Not met on each enrolled person. Met when the person (or their family) has this service on their care plan, from us or a partner, and is attending or has completed it."
        />
        <Dates form={form} />
        <Check form={form} name="hiddenFromArea">{HIDE}</Check>
        <Submit saving={save.isPending} label="Save" />
      </form>
    </Card>
  )
}
