// Signing in. Only Supabase Auth is used (the data lives in the Vouchr API), through @supabase/auth-js instead of the full
// client, which also bundles realtime, storage and database code. A move to another provider only changes this file.
import { GoTrueClient } from '@supabase/auth-js'
import { config, isStaging } from '../config.js'

const { url, anonKey } = config.supabase

/** An error in the address of a link (e.g. an expired confirmation), read before the auth client clears it. */
const params = new URLSearchParams(`${window.location.hash.replace(/^#/, '')}&${window.location.search.replace(/^\?/, '')}`)
export const urlError = params.get('error_description') || params.get('error') || null

/** Where the auth client keeps the session; the name supabase-js would use. */
export const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

export const auth = new GoTrueClient({
  url: `${url}/auth/v1`,
  headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey },
  storageKey,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
})

/** The result of an auth call, or its error thrown. */
export async function must(call) {
  const { data, error } = await call
  if (error) throw error
  return data
}

export const getSession = async () => (await auth.getSession()).data.session

/** Fresh access token from the current session (refreshed automatically when it has expired). */
export const getAccessToken = async () => (await getSession())?.access_token ?? null

/** Where confirmation links and Google bring the browser back to. It must be in Supabase's redirect URL list. */
export const callbackUrl = () => `${window.location.origin}/auth/callback`

/** Sends a confirmation email again. type: 'signup' or 'email_change'. */
export const resend = (type, email) => must(auth.resend({ type, email, options: { emailRedirectTo: callbackUrl() } }))

/** Takes the browser to Google; it comes back to /auth/callback signed in. */
export const signInWithGoogle = () => must(auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } }))

/** On staging there is no auth server to tell, so only this browser forgets the session. */
export const signOut = () => auth.signOut(isStaging ? { scope: 'local' } : undefined)

/** Whether "Continue with Google" is switched on in this environment. */
export const googleEnabled = async () =>
  !isStaging && fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } })
    .then((r) => r.json())
    .then((settings) => !!settings.external?.google)
    .catch(() => false)

/** What the sign-up form stored on the account, or what Google knows (given_name / family_name / full_name). */
export function profileFromUser(user) {
  const m = user?.user_metadata || {}
  const [first, ...rest] = (m.full_name || m.name || '').split(/\s+/).filter(Boolean)
  return {
    firstName: (m.firstName || m.given_name || first || '').trim(),
    lastName: (m.lastName || m.family_name || rest.join(' ')).trim(),
    phoneNumber: (m.phoneNumber || '').trim(),
  }
}
