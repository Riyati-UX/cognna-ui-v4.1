import { InputField, SelectField, TextAreaField } from '@/components/forms/Fields'
import { countryOptions as countries, sectorOptions as sectors } from '@/mocks/investigate/huntingData'
import { Section } from './meta'

export interface HuntInfo {
  name: string
  description: string
  category: string
  observedCountries: string
  originCountry: string
  sector: string
}
export type HuntInfoErrors = Partial<Record<keyof HuntInfo, string>>

/** Origin Country and Sector are required for Threat Intelligence hunts only (as in Add new hunt). */
export function validateHuntInfo(v: HuntInfo, intel = true): HuntInfoErrors {
  const e: HuntInfoErrors = {}
  if (!v.name.trim()) e.name = 'Hunt title is required.'
  if (intel && !v.originCountry) e.originCountry = 'Origin country is required.'
  if (intel && !v.sector) e.sector = 'Sector is required.'
  return e
}

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }))

/**
 * Figma: "Pattern / Investigate / Hunt information form" (357:124005) — "Section · Hunt Information":
 * Hunt title *, Description, Category, then Observed Countries · Origin Country * · Sector * in one row.
 */
export function HuntInformationForm({
  value,
  onChange,
  errors = {},
  disabled,
  intel = true,
}: {
  intel?: boolean
  value: HuntInfo
  onChange: (v: HuntInfo) => void
  errors?: HuntInfoErrors
  disabled?: boolean
}) {
  const set = (k: keyof HuntInfo) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value })
  return (
    <Section title="Hunt Information" collapsible={false}>
      <div className="flex flex-col gap-4">
        <InputField label="Hunt title" required value={value.name} onChange={set('name')} error={errors.name} placeholder="Hunt name" disabled={disabled} maxLength={120} />
        <TextAreaField label="Description" value={value.description} onChange={set('description')} placeholder="Description…" rows={2} disabled={disabled} />
        <InputField label="Category" value={value.category} onChange={set('category')} placeholder="Category" disabled={disabled} />
        <div className="grid grid-cols-3 gap-4">
          <SelectField label="Observed Countries" value={value.observedCountries} onChange={set('observedCountries')} options={opts(countries)} placeholder="Select from list" disabled={disabled} />
          <SelectField label="Origin Country" required={intel} value={value.originCountry} onChange={set('originCountry')} options={opts(countries)} placeholder="Select from list" error={errors.originCountry} disabled={disabled} />
          <SelectField label="Sector" required={intel} value={value.sector} onChange={set('sector')} options={opts(sectors)} placeholder="Select from list" error={errors.sector} disabled={disabled} />
        </div>
      </div>
    </Section>
  )
}
