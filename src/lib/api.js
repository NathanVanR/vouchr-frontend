// The Vouchr API: `useApi` reads, `useSave` writes. Both take the address, so there is nothing to add here for a new endpoint.
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../app/context.js'
import { config } from '../config.js'
import { isDemo } from './demo.js'
import { getAccessToken } from './supabase.js'

// Show what we have straight away and refresh it in the background; a failed request is not retried over and over.
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: 1, refetchOnWindowFocus: false } },
})

async function send(method, path, body, token) {
  // the sample-data backend is only downloaded when the demo is running
  if (isDemo()) return (await import('./demo-data.js')).demoRequest(method, path, body)
  const bearer = token || (await getAccessToken())
  const response = await fetch(`${config.apiBaseUrl}/api${path}`, {
    method,
    body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(bearer && { Authorization: `Bearer ${bearer}` }) },
  })
  if (response.ok && response.headers.get('Content-Type') === 'application/pdf') return response.blob()
  const data = await response.json().catch(() => ({}))
  if (response.ok) return data
  throw Object.assign(new Error(data.message || data.error || response.statusText || 'Request failed'), { status: response.status })
}

export const api = {
  get: (path) => send('GET', path),
  post: (path, body, token) => send('POST', path, body, token),
  patch: (path, body) => send('PATCH', path, body),
  put: (path, body) => send('PUT', path, body),
  delete: (path) => send('DELETE', path),
}

/** `?name=value` for the values that are set. */
export const query = (values) => `?${new URLSearchParams(Object.entries(values).filter(([, v]) => v))}`

/** Reads an address and keeps it up to date. Nothing is read while the address is empty: `useApi(id && `/people/${id}`)`. */
export const useApi = (path, options) =>
  useQuery({ queryKey: ['api', path], queryFn: () => api.get(path), enabled: !!path, ...options })

/** For forms and private details: always read again, never shown from memory. */
export const FRESH = { gcTime: 0 }

/**
 * Writes, refreshes everything on the screen, and says how it went:
 *
 *   const save = useSave((values) => api.patch(`/people/${id}`, values), 'Saved.', onClose)
 *   save.mutate(values)
 *
 * done: the message (or a function of the result and the values). then: runs afterwards.
 * quiet: the caller shows failures itself, e.g. inside a form.
 */
export function useSave(write, done, then, { quiet = false } = {}) {
  const queries = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: write,
    onSuccess: async (result, values) => {
      await queries.invalidateQueries({ queryKey: ['api'] })
      if (done) toast(typeof done === 'function' ? done(result, values) : done)
      then?.(result, values)
    },
    onError: (err) => quiet || toast(err.message || 'Something went wrong', 'error'),
  })
}

/** Opens the signed copy of a consent in a new tab. Returns what went wrong, or ''. */
export async function openConsentPdf(consentId) {
  const tab = window.open('', '_blank') // opened first, inside the click, so the browser does not block it
  try {
    const url = URL.createObjectURL(await api.get(`/consents/${consentId}/pdf`))
    if (tab) tab.location.href = url
    else window.location.href = url
    return ''
  } catch (err) {
    tab?.close()
    return err.message || 'Could not open the signed copy'
  }
}
