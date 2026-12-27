import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../app/context.js'
import AuthLayout, { GoogleButton, Password } from '../components/AuthLayout.jsx'
import { Input, Submit } from '../components/form.jsx'
import { Problem } from '../components/ui.jsx'
import { isStaging } from '../config.js'
import { api } from '../lib/api.js'
import { auth, must, resend } from '../lib/supabase.js'
import { useAction, useForm } from '../lib/forms.js'
import StagingLogin from './Staging.jsx'

export default function Login() {
  const { status, refresh } = useAuth()
  const navigate = useNavigate()
  const next = useLocation().state?.from || '/app/projects'
  const form = useForm({ email: '', password: '' })
  const [run, busy, error] = useAction()
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resent, setResent] = useState(false)
  const email = form.values.email.trim()

  if (status === 'authed') return <Navigate to={next} replace />
  if (isStaging) return <StagingLogin />

  async function signIn() {
    setUnconfirmed(false)
    setResent(false)
    try {
      await must(auth.signInWithPassword({ email, password: form.values.password }))
    } catch (err) {
      if (err.code !== 'email_not_confirmed' && !/not confirmed/i.test(err.message)) throw err
      setUnconfirmed(true)
      throw new Error('You need to confirm your email address before you can sign in. Check your inbox for the link we sent.', { cause: err })
    }
    try {
      await api.get('/me')
    } catch (err) {
      if (err.status === 403 || err.status === 404) return navigate('/register', { replace: true }) // never finished registering
      throw new Error('Could not load your profile. Please try again.', { cause: err })
    }
    await refresh()
    return navigate(next, { replace: true })
  }

  return (
    <AuthLayout
      title="Welcome back"
      intro="Sign in to your organisation's Vouchr account."
      headLink={['/register', 'Create account']}
      footer={<>Don&apos;t have an account? <Link to="/register">Create one</Link></>}
    >
      <GoogleButton />
      <form onSubmit={(e) => { e.preventDefault(); run(signIn, 'Login failed. Please check your credentials.') }}>
        <Input form={form} name="email" label="Email" type="email" placeholder="you@organisation.org" autoComplete="email" required />
        <Password form={form} name="password" label="Password" autoComplete="current-password" />
        <Problem>{error}</Problem>
        {unconfirmed && (
          <p style={{ marginBottom: 14 }}>
            <button type="button" className="link-btn" onClick={() => run(async () => { await resend('signup', email); setResent(true) }, 'Could not send the email. Please try again in a minute.')}>
              Send the confirmation link again
            </button>
            {resent && <span className="muted small"> We sent the confirmation link again.</span>}
          </p>
        )}
        <Submit className="btn btn-block" saving={busy} label="Sign in" busyLabel="Signing in…" />
      </form>
    </AuthLayout>
  )
}
