// The small pieces every screen is made of.
import { useEffect, useRef } from 'react'

/** Placeholder blocks shown while something loads. */
export function Loading({ count = 1, height = 96 }) {
  return (
    <div className="page-skeleton" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, borderRadius: 'var(--r-lg)' }} aria-hidden="true" />
      ))}
    </div>
  )
}

export function Splash() {
  return (
    <div className="splash">
      <img src="/favicon-v2.svg" alt="" />
      <span>Vouchr</span>
    </div>
  )
}

/** Placeholders while a `useApi` loads and a message when it fails; the children (a function of the data) when it is there. */
export function Load({ from, error, count, height, children }) {
  if (from.isPending) return <Loading count={count} height={height} />
  if (from.isError) return <p className="message error">{from.error.message || error}</p>
  return children?.(from.data) ?? null
}

export const Problem = ({ children }) => (children ? <p className="message error" role="alert" style={{ marginBottom: 14 }}>{children}</p> : null)

export const Empty = ({ title, children }) => <div className="empty"><b>{title}</b>{children}</div>

export const Badge = ({ tone = '', children }) => <span className={`badge ${tone}`}>{children}</span>

export function Card({ title, intro, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {intro && <p className="muted">{intro}</p>}
      {children}
    </section>
  )
}

/** One line of a list: a title, small text under it, and buttons on the right (level with the title when `top`). */
export function Row({ title, meta, actions, top, children }) {
  return (
    <li className="list-row" style={top && { alignItems: 'flex-start' }}>
      <div className="grow">
        {title}
        {meta && <div className="meta">{meta}</div>}
        {children}
      </div>
      {actions}
    </li>
  )
}

/** A small button for lists; `quiet` ones look like a link. */
export function Action({ quiet, danger, ...rest }) {
  return <button type="button" className={quiet || danger ? `link-btn${danger ? ' danger' : ''}` : 'btn btn-sm'} {...rest} />
}

/** People or organisations found by a search, each with a button. */
export function Results({ items, label, action, onPick, disabled, empty, children }) {
  return (
    <ul className="search-results">
      {items.map((item, i) => (
        <li key={item.personId || item.organizationId || i}>
          <span>{label(item)}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={disabled} onClick={() => onPick(item)}>{action}</button>
        </li>
      ))}
      {items.length === 0 && <li className="muted">{empty}</li>}
      {children}
    </ul>
  )
}

/** Slides up from the bottom on phones and shows centred on desktop. Render it only while it is open. */
export function Sheet({ title, onClose, children, closeLabel = 'Close' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])
  const close = () => ref.current.close()
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="sheet-head">
        <h2>{title}</h2>
        <button type="button" className="link-btn" onClick={close}>{closeLabel}</button>
      </div>
      <div className="sheet-body">{children}</div>
    </dialog>
  )
}

export function SheetActions({ onCancel, children }) {
  return (
    <div className="sheet-actions">
      {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
      {children}
    </div>
  )
}
