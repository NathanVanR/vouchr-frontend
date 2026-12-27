import { useState } from 'react'

/** values: what is typed. set({ name }) changes some of them. reset() goes back to the start. */
export function useForm(initial) {
  const [values, setValues] = useState(initial)
  return { values, set: (changes) => setValues((old) => ({ ...old, ...changes })), reset: () => setValues(initial) }
}

/** The values without padding, and null where nothing was typed. */
export const clean = (values) =>
  Object.fromEntries(Object.entries(values).map(([key, v]) => [key, typeof v === 'string' ? v.trim() || null : v]))

export const EMPTY_ADDRESS = { unitNumber: '', complexName: '', streetAddress: '', suburb: '', city: '', province: '' }

/** Runs something and keeps track of whether it is busy and what went wrong: const [run, busy, error] = useAction() */
export function useAction() {
  const [state, setState] = useState({ busy: false, error: '' })
  async function run(action, fallback) {
    setState({ busy: true, error: '' })
    try {
      await action()
      setState({ busy: false, error: '' })
    } catch (err) {
      console.error(err)
      setState({ busy: false, error: err.message || fallback })
    }
  }
  return [run, state.busy, state.error]
}
