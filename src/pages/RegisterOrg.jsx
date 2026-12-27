import { Link, useNavigate } from 'react-router-dom'
import RequireAuth from '../app/RequireAuth.jsx'
import { useAuth } from '../app/context.js'
import AuthLayout from '../components/AuthLayout.jsx'
import { Input, Select, Submit } from '../components/form.jsx'
import { Problem } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { oneLine, streetProblem } from '../lib/validation.js'
import { EMPTY_ADDRESS, clean, useAction, useForm } from '../lib/forms.js'

function Form() {
  const { refresh, setActiveOrgId } = useAuth()
  const navigate = useNavigate()
  const form = useForm({ name: '', orgType: '', orgCapability: '', email: '', phoneNumber: '' })
  const address = useForm(EMPTY_ADDRESS)
  const [run, busy, error] = useAction()

  async function create() {
    const streetAddress = oneLine(address.values.streetAddress)
    if (streetProblem(streetAddress)) throw new Error(streetProblem(streetAddress))
    try {
      const organization = await api.post('/organizations', { ...clean(form.values), address: clean({ ...address.values, streetAddress }) })
      setActiveOrgId(organization.organizationId) // the creator is the admin; start working in it
    } catch (err) {
      throw new Error(`Failed to create organisation: ${err.message}`, { cause: err })
    }
    await refresh()
    navigate('/app/projects', { replace: true })
  }

  return (
    <AuthLayout
      title="Register your organisation"
      intro="You will be set as the administrator of this organisation."
      headLink={['/app/projects', '← Back to the app']}
      footer={<>Changed your mind? <Link to="/app/projects">Return to the app</Link></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); run(create) }}>
        <Input form={form} name="name" label="Organisation name" placeholder="e.g. Hope Community Foundation" autoComplete="organization" required />
        <div className="field-row">
          <Select
            form={form} name="orgType" label="Organisation type" empty="Select type" required
            options={{ NPO: 'Non-profit / NGO', RELIGIOUS: 'Religious organisation', OTHER: 'Other' }}
          />
          <Select
            form={form} name="orgCapability" label="Organisation capability" empty="Select capability" required
            options={{ ISSUER: 'I issue vouchers', REDEEMER: 'I redeem vouchers', BOTH: 'I can do both' }}
          />
        </div>
        <h3 className="mt">Contact details (optional)</h3>
        <p className="muted small" style={{ margin: '4px 0 12px' }}>If left blank, your personal staff email and phone number are used.</p>
        <div className="field-row">
          <Input form={form} name="email" label="Organisation email" type="email" placeholder="hello@hopecommunity.org" />
          <Input form={form} name="phoneNumber" label="Organisation phone number" type="tel" placeholder="+27 82 123 4567" />
        </div>
        <h3 className="mt">Address</h3>
        <div className="field-row" style={{ marginTop: 12 }}>
          <Input form={address} name="unitNumber" label="Unit number (optional)" placeholder="12" />
          <Input form={address} name="complexName" label="Complex name (optional)" placeholder="The Palms" />
        </div>
        <Input form={address} name="streetAddress" label="Street address" placeholder="12 Mandela Way" maxLength={255} autoComplete="address-line1" required />
        <div className="field-row">
          <Input form={address} name="suburb" label="Suburb" placeholder="Randburg" />
          <Input form={address} name="city" label="City" placeholder="Johannesburg" />
          <Input form={address} name="province" label="Province" placeholder="Gauteng" />
        </div>
        <Problem>{error}</Problem>
        <Submit className="btn btn-block" saving={busy} label="Create organisation" busyLabel="Creating…" />
      </form>
    </AuthLayout>
  )
}

export default function RegisterOrg() {
  return <RequireAuth><Form /></RequireAuth>
}
