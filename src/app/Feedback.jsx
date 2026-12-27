import { useCallback, useMemo, useState } from 'react'
import { Sheet, SheetActions } from '../components/ui.jsx'
import { FeedbackContext } from './context.js'

let nextId = 1

function Dialog({ prompt, title, message, label, confirmLabel, danger, answer }) {
  const [value, setValue] = useState('')
  const cancel = () => answer(prompt ? null : false)
  return (
    <Sheet title={title} onClose={cancel} closeLabel="Cancel">
      {message && <p style={{ whiteSpace: 'pre-wrap' }}>{message}</p>}
      {prompt && (
        <div className="field mt">
          <label htmlFor="dialog-input">{label}</label>
          <textarea id="dialog-input" rows={3} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
        </div>
      )}
      <SheetActions onCancel={cancel}>
        <button type="button" className={`btn${danger ? ' btn-danger' : ''}`} onClick={() => answer(prompt ? value.trim() : true)}>
          {confirmLabel}
        </button>
      </SheetActions>
    </Sheet>
  )
}

/** Short messages at the bottom of the screen, and "are you sure?" questions. */
export default function Feedback({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  const toast = useCallback((text, type = 'info') => {
    const id = nextId++
    setToasts((all) => [...all, { id, text, type }])
    setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), type === 'error' ? 6000 : 3500)
  }, [])
  const value = useMemo(() => {
    const ask = (options) => new Promise((resolve) => {
      setDialog({ ...options, id: nextId++, answer: (result) => { resolve(result); setDialog(null) } })
    })
    return { toast, confirm: ask, prompt: (options) => ask({ ...options, prompt: true }) }
  }, [toast])
  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {dialog && <Dialog key={dialog.id} {...dialog} />}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.text}</div>)}
      </div>
    </FeedbackContext.Provider>
  )
}
