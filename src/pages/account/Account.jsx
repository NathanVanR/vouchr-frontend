// Your sign-in details. Changing the email sends a confirmation to the new address (and to the old one, as a safety check);
// nothing changes until it is confirmed. The staff profile's email then follows (AuthCallback, or the banner in AppShell).
import { useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth, useToast } from '../../app/context.js'
import PageHero from '../../components/PageHero.jsx'
import { Input, Submit } from '../../components/form.jsx'
import { Card, Loading, Problem } from '../../components/ui.jsx'
import { auth, callbackUrl, must, resend } from '../../lib/supabase.js'
import { useAction, useForm } from '../../lib/forms.js'

function ChangeEmail({ user, isPlatformAdmin }) {
  const queries = useQueryClient()
  const toast = useToast()
  const form = useForm({ email: '' })
  const [run, busy, error] = useAction()

  async function change() {
    const email = form.values.email.trim()
    if (email.toLowerCase() === user.email.toLowerCase()) throw new Error('That is already your email address.')
    await must(auth.updateUser({ email }, { emailRedirectTo: callbackUrl() }))
    form.reset()
    await queries.invalidateQueries({ queryKey: ['auth-user'] })
    toast(`We sent a confirmation link to ${email}.`)
  }
  const again = () =>
    resend('email_change', user.new_email).then(() => toast('We sent the confirmation link again.'), (err) => toast(err.message || 'Could not send the email', 'error'))

  if (user.new_email) {
    return (
      <>
        <p>
          Waiting for you to confirm <strong>{user.new_email}</strong>. Open the link we sent to that address (and to {user.email}, as a safety
          check). Your email only changes once that is done.
        </p>
        <div className="row mt"><button type="button" className="btn btn-ghost" onClick={again}>Send the link again</button></div>
      </>
    )
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(change, 'Could not start the email change.') }}>
      <p className="muted">We will send a confirmation link to the new address, and also to {user.email}. Nothing changes until you confirm it.</p>
      <Input form={form} name="email" label="New email address" type="email" autoComplete="email" required />
      {isPlatformAdmin && (
        <p className="message">
          You are a platform admin. That access follows your email address, so the new address must also be in
          VOUCHR_PLATFORM_ADMIN_EMAILS or you will lose it.
        </p>
      )}
      <Problem>{error}</Problem>
      <Submit className="btn mt" saving={busy} label="Send confirmation" busyLabel="Sending…" />
    </form>
  )
}

export default function Account() {
  const { demo, profile, activeOrg, isPlatformAdmin, emailMismatch } = useAuth()
  const emailUpdated = useLocation().state?.emailUpdated
  const account = useQuery({ queryKey: ['auth-user'], queryFn: async () => (await auth.getUser()).data.user, enabled: !demo, gcTime: 0 })
  const user = account.data
  const hasPassword = (user?.identities || []).some((i) => i.provider === 'email')
  return (
    <>
      <PageHero eyebrow={activeOrg?.name} title="Account" subtitle="How you sign in" />
      <div className="page-body">
        {emailUpdated && <p className="message" role="status">Your email address has been updated.</p>}
        <Card title="Sign-in email">
          {demo && <p className="muted">Accounts are not available in the demo.</p>}
          {!demo && account.isPending && <Loading height={80} />}
          {user && (
            <>
              <div className="kv"><span>Email</span><span>{user.email}</span></div>
              <div className="kv"><span>Signs in with</span><span>{hasPassword ? 'Email and password' : 'Google'}</span></div>
              {emailMismatch && <p className="muted small">Your staff profile still shows {profile.email}. Use the banner at the top to update it.</p>}
            </>
          )}
        </Card>
        {user && (
          <Card title="Change email">
            {hasPassword
              ? <ChangeEmail user={user} isPlatformAdmin={isPlatformAdmin} />
              : <p className="muted">You sign in with Google, so your email comes from your Google account. Change it there.</p>}
          </Card>
        )}
      </div>
    </>
  )
}
