import { InputField, SelectField, TextAreaField } from '@/components/forms/Fields'
import { countries, sectorOptions, severityOptions } from '@/mocks/investigate/huntBuilder'
import { Section } from './Section'

export interface HuntInfoValue {
  name: string
  severity: string
  description: string
  intel: { category: string; observed: string; origin: string; sectors: string }
}
export type HuntInfoErrors = Partial<Record<'name' | 'severity' | 'description' | 'origin' | 'sectors', string>>

export function validateHuntInfo(v: HuntInfoValue, intel: boolean): HuntInfoErrors {
  const e: HuntInfoErrors = {}
  if (!v.name.trim()) e.name = 'Hunt title is required.'
  else if (v.name.trim().length > 80) e.name = 'Keep the hunt title under 80 characters.'
  if (!v.severity) e.severity = 'Severity is required.'
  if (!v.description.trim()) e.description = 'Description is required.'
  if (intel) {
    if (!v.intel.origin) e.origin = 'Origin country is required.'
    if (!v.intel.sectors) e.sectors = 'Sector is required.'
  }
  return e
}

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }))

/**
 * Figma: "Pattern / Investigate / Hunt information form" (357:120684). Custom hunt: Hunt title, Severity,
 * Description. Threat Intelligence adds Category, Observed Countries, Origin Country and Sectors
 * (Severity + Observed Countries and Origin Country + Sectors side by side).
 */
export function HuntInformationForm({
  value,
  onChange,
  errors = {},
  intel,
  disabled,
}: {
  value: HuntInfoValue
  onChange: (v: HuntInfoValue) => void
  errors?: HuntInfoErrors
  intel?: boolean
  disabled?: boolean
}) {
  const set = <K extends keyof HuntInfoValue>(k: K, x: HuntInfoValue[K]) => onChange({ ...value, [k]: x })
  const setIntel = (k: keyof HuntInfoValue['intel'], x: string) => onChange({ ...value, intel: { ...value.intel, [k]: x } })
  const severity = (
    <SelectField
      label="Severity"
      required
      placeholder="Select from list"
      options={severityOptions}
      value={value.severity}
      onChange={(e) => set('severity', e.target.value)}
      error={errors.severity}
      disabled={disabled}
      className="[&_select]:h-12 [&_select]:text-base"
    />
  )
  return (
    <Section title="Hunt Information">
      <fieldset disabled={disabled} className="flex flex-col gap-4">
        <InputField
          label="Hunt title"
          required
          placeholder="Hunt name"
          value={value.name}
          onChange={(e) => set('name', e.target.value)}
          error={errors.name}
          className="[&_input]:h-12"
          autoFocus
        />
        {intel ? (
          <>
            <InputField label="Category" placeholder="Category" value={value.intel.category} onChange={(e) => setIntel('category', e.target.value)} className="[&_input]:h-12" />
            <div className="grid grid-cols-2 items-start gap-4">
              {severity}
              <SelectField
                label="Observed Countries"
                placeholder="Select from list"
                options={opts(countries)}
                value={value.intel.observed}
                onChange={(e) => setIntel('observed', e.target.value)}
                className="[&_select]:h-12 [&_select]:text-base"
              />
              <SelectField
                label="Origin Country"
                required
                placeholder="Select from list"
                options={opts(countries)}
                value={value.intel.origin}
                onChange={(e) => setIntel('origin', e.target.value)}
                error={errors.origin}
                className="[&_select]:h-12 [&_select]:text-base"
              />
              <SelectField
                label="Sectors"
                required
                placeholder="Select from list"
                options={opts(sectorOptions)}
                value={value.intel.sectors}
                onChange={(e) => setIntel('sectors', e.target.value)}
                error={errors.sectors}
                className="[&_select]:h-12 [&_select]:text-base"
              />
            </div>
          </>
        ) : (
          severity
        )}
        <TextAreaField
          label="Description"
          required
          placeholder="Description..."
          rows={2}
          value={value.description}
          onChange={(e) => set('description', e.target.value)}
          error={errors.description}
        />
      </fieldset>
    </Section>
  )
}
