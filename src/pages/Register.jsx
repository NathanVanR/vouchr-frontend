import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../app/context.js'
import AuthLayout, { CheckEmail, GoogleButton, Password, Phone } from '../components/AuthLayout.jsx'
import { Input, Submit } from '../components/form.jsx'
import { Problem, Splash } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { auth, callbackUrl, getSession, must, profileFromUser } from '../lib/supabase.js'
import { isValidPhone } from '../lib/validation.js'
import { useAction, useForm } from '../lib/forms.js'

const Names = ({ form }) => (
  <div className="field-row">
    <Input form={form} name="firstName" label="First name" autoComplete="given-name" required />
    <Input form={form} name="lastName" label="Last name" autoComplete="family-name" required />
  </div>
)

/** The name and phone number typed in, or an error saying what is wrong with them. */
function staffDetails({ firstName, lastName, phoneNumber }) {
  if (!firstName.trim() || !lastName.trim()) throw new Error('Enter your first name and last name.')
  if (!isValidPhone(phoneNumber)) throw new Error('Please enter a valid phone number.')
  return { firstName: firstName.trim(), lastName: lastName.trim(), phoneNumber }
}

/** Creates the staff profile of the signed-in account and opens the app. */
function useCreateProfile() {
  const { refresh } = useAuth()
  const navigate = useNavigate()
  return async (details, session) => {
    await api.post('/me', details, session.access_token)
    await refresh()
    navigate('/app/projects', { replace: true })
  }
}

/** For an account without a staff profile: a Google sign-in, or a sign-up whose details did not come through. */
function FinishProfile() {
  const { logout } = useAuth()
  const createProfile = useCreateProfile()
  const [email, setEmail] = useState(null)
  const form = useForm({ firstName: '', lastName: '', phoneNumber: '' })
  const [run, busy, error] = useAction()
  const { set } = form
  useEffect(() => {
    getSession().then((session) => {
      if (session) set(profileFromUser(session.user))
      setEmail(session?.user.email)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, to fill in what is known
  }, [])
  if (!email) return <Splash />
  return (
    <AuthLayout
      title="Finish your profile"
      intro="Just a few details so your organisation knows who you are."
      footer={<button type="button" className="link-btn" onClick={logout}>Sign out</button>}
    >
      <form onSubmit={(e) => { e.preventDefault(); run(async () => createProfile(staffDetails(form.values), await getSession()), 'Could not finish your profile. Please try again.') }}>
        <Names form={form} />
        <Input form={{ values: { email } }} name="email" label="Email" hint="The address you signed in with." type="email" readOnly />
        <Phone form={form} />
        <Problem>{error}</Problem>
        <Submit className="btn btn-block" saving={busy} label="Finish" />
      </form>
    </AuthLayout>
  )
}

/**
 * Staff accounts only: people who receive help are registered by staff inside an organisation. Sign-up sends a link, and
 * clicking it (see AuthCallback) creates the staff profile from the details typed here, which travel with the account.
 */
export default function Register() {
  const { status, profileMissing } = useAuth()
  const createProfile = useCreateProfile()
  const form = useForm({ firstName: '', lastName: '', phoneNumber: '', email: '', password: '', confirm: '' })
  const [run, busy, error] = useAction()
  const [sentTo, setSentTo] = useState('')

  if (status === 'loading') return <Splash />
  if (status === 'error' && profileMissing) return <FinishProfile />

  async function signUp() {
    const { password, confirm } = form.values
    if (password !== confirm) throw new Error('Passwords do not match.')
    const details = staffDetails(form.values)
    const email = form.values.email.trim()
    let session
    try {
      session = (await must(auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl(), data: details } }))).session
      if (!session) return setSentTo(email) // nothing is created until they click the link we just sent
    } catch (err) {
      if (!/already|registered/i.test(err.message) && err.status !== 422) throw err
      // the account exists, maybe from an unfinished registration: sign in and finish the staff profile
      session = (await must(auth.signInWithPassword({ email, password }))).session
    }
    return createProfile(details, session)
  }

  const signInLink = <Link to="/login">Sign in</Link>
  if (sentTo) {
    return (
      <AuthLayout title="Check your email" headLink={['/login', 'Sign in']} footer={<>Already confirmed it? {signInLink}</>}>
        <CheckEmail email={sentTo} onChangeAddress={() => setSentTo('')} />
      </AuthLayout>
    )
  }
  return (
    <AuthLayout
      title="Create your staff account"
      intro="For people who work or volunteer at an organisation. People who receive help do not need an account: staff register them inside their organisation."
      headLink={['/login', 'Already have an account?']}
      footer={<>Already have an account? {signInLink}<br /><br />After signing up you can register your organisation from the menu.</>}
    >
      <GoogleButton label="Sign up with Google" />
      <form onSubmit={(e) => { e.preventDefault(); run(signUp, 'Registration failed. Please try again.') }}>
        <Names form={form} />
        <Input form={form} name="email" label="Email" hint="We will send a link to confirm it." type="email" autoComplete="email" placeholder="you@example.com" required />
        <Phone form={form} />
        <Password form={form} name="password" label="Password" autoComplete="new-password" minLength={6} />
        <Password form={form} name="confirm" label="Confirm password" autoComplete="new-password" minLength={6} />
        <Problem>{error}</Problem>
        <Submit className="btn btn-block" saving={busy} label="Create account" busyLabel="Creating account…" />
      </form>
    </AuthLayout>
  )
}
