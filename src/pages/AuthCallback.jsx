// Where links from emails and Google bring the browser back to. By the time this renders, the session in the link has been
// picked up. An account without a staff profile gets one from the details typed at sign-up (or Google's name); if some are
// missing, the "finish your profile" form asks for them. After a confirmed email change the profile email follows.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../app/context.js'
import AuthLayout from '../components/AuthLayout.jsx'
import { Splash } from '../components/ui.jsx'
import { api } from '../lib/api.js'
import { getSession, profileFromUser, urlError } from '../lib/supabase.js'

export default function AuthCallback() {
  const { status, profileMissing, emailMismatch, refresh } = useAuth()
  const navigate = useNavigate()
  const [waited, setWaited] = useState(false)
  const ran = useRef(false)
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 2500)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    async function finish() {
      let next = '/app/projects'
      let state
      try {
        if (profileMissing) {
          const session = await getSession()
          const details = profileFromUser(session.user)
          next = Object.values(details).every(Boolean) ? next : '/register'
          if (next !== '/register') await api.post('/me', details, session.access_token)
        } else if (emailMismatch) {
          await api.patch('/me')
          next = '/app/account'
          state = { emailUpdated: true }
        }
        await refresh()
      } catch (err) {
        console.error('Could not finish signing in:', err)
        if (profileMissing) next = '/register'
      }
      navigate(next, { replace: true, state })
    }
    if (urlError || ran.current || !(status === 'authed' || (status === 'error' && profileMissing))) return
    ran.current = true
    finish()
  }, [status, profileMissing, emailMismatch, navigate, refresh])

  if (!urlError && !(status === 'anon' && waited)) return <Splash />
  return (
    <AuthLayout
      title="This link did not work"
      headLink={['/login', 'Sign in']}
      footer={<><Link to="/login">Sign in</Link> or <Link to="/register">create an account</Link></>}
    >
      <p>{urlError || 'We could not sign you in from this link.'}</p>
      <p className="muted mt">
        Confirmation links expire after a while and only work once. If you have not confirmed your email yet, sign in with it: you will be
        offered a new link. If you already confirmed it, just sign in.
      </p>
    </AuthLayout>
  )
}
