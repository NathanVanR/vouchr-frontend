import { useSyncExternalStore } from 'react'

const wide = window.matchMedia('(min-width: 1000px)')

function subscribe(onChange) {
  wide.addEventListener('change', onChange)
  return () => wide.removeEventListener('change', onChange)
}

/** Whether there is room for a list and the chosen record side by side; otherwise the record opens in a sheet. */
export const useWide = () => useSyncExternalStore(subscribe, () => wide.matches)
