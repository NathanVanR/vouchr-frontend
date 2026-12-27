import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import AuthLayout from '../components/AuthLayout.jsx'
import { Load, Problem } from '../components/ui.jsx'
import { config } from '../config.js'
import { useAction } from '../lib/forms.js'
import { storageKey } from '../lib/supabase.js'

async function call(path, options) {
  const res = await fetch(`${config.apiBaseUrl}/api/staging${path}`, { headers: { 'Content-Type': 'application/json' }, ...options })
  if (!res.ok) throw new Error(`Staging server said ${res.status}. It may still be waking up, try again in a few seconds.`)
  return res.json()
}

/** Staging only: pick one of the made-up staff to sign in as. No passwords, no real accounts. */
export default function StagingLogin() {
  const users = useQuery({ queryKey: ['staging-users'], queryFn: () => call('/users') })
  const [run, busy, error] = useAction()
  const signIn = async (email) => {
    // stored where the auth client keeps a real session, then the page is loaded again to pick it up
    localStorage.setItem(storageKey, JSON.stringify(await call('/login', { method: 'POST', body: JSON.stringify({ email }) })))
    window.location.assign('/app/projects')
  }
  return (
    <AuthLayout title="Staging" intro="This is the test copy of Vouchr. Everything here is made up. Pick a test user to sign in as.">
      <Problem>{error}</Problem>
      <Load from={users} error="Failed to load the test users.">
        {(list) => list.map(({ name, email }) => (
          <button key={email} type="button" className="btn btn-block" style={{ marginBottom: 10 }} disabled={busy} onClick={() => run(() => signIn(email), 'Could not sign in.')}>
            {`${name} (${email})`}
          </button>
        ))}
      </Load>
    </AuthLayout>
  )
}

/** A visible tag so nobody mistakes staging for the real site, and a request to search engines to skip it. */
export function StagingBanner() {
  useEffect(() => {
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex, nofollow' })
    document.head.appendChild(meta)
    document.title = `[STAGING] ${document.title}`
    return () => meta.remove()
  }, [])
  return (
    <div
      style={{
        position: 'fixed', bottom: 8, left: 8, zIndex: 9999, background: '#b45309', color: '#fff',
        padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, pointerEvents: 'none',
      }}
    >
      STAGING · test data only
    </div>
  )
}
