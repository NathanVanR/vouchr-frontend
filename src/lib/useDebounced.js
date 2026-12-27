import { useEffect, useState } from 'react'

/** The value once it has stopped changing for a moment, so a search waits for the typing to pause. */
export function useDebounced(value) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 250)
    return () => clearTimeout(timer)
  }, [value])
  return settled
}
