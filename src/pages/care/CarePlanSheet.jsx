// The care plan of a family or a person: the services they get from us or from partner organisations. A partner is only told
// the names of people whose consent allows sharing, and what is asked for; it accepts or declines and keeps the status current.
import { Input, Select, Submit } from '../../components/form.jsx'
import { Load, Sheet } from '../../components/ui.jsx'
import { FRESH, api, useApi, useSave } from '../../lib/api.js'
import { OPEN_CARE, SERVICE_LABELS, activePartners } from '../../lib/labels.js'
import CareItem from './CareItem.jsx'
import { clean, useForm } from '../../lib/forms.js'

function AddService({ orgId, path, partners, familyItems }) {
  const form = useForm({ serviceType: 'FOOD', providerOrganizationId: orgId, serviceLabel: '', schedule: '' })
  const { serviceType, providerOrganizationId } = form.values
  const partner = partners.find((p) => p.id === providerOrganizationId)
  const add = useSave(
    () => api.post(path, clean(form.values)),
    partner ? `Requested from ${partner.name}.` : 'Added to the plan.',
    () => form.set({ serviceLabel: '', schedule: '' }),
  )
  // so that staff do not add for one member what the whole family already gets
  const onFamilyPlan = familyItems.some((i) => OPEN_CARE.includes(i.status) && i.serviceType === serviceType && i.providerOrganizationId === providerOrganizationId)
  return (
    <form onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
      <Select form={form} name="serviceType" label="What is needed?" options={SERVICE_LABELS} />
      {serviceType === 'OTHER' && <Input form={form} name="serviceLabel" label="What is the service?" maxLength={100} placeholder="e.g. Funeral costs" />}
      <Select
        form={form} name="providerOrganizationId" label="Who provides it?" options={[[orgId, 'Us'], ...partners.map((p) => [p.id, p.name])]}
        hint={partner ? 'They will see the request and can accept or decline it.' : 'No approval needed: it starts straight away.'}
      />
      {onFamilyPlan && <p className="muted small">Already on the family plan from this provider.</p>}
      <Input form={form} name="schedule" label="When (optional)" maxLength={500} placeholder="e.g. Tuesdays 18:00" />
      <Submit saving={add.isPending} label={partner ? 'Request from partner' : 'Add to plan'} busyLabel="Adding…" />
    </form>
  )
}

const Items = ({ items, empty, ...rest }) => (
  <ul className="mt">
    {items.map((i) => <CareItem key={i.itemId} item={i} {...rest} />)}
    {items.length === 0 && <li className="muted">{empty}</li>}
  </ul>
)

/** subject: a family or a person. Somebody in a family also sees the family's plan, which is changed on the Families tab. */
export default function CarePlanSheet({ orgId, subject, onClose }) {
  const isFamily = !subject.personId
  const name = isFamily ? subject.name : `${subject.name} ${subject.surname}`
  const path = isFamily ? `/families/${subject.familyId}/care-plan` : `/people/${subject.personId}/care-plan`
  const familyId = isFamily ? null : subject.familyId
  const own = useApi(path, FRESH)
  const partnerships = useApi(`/organizations/${orgId}/partnerships`)
  const familyPlan = useApi(familyId && `/families/${familyId}/care-plan`, FRESH)
  const family = useApi(familyId && `/families/${familyId}`)
  const queries = [own, partnerships, ...(familyId ? [familyPlan, family] : [])]
  const waitingFor = queries.find((q) => q.isError) || queries.find((q) => q.isPending) || own
  return (
    <Sheet title={`Care plan for ${name}`} onClose={onClose}>
      <Load from={waitingFor} height={160} error="Could not load the care plan">
        {() => (
          <div className="stack-lg">
            <p className="muted">
              {isFamily
                ? 'Services this family gets from us or from partner organisations.'
                : 'Services this person gets from us or from partner organisations. A partner can only be given someone whose consent allows sharing with partners.'}{' '}
              Some projects only accept people who are attending a service.
            </p>
            {familyId && (
              <section>
                <h3>Family care plan — {family.data.name}</h3>
                <p className="muted small">Applies to everyone in the family. Change it on the Families tab.</p>
                <Items items={familyPlan.data} empty="Nothing on the family plan yet." />
              </section>
            )}
            <section>
              <h3>{isFamily ? 'Care plan' : `${name}'s own care plan`}</h3>
              <Items items={own.data} empty="Nothing on the plan yet." canCheckIn canRemove />
            </section>
            <section>
              <h3>Add a service</h3>
              <div className="mt">
                <AddService orgId={orgId} path={path} partners={activePartners(partnerships.data, orgId)} familyItems={familyPlan.data || []} />
              </div>
            </section>
          </div>
        )}
      </Load>
    </Sheet>
  )
}
