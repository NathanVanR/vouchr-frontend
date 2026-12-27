import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)
export const FeedbackContext = createContext(null)

/** Who is signed in and which organisation they are working in (see AuthProvider). */
export const useAuth = () => useContext(AuthContext)

/** toast('Saved.') or toast('Could not save', 'error') */
export const useToast = () => useContext(FeedbackContext).toast

/**
 * Styled versions of window.confirm and window.prompt:
 *   if (await confirm({ title, message, confirmLabel, danger })) ...
 *   const reason = await prompt({ title, message, label, confirmLabel })   // null when cancelled
 */
export const useDialogs = () => useContext(FeedbackContext)
