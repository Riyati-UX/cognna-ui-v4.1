import { useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { Edit02Icon } from '@hugeicons/core-free-icons'
import { InputField, SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { countries, type BillingInfo } from '@/mocks/settings/billingData'
import { DiscardChangesModal } from './BillingModals'

const labels: [keyof BillingInfo, string][] = [
  ['firstName', 'First Name'],
  ['lastName', 'Last Name'],
  ['companyName', 'Company Name'],
  ['companyEmail', 'Company Email'],
  ['phone', 'Phone Number'],
  ['taxId', 'Tax ID / VAT Number'],
  ['country', 'Country'],
  ['city', 'City'],
  ['zip', 'ZIP / Postal Code'],
  ['address', 'Billing Address'],
]

/** Figma: "Billing / Billing info" (123:6874) — read view: 2-column label/value grid + Edit Information. */
export function BillingInfoView({ info, onEdit, canEdit = true }: { info: BillingInfo; onEdit: () => void; canEdit?: boolean }) {
  return (
    <section aria-labelledby="billing-info" className="animate-enter flex flex-col gap-6 rounded-2xl border border-line-brand bg-alpha-50 p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 id="billing-info" className="text-base font-medium">
          Billing Information
        </h2>
        {canEdit && (
          <Button variant="secondary" onClick={onEdit} leftIcon={<Icon icon={Edit02Icon} size={18} />}>
            Edit Information
          </Button>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-10 gap-y-5">
        {labels.map(([k, l]) => (
          <div key={k} className="flex flex-col gap-1">
            <dt className="text-xs text-fg-muted">{l}</dt>
            <dd className="text-sm">{info[k] || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function BillingInfoSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-10 gap-y-5 rounded-2xl border border-line bg-alpha-50 p-6" aria-hidden>
      {labels.map(([k]) => (
        <div key={k} className="flex flex-col gap-2">
          <span className="skeleton h-3 w-24 rounded-sm" />
          <span className="skeleton h-4 w-48 rounded-sm" />
        </div>
      ))}
    </div>
  )
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
type Errors = Partial<Record<keyof BillingInfo, string>>

export function validateBillingInfo(v: BillingInfo): Errors {
  const e: Errors = {}
  if (!v.firstName.trim()) e.firstName = 'First name is required.'
  if (!v.lastName.trim()) e.lastName = 'Last name is required.'
  if (!v.companyName.trim()) e.companyName = 'Company name is required.'
  if (!emailRe.test(v.companyEmail.trim())) e.companyEmail = 'Enter a valid email address, e.g. name@company.com.'
  if (v.phone && !/^\+?[\d\s()-]{7,}$/.test(v.phone)) e.phone = 'Enter a valid phone number, e.g. +966 11 520 2654.'
  if (!v.country) e.country = 'Select a country.'
  if (!v.city) e.city = 'Select a city.'
  if (!v.address.trim()) e.address = 'Billing address is required.'
  return e
}

/**
 * Figma: "Billing Info · Edit" (127:23050), "· Validation" (bs7), "· Saving".
 * Leaving with unsaved changes (Cancel or navigation) asks to discard — Figma "Discard changes".
 */
export function BillingInfoForm({
  initial,
  onCancel,
  onSave,
  showErrors = false,
}: {
  initial: BillingInfo
  onCancel: () => void
  onSave: (v: BillingInfo) => Promise<void>
  showErrors?: boolean
}) {
  const [v, setV] = useState(initial)
  const [submitted, setSubmitted] = useState(showErrors)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const dirty = JSON.stringify(v) !== JSON.stringify(initial)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !busy && currentLocation.pathname !== nextLocation.pathname)
  const errors = submitted ? validateBillingInfo(v) : {}
  const set = (k: keyof BillingInfo) => (e: { target: { value: string } }) =>
    setV((p) => ({ ...p, [k]: e.target.value, ...(k === 'country' ? { city: '' } : {}) }))

  const save = async () => {
    setSubmitted(true)
    if (Object.keys(validateBillingInfo(v)).length) return
    setBusy(true)
    setError(null)
    try {
      await onSave(v)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const field = (k: keyof BillingInfo, label: string, extra?: { required?: boolean; type?: string; placeholder?: string; className?: string }) => (
    <InputField
      label={label}
      required={extra?.required}
      optional={!extra?.required}
      type={extra?.type}
      placeholder={extra?.placeholder}
      className={extra?.className}
      value={v[k]}
      onChange={set(k)}
      disabled={busy}
      error={errors[k]}
    />
  )

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
      aria-labelledby="billing-edit"
      className="animate-enter flex flex-col gap-6 rounded-2xl border border-line-brand bg-alpha-50 p-6"
    >
      <h2 id="billing-edit" className="text-base font-medium">
        Edit Billing Information
      </h2>
      {error && (
        <NotificationBanner tone="error" title="Changes not saved">
          {error} Your edits are still here — try again.
        </NotificationBanner>
      )}
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        {field('firstName', 'First Name', { required: true })}
        {field('lastName', 'Last Name', { required: true })}
        {field('companyName', 'Company Name', { required: true })}
        {field('companyEmail', 'Company Email', { required: true, type: 'email', placeholder: 'name@company.com' })}
        {field('phone', 'Phone Number', { type: 'tel' })}
        {field('taxId', 'Tax ID / VAT Number')}
        <SelectField
          label="Country"
          required
          placeholder="Select country"
          value={v.country}
          onChange={set('country')}
          disabled={busy}
          error={errors.country}
          options={Object.keys(countries).map((c) => ({ value: c, label: c }))}
        />
        <SelectField
          label="City"
          required
          placeholder={v.country ? 'Select city' : 'Select a country first'}
          value={v.city}
          onChange={set('city')}
          disabled={busy || !v.country}
          error={errors.city}
          options={(countries[v.country] ?? []).map((c) => ({ value: c, label: c }))}
        />
        {field('zip', 'ZIP / Postal Code')}
        {field('address', 'Billing Address', { required: true })}
      </div>
      <div className="flex justify-end gap-3 border-t border-line pt-5">
        <Button type="button" variant="secondary" disabled={busy} onClick={() => (dirty ? setAskDiscard(true) : onCancel())}>
          Cancel
        </Button>
        <Button type="submit" loading={busy} disabled={submitted && Object.keys(errors).length > 0}>
          {busy ? 'Saving…' : 'Save Changes'}
        </Button>
      </div>
      {(askDiscard || blocker.state === 'blocked') && (
        <DiscardChangesModal
          onKeep={() => {
            setAskDiscard(false)
            if (blocker.state === 'blocked') blocker.reset()
          }}
          onDiscard={() => {
            setAskDiscard(false)
            if (blocker.state === 'blocked') blocker.proceed()
            else onCancel()
          }}
        />
      )}
    </form>
  )
}
