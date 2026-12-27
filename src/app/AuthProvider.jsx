import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api.js'
import { exitDemoMode, isDemo } from '../lib/demo.js'
import { local } from '../lib/storage.js'
import { auth, getSession, signOut } from '../lib/supabase.js'
import { AuthContext } from './context.js'

const sameEmail = (a, b) => a?.toLowerCase() === b?.toLowerCase()

/**
 * Who is signed in. Supabase holds the session; /me says which organisations the staff member belongs to.
 * status: 'loading' | 'anon' | 'authed' | 'error' (signed in, but the profile could not be loaded:
 * `profileMissing` means the account has no staff profile yet).
 */
export default function AuthProvider({ children }) {
  const queries = useQueryClient()
  const demo = isDemo()
  const [chosenOrgId, setChosenOrgId] = useState(() => local.get('activeOrgId'))
  const session = useQuery({
    queryKey: ['auth', 'session'], queryFn: () => (demo ? {} : getSession()), staleTime: Infinity, gcTime: Infinity,
  })
  const me = useQuery({ queryKey: ['auth', 'me'], queryFn: () => api.get('/me'), enabled: !!session.data, staleTime: 60_000, retry: false })

  // signing out in another tab (or the token being revoked) must end this session too
  useEffect(() => {
    if (demo) return undefined
    const { data } = auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        queries.clear()
        queries.setQueryData(['auth', 'session'], null)
      } else if (['SIGNED_IN', 'USER_UPDATED', 'TOKEN_REFRESHED'].includes(event)) {
        queries.invalidateQueries({ queryKey: ['auth', 'session'] })
      }
    })
    return () => data.subscription.unsubscribe()
  }, [demo, queries])

  /** Reads the session and profile again (after signing in, registering or creating an organisation). */
  const refresh = useCallback(() => queries.invalidateQueries({ queryKey: ['auth'] }), [queries])
  const setActiveOrgId = useCallback((id) => {
    setChosenOrgId(id)
    local.set('activeOrgId', id)
  }, [])
  const logout = useCallback(async () => {
    if (demo) return exitDemoMode()
    await signOut()
    queries.clear()
    window.location.href = '/'
    return undefined
  }, [demo, queries])

  let status = 'authed'
  if (session.isPending || (session.data && me.isPending)) status = 'loading'
  else if (!session.data) status = 'anon'
  else if (me.isError) status = 'error'

  const value = useMemo(() => {
    const orgs = me.data?.userOrganizations ?? {}
    const orgIds = Object.keys(orgs)
    const activeOrgId = orgIds.includes(chosenOrgId) ? chosenOrgId : (orgIds[0] ?? null)
    const sessionEmail = session.data?.user?.email
    return {
      status, demo, orgs, orgIds, activeOrgId, setActiveOrgId, refresh, logout, sessionEmail,
      profile: me.data ?? null,
      profileMissing: [403, 404].includes(me.error?.status),
      error: me.error,
      activeOrg: orgs[activeOrgId] ?? null,
      isAdmin: orgs[activeOrgId]?.role === 'ADMIN',
      isPlatformAdmin: !!me.data?.platformAdmin,
      // they differ after an email change was confirmed; the app offers to update the profile, it never does so silently
      emailMismatch: !!sessionEmail && !!me.data?.email && !sameEmail(sessionEmail, me.data.email),
    }
  }, [status, demo, me.data, me.error, session.data, chosenOrgId, setActiveOrgId, refresh, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
