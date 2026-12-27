// Browser storage that never throws: a browser that blocks it just does not remember.
const safely = (action) => {
  try {
    return action()
  } catch {
    return null
  }
}
const store = (get) => ({
  get: (key) => safely(() => get().getItem(key)),
  set: (key, value) => safely(() => (get().setItem(key, value), true)),
  remove: (key) => safely(() => get().removeItem(key)),
})

export const local = store(() => localStorage)
/** Per tab, gone when it closes. */
export const session = store(() => sessionStorage)
