import { useState } from 'react'
import { query, useApi } from '../lib/api.js'
import { useDebounced } from '../lib/useDebounced.js'
import { SearchBox } from './form.jsx'
import { Results } from './ui.jsx'

/**
 * Search organisations by name (2 or more letters). Only the organisation being worked in is hidden, so somebody who runs
 * several can partner with, or refer to, another of them.
 */
export default function OrgSearch({ orgId, label = 'Search organisations', action, onChoose, disabled }) {
  const [text, setText] = useState('')
  const q = useDebounced(text.trim())
  const found = useApi(q.length > 1 && `/organizations${query({ q, exclude: orgId })}`)
  return (
    <SearchBox label={label} value={text} onChange={setText} placeholder="Start typing a name…">
      {found.isError && <p className="message error">{found.error.message}</p>}
      {found.data && (
        <Results
          items={found.data} action={action} disabled={disabled} empty="No organisations found." onPick={(org) => { onChoose(org); setText('') }}
          label={(o) => <>{o.name}{o.city && <span className="muted small"> · {o.city}</span>}</>}
        />
      )}
    </SearchBox>
  )
}
