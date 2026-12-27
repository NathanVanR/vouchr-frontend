import { Input, PastDate, Select } from '../../components/form.jsx'
import { GENDER_LABELS } from '../../lib/labels.js'
import { birthFromId } from '../../lib/validation.js'

export const Gender = ({ form, label }) => <Select form={form} name="gender" label={label} empty="—" options={GENDER_LABELS} />

/** An ID number, which also fills in the date of birth when that is still empty (and asked for). */
export const IdNumber = ({ form, label, fillBirth = true }) => (
  <Input
    form={form} name="idNumber" label={label} inputMode="numeric" maxLength={13}
    onChange={(e) => {
      const idNumber = e.target.value
      form.set({ idNumber, dateOfBirth: form.values.dateOfBirth || (fillBirth ? birthFromId(idNumber.trim()) : '') })
    }}
  />
)

export const BirthDate = ({ form, label }) => <PastDate form={form} name="dateOfBirth" label={label} />
