// The same rules as the backend (body.rs and people.rs), so a mistake shows before anything is sent.
import { todayIso } from './format.js'

const STREET_MESSAGE = 'Enter both a street number and a street name, for example 12 Mandela Way'

export const oneLine = (text) => text.trim().replace(/\s+/g, ' ')

/** What is wrong with a street address, or ''. It needs a number (12, 12A, 12-14) and a name (Mandela). Empty is fine. */
export function streetProblem(street) {
  const text = oneLine(street)
  if (!text) return ''
  const words = text.split(' ').map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
  const good = text.length <= 255 && /^[\p{L}\p{N} .,'’/#&()-]+$/u.test(text)
    && words.some((word) => /\p{Nd}/u.test(word)) && words.some((word) => /^\p{L}[\p{L}'’-]*\p{L}$/u.test(word))
  return good ? '' : STREET_MESSAGE
}

// ---- South African ID numbers: YYMMDD SSSS C A Z, where C is 0 or 1 and Z is a Luhn check digit ----

export function isIdNumber(id) {
  if (!/^\d{10}[01]\d{2}$/.test(id)) return false
  const real = (year) => new Date(Date.UTC(year, id.slice(2, 4) - 1, id.slice(4, 6))).toISOString().slice(5, 10) === `${id.slice(2, 4)}-${id.slice(4, 6)}`
  const digits = [...id].reverse().map((d, i) => d * (1 + (i % 2)))
  return (real(1900 + +id.slice(0, 2)) || real(2000 + +id.slice(0, 2))) && digits.reduce((sum, d) => sum + (d > 9 ? d - 9 : d), 0) % 10 === 0
}

/** The date of birth in a valid ID number ('' otherwise): the latest century that is not in the future. */
export function birthFromId(id) {
  if (!isIdNumber(id)) return ''
  const rest = `${id.slice(0, 2)}-${id.slice(2, 4)}-${id.slice(4, 6)}`
  return `20${rest}` > todayIso() ? `19${rest}` : `20${rest}`
}

/** What is wrong with an ID number and date of birth, or ''. Either may be empty. */
export function identityProblem(id, birth) {
  if (birth > todayIso()) return 'The date of birth cannot be in the future.'
  if (id && !isIdNumber(id)) return 'That is not a valid 13-digit South African ID number.'
  if (id && birth && birth.slice(2).replaceAll('-', '') !== id.slice(0, 6)) return 'The date of birth does not match the ID number.'
  return ''
}

/** 18 or older today. */
export function isAdult(birth) {
  const turns18 = `${+birth.slice(0, 4) + 18}${birth.slice(4)}`
  const now = new Date()
  return turns18 <= `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** A phone number in international form, e.g. +27821234567 (the phone input produces this). */
export const isValidPhone = (phone) => (phone.startsWith('+27') ? /^\+27\d{9}$/ : /^\+\d{8,15}$/).test(phone.trim())

/** What is wrong with the details typed in about a person, or ''. */
export const detailsProblem = ({ idNumber, dateOfBirth, streetAddress }) => identityProblem(idNumber.trim(), dateOfBirth) || streetProblem(streetAddress)

export const addressOf = ({ unitNumber, complexName, streetAddress, suburb, city, province }) => ({
  unitNumber: unitNumber.trim(), complexName: complexName.trim(), streetAddress: oneLine(streetAddress), suburb: suburb.trim(), city: city.trim(), province: province.trim(),
})
