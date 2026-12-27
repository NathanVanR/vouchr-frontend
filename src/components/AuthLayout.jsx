import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { PhoneInput } from 'react-international-phone'
import 'react-international-phone/style.css'
import { useAction } from '../lib/forms.js'
import { googleEnabled, resend, signInWithGoogle } from '../lib/supabase.js'
import { Field } from './form.jsx'
import { Problem } from './ui.jsx'

/** Green page with a white card, used by signing in, registering and creating an organisation. headLink: [address, label] */
export default function AuthLayout({ title, intro, headLink, children, footer }) {
  return (
    <div className="auth-page">
      <header className="auth-head">
        <Link to="/" className="site-logo">Vouchr</Link>
        {headLink && <Link to={headLink[0]}>{headLink[1]}</Link>}
      </header>
      <main className="auth-card">
        <h1>{title}</h1>
        {intro && <p className="muted">{intro}</p>}
        {children}
        {footer && <p className="auth-foot">{footer}</p>}
      </main>
    </div>
  )
}

function PasswordInput({ id, shown, toggle, ...rest }) {
  return (
    <div className="password-wrap">
      <input id={id} type={shown ? 'text' : 'password'} placeholder="••••••••" required {...rest} />
      <button type="button" onClick={toggle}>{shown ? 'Hide' : 'Show'}</button>
    </div>
  )
}

/** Password input with a Show / Hide button. */
export function Password({ form, name, label, ...rest }) {
  const [shown, setShown] = useState(false)
  return (
    <Field label={label}>
      <PasswordInput shown={shown} toggle={() => setShown(!shown)} value={form.values[name]} onChange={(e) => form.set({ [name]: e.target.value })} {...rest} />
    </Field>
  )
}

export const Phone = ({ form }) => (
  <div className="field">
    <label>Phone number</label>
    <PhoneInput
      defaultCountry="za" preferredCountries={['za', 'bw', 'na', 'sz', 'ls', 'zw', 'mz']} value={form.values.phoneNumber}
      onChange={(phoneNumber) => form.set({ phoneNumber })} inputProps={{ 'aria-label': 'Phone number', autoComplete: 'tel' }}
    />
  </div>
)

/** "Continue with Google", shown only when it is switched on. Followed by an "or" line, so put it above the form. */
export function GoogleButton({ label = 'Continue with Google' }) {
  const enabled = useQuery({ queryKey: ['auth-providers'], queryFn: googleEnabled, staleTime: 10 * 60_000 }).data
  const [run, busy, error] = useAction()
  if (!enabled) return null
  return (
    <div style={{ marginBottom: 18 }}>
      <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={() => run(signInWithGoogle, 'Could not start Google sign-in.')}>
        {busy ? 'Opening Google…' : label}
      </button>
      <Problem>{error}</Problem>
      <p className="muted center small" style={{ margin: '14px 0 0' }}>or use your email</p>
    </div>
  )
}

/** Shown after sign-up until the address is confirmed, with a resend (once a minute at most). */
export function CheckEmail({ email, onChangeAddress }) {
  const [seconds, setSeconds] = useState(60) // the first email was only just sent
  const [sent, setSent] = useState(false)
  const [run, busy, error] = useAction()
  useEffect(() => {
    if (seconds <= 0) return undefined
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])
  const again = async () => {
    setSent(false)
    await resend('signup', email)
    setSent(true)
    setSeconds(60)
  }
  return (
    <div>
      <p>
        We sent a confirmation link to <strong>{email}</strong>. Open it to finish creating your account. It can take a minute, and
        it may be in your spam folder.
      </p>
      {sent && <p className="message" role="status">We sent it again.</p>}
      <Problem>{error}</Problem>
      <div className="row mt">
        <button type="button" className="btn btn-ghost" disabled={busy || seconds > 0} onClick={() => run(again, 'Could not send the email. Please try again in a minute.')}>
          {seconds > 0 ? `Send it again (${seconds}s)` : 'Send it again'}
        </button>
        <button type="button" className="link-btn" onClick={onChangeAddress}>Use a different address</button>
      </div>
    </div>
  )
}
