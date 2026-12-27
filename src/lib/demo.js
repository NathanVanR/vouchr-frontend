// Demo mode (started from /demo): sample data, no login, no network. It lasts as long as the tab.
import { session } from './storage.js'

export const DEMO_STATE = 'vouchrDemoState'

export const isDemo = () => session.get('vouchrDemo') === '1'

export function startDemoMode() {
  session.remove(DEMO_STATE)
  session.set('vouchrDemo', '1')
}

/** A full reload, so no demo data stays in memory. */
export function exitDemoMode() {
  session.remove('vouchrDemo')
  session.remove(DEMO_STATE)
  window.location.href = '/'
}
