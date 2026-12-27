import { useAuth } from '../../app/context.js'
import PageHero from '../../components/PageHero.jsx'
import { Input, Select, Submit } from '../../components/form.jsx'
import { Card } from '../../components/ui.jsx'
import { api, useSave } from '../../lib/api.js'
import { clean, useForm } from '../../lib/forms.js'

/** Attach an existing staff account to the active organisation (admins only). */
export default function Team() {
  const { activeOrgId, activeOrg, isAdmin } = useAuth()
  const form = useForm({ email: '', role: 'STAFF' })
  const add = useSave(() => api.post(`/organizations/${activeOrgId}/staff`, clean(form.values)), 'Staff member added.', () => form.set({ email: '' }))
  return (
    <>
      <PageHero back={['/app/projects', 'Back to the app']} eyebrow={activeOrg.name} title="Team management" />
      <div className="page-body">
        {!isAdmin && <p className="message">Only organisation admins can manage the team.</p>}
        {isAdmin && (
          <Card title="Add a staff member" intro={`Enter the email address of a registered staff account to attach them to ${activeOrg.name}.`}>
            <form className="mt" onSubmit={(e) => { e.preventDefault(); add.mutate() }}>
              <div className="field-row">
                <Input form={form} name="email" label="Staff work email" type="email" placeholder="colleague@organisation.org" required />
                <Select form={form} name="role" label="Role" options={{ STAFF: 'Staff', ADMIN: 'Admin' }} />
              </div>
              <Submit saving={add.isPending} label="Add member" busyLabel="Adding…" />
            </form>
          </Card>
        )}
      </div>
    </>
  )
}
