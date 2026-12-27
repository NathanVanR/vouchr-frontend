// After a deploy the old hashed files (assets/Login-abc123.js) are gone, so a page that was opened before it can fail to load the
// next screen. The cure is to reload once. The guard stops a loop if the problem is something else (offline, blocked file).
import { session } from './storage.js'

const KEY = 'vouchr:stale-reload'

export const isStaleChunkError = (error) =>
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(String(error?.message || error || ''))

export const reloadedRecently = () => Date.now() - Number(session.get(KEY) || 0) < 30_000

/** Reloads unless it did so a moment ago (or could not remember that it did). Returns whether it is reloading. */
export function reloadForNewVersion() {
  if (reloadedRecently() || !session.set(KEY, String(Date.now()))) return false
  window.location.reload()
  return true
}
