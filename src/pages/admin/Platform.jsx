import { useAuth } from '../../app/context.js'
import PageHero from '../../components/PageHero.jsx'
import { Input, Submit } from '../../components/form.jsx'
import { Badge, Card, Load } from '../../components/ui.jsx'
import { FRESH, api, useApi, useSave } from '../../lib/api.js'
import { formatDateTime } from '../../lib/format.js'
import { clean, useForm } from '../../lib/forms.js'

const FIELDS = [
  ['legalName', 'Legal name', 255, true],
  ['registrationNumber', 'Registration number (if applicable)', 100, false],
  ['physicalAddress', 'Physical address', 500, true],
  ['contactDetails', 'Contact details', 500, true],
  ['informationOfficer', 'Information Officer / privacy contact', 500, true],
]

function OperatorForm({ current }) {
  const form = useForm({ ...Object.fromEntries(FIELDS.map(([name]) => [name, current?.[name] || ''])), changeReason: '' })
  const save = useSave(() => api.put('/operator-details', clean(form.values)), 'Saved. A new version was added to the history.')
  return (
    <form className="mt" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
      {FIELDS.map(([name, label, maxLength, required]) => <Input key={name} {...{ form, name, label, maxLength, required }} />)}
      {current && <Input form={form} name="changeReason" label="Reason for this change" maxLength={500} placeholder="e.g. New Information Officer appointed" required />}
      <Submit saving={save.isPending} label="Save" />
    </form>
  )
}

const History = ({ rows }) => (
  <div className="table-wrap mt">
    <table className="table">
      <thead><tr>{['When', 'Changed by', 'What changed', 'Reason', 'Information Officer'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((h, i) => (
          <tr key={h.createdDate}>
            <td>{formatDateTime(h.createdDate)} {i === 0 && <Badge tone="ok">Current</Badge>}</td>
            <td>{h.changedByName}</td>
            <td>{h.changedFields.join(', ') || 'First entry'}</td>
            <td>{h.changeReason || '—'}</td>
            <td>{h.informationOfficer}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/** Vouchr operator details shown in the consent form (platform admins only). */
export default function Platform() {
  const { isPlatformAdmin } = useAuth()
  const history = useApi(isPlatformAdmin && '/operator-details', FRESH)
  return (
    <>
      <PageHero back={['/app/projects', 'Back to the app']} eyebrow="Platform settings" title="Vouchr operator details" />
      <div className="page-body">
        {!isPlatformAdmin && <p className="message">Only Vouchr platform admins can change these settings.</p>}
        {isPlatformAdmin && (
          <>
            <Card
              title="Details shown in the consent form (Part 11)"
              intro="These identify the entity that runs Vouchr. They are shown to everyone who signs a POPIA consent. Until they are entered, the consent form cannot be used. Each change is kept as a new version; consents already signed keep the version that was shown to the signer."
            >
              <Load from={history} height={200}>{(rows) => <OperatorForm key={rows[0]?.createdDate} current={rows[0]} />}</Load>
            </Card>
            <Card title="History">
              {history.data?.length === 0 && <p className="muted mt">Nothing has been entered yet.</p>}
              {history.data?.length > 0 && <History rows={history.data} />}
            </Card>
          </>
        )}
      </div>
    </>
  )
}
