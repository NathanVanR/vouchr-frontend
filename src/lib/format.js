// Names and dates as people read them. Days are "YYYY-MM-DD" strings, so they compare as text; no date library is needed.
export const fullName = (p) => `${p.name} ${p.surname}`

export const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

const pad = (n) => String(n).padStart(2, '0')

/** A date as a "YYYY-MM-DD" day, in local time. */
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const today = () => isoDay(new Date())
/** The latest day allowed for something in the past; the server's day (UTC) decides. */
export const todayIso = () => new Date().toISOString().slice(0, 10)

/** "2026-11-19" -> "19/11/2026", '' for anything else. */
export const isoToDmy = (day) => (/^\d{4}-\d\d-\d\d/.test(day || '') ? day.slice(0, 10).split('-').reverse().join('/') : '')

export const formatDay = (day) => isoToDmy(day) || '—'
/** A moment as day/month/year (never the browser's own order), and with the time. */
export const formatDate = (iso) => (iso ? isoToDmy(isoDay(new Date(iso))) : '—')
export const formatDateTime = (iso) => (iso ? `${formatDate(iso)} ${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}` : '—')

/** When somebody last turned up for a service, or `never`. */
export const checkInLabel = (item, prefix, never) =>
  item.lastCheckedInAt ? `${prefix} ${formatDateTime(item.lastCheckedInAt)}${item.lastCheckedInByName ? ` (${item.lastCheckedInByName})` : ''}` : never

/** "19/11/2026" -> "2026-11-19", or '' unless it is a real date. */
export function dmyToIso(text) {
  const iso = /^\d\d\/\d\d\/\d{4}$/.test(text) ? text.split('/').reverse().join('-') : ''
  return iso && isoDay(parseDay(iso)) === iso ? iso : ''
}

/** Puts the slashes in while typing: 1911 -> 19/11, 19112026 -> 19/11/2026. */
export const maskDate = (raw) => raw.replace(/\D/g, '').slice(0, 8).replace(/^(\d\d)(\d{1,2})(\d*)$/, (_, d, m, y) => [d, m, y].filter(Boolean).join('/'))

/** A project's run, e.g. "01/12/2026 to 20/01/2027" or "From 01/12/2026"; '' when it has no dates. */
export function projectDates({ startsOn, endsOn }) {
  if (!startsOn) return ''
  return endsOn && endsOn !== startsOn ? `${formatDay(startsOn)} to ${formatDay(endsOn)}` : `From ${formatDay(startsOn)}`
}

// ---- the calendar ----

export const parseDay = (iso) => new Date(`${iso}T00:00:00`)
/** formatted by the browser in South African English: longDay('2026-12-05', { day: 'numeric', month: 'long' }) */
export const longDay = (iso, parts) => parseDay(iso).toLocaleDateString('en-ZA', parts)

export const coversDay = (event, iso) => event.startsOn <= iso && event.endsOn >= iso

/** The days shown for a month, Monday first, padded with days of the neighbouring months: [{ iso, inMonth, day }]. */
export function monthDays(year, month) {
  const start = 1 - ((new Date(year, month, 1).getDay() + 6) % 7)
  const weeks = Math.ceil((new Date(year, month + 1, 0).getDate() + 1 - start) / 7)
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(year, month, start + i)
    return { iso: isoDay(d), inMonth: d.getMonth() === month, day: d.getDate() }
  })
}

/** "5 Dec" or "5 to 7 Dec". */
export function eventDates({ startsOn, endsOn }) {
  const short = { day: 'numeric', month: 'short' }
  if (startsOn === endsOn) return longDay(startsOn, short)
  const sameMonth = parseDay(startsOn).getMonth() === parseDay(endsOn).getMonth()
  return `${longDay(startsOn, sameMonth ? { day: 'numeric' } : short)} to ${longDay(endsOn, short)}`
}
