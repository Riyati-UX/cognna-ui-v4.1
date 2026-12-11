import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useBlocker } from 'react-router-dom'
import {
  Alert02Icon,
  AlertCircleIcon,
  ArrowDown01Icon,
  Cancel01Icon,
  Mail01Icon,
} from '@hugeicons/core-free-icons'
import { FieldShell, InputField, SelectField, Switch, controlCls } from '@/components/forms/Fields'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import { sectors } from '@/mocks/data/organizations'
import {
  countries,
  phoneCodes,
  subscriptionPlans,
  type OrgInput,
} from '@/mocks/settings/organizations'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { OrgSensorsSection } from './OrgSensorsSection'

/**
 * Figma: "Pattern / Organizations / Form" — New Organization (MSSP 53:25763 · validation 53:26350 ·
 * filled 53:26959 · submitting 53:27542; Super User 63:66029) and Edit Organization (Super User 53:23616,
 * MSSP Admin 53:29340). Full page of section cards + a footer card (Cancel link · primary action).
 *
 * Sections per mode/role:
 *  - new · mssp:  Organization Information · Owner · Subscription Plan · Auto-onboarding · Features
 *  - new · super: Organization Information (+ Type) · Owner · Subscription Plan · Features
 *  - edit · super: Organization Information · Features · Sensors (OrgSensorsSection)
 *  - edit · mssp:  Organization Information · Owner · Features · Sensors
 * Validation runs on submit, then live. Unsaved changes: Cancel or leaving the route opens
 * "Discard changes?" (63:69465 / 63:70810 / 63:70108).
 */
export interface OrganizationFormProps {
  mode: 'new' | 'edit'
  role: 'super' | 'mssp'
  initial: OrgInput
  orgId?: string
  /** Resolve after navigating away; throw to stay on the form. */
  onSubmit: (input: OrgInput) => Promise<void>
  onCancel: () => void
}

type Errors = Partial<Record<'name' | 'sectors' | 'country' | 'firstName' | 'lastName' | 'email' | 'phone' | 'plan' | 'onboarding', string>>

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function OrganizationForm({ mode, role, initial, orgId, onSubmit, onCancel }: OrganizationFormProps) {
  const [v, setV] = useState<OrgInput>(initial)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const leaving = useRef(false)

  const isNew = mode === 'new'
  const showOwner = isNew || role === 'mssp'
  const showPlan = isNew
  const showOnboarding = isNew && role === 'mssp'
  const showType = isNew && role === 'super'
  const showSensors = !isNew && !!orgId

  const dirty = JSON.stringify(v) !== JSON.stringify(initial)

  const errors: Errors = {}
  if (!v.name.trim()) errors.name = 'Organization name is required.'
  if (v.sectors.length === 0) errors.sectors = 'Select at least one sector.'
  if (!v.country) errors.country = 'Select the headquarters country.'
  if (showOwner) {
    if (!v.owner.firstName.trim()) errors.firstName = 'First name is required.'
    if (!v.owner.lastName.trim()) errors.lastName = 'Last name is required.'
    if (!v.owner.email.trim()) errors.email = 'Email is required.'
    else if (!emailRe.test(v.owner.email.trim())) errors.email = 'Enter a valid email address, like name@company.com.'
    const digits = v.owner.phone.replace(/\D/g, '')
    if (!digits) errors.phone = 'Phone number is required.'
    else if (digits.length < 8 || digits.length > 12) errors.phone = 'Enter a valid phone number.'
  }
  if (showPlan && !v.plan) errors.plan = 'Choose a subscription plan.'
  if (showOnboarding && v.onboarding.enabled && !v.onboarding.detect && !v.onboarding.respond)
    errors.onboarding = 'You have to enable at least one option'
  const shown = (k: keyof Errors) => (tried || k === 'onboarding' ? errors[k] : undefined)

  /* ---------- unsaved changes guard ---------- */
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const set = <K extends keyof OrgInput>(k: K, val: OrgInput[K]) => setV((x) => ({ ...x, [k]: val }))
  const setOwner = (p: Partial<OrgInput['owner']>) => setV((x) => ({ ...x, owner: { ...x.owner, ...p } }))
  const setFeat = (p: Partial<OrgInput['features']>) => setV((x) => ({ ...x, features: { ...x.features, ...p } }))
  const setOnb = (p: Partial<OrgInput['onboarding']>) =>
    setV((x) => ({ ...x, onboarding: { ...x.onboarding, ...p } }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus(),
      )
      return
    }
    setBusy(true)
    leaving.current = true
    try {
      await onSubmit(v)
    } catch {
      leaving.current = false
      setBusy(false)
    }
  }

  const cancel = () => (dirty ? setDiscardOpen(true) : onCancel())
  const discardShown = discardOpen || blocker.state === 'blocked'
  const closeDiscard = () => {
    setDiscardOpen(false)
    if (blocker.state === 'blocked') blocker.reset()
  }
  const confirmDiscard = () => {
    leaving.current = true
    if (blocker.state === 'blocked') blocker.proceed()
    else onCancel()
    setDiscardOpen(false)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <fieldset disabled={busy} className="contents">
        <FormSection title="Organization Information">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5">
            <InputField
              label="Organization Name"
              required
              placeholder="Your organization Name"
              value={v.name}
              maxLength={120}
              onChange={(e) => set('name', e.target.value)}
              error={shown('name')}
            />
            <SectorsField value={v.sectors} onChange={(s) => set('sectors', s)} error={shown('sectors')} disabled={busy} />
            <SelectField
              label="Headquarters Country"
              required
              placeholder="Choose your organization headquarters country"
              options={countries.map((c) => ({ value: c, label: c }))}
              value={v.country}
              onChange={(e) => set('country', e.target.value)}
              error={shown('country')}
            />
            {showType && (
              <SelectField
                label="Organization Type"
                required
                options={[
                  { value: 'Client', label: 'Client' },
                  { value: 'MSSP', label: 'MSSP' },
                ]}
                value={v.type}
                onChange={(e) => set('type', e.target.value as OrgInput['type'])}
                help="MSSP organizations can manage their own client organizations."
              />
            )}
          </div>
        </FormSection>

        {showOwner && (
          <FormSection title="Organization Owner Information">
            <div className="grid grid-cols-2 gap-x-6 gap-y-5">
              <InputField
                label="First Name"
                required
                placeholder="Owner first name"
                value={v.owner.firstName}
                onChange={(e) => setOwner({ firstName: e.target.value })}
                error={shown('firstName')}
              />
              <InputField
                label="Last Name"
                required
                placeholder="Owner last name"
                value={v.owner.lastName}
                onChange={(e) => setOwner({ lastName: e.target.value })}
                error={shown('lastName')}
              />
              <InputField
                label="Email"
                required
                type="email"
                placeholder="Organization owner email"
                prefix={<Icon icon={Mail01Icon} size={20} />}
                value={v.owner.email}
                onChange={(e) => setOwner({ email: e.target.value })}
                error={shown('email')}
                help={isNew ? 'We’ll send the owner an invitation email.' : undefined}
              />
              <PhoneField
                code={v.owner.phoneCode}
                phone={v.owner.phone}
                onCode={(c) => setOwner({ phoneCode: c })}
                onPhone={(p) => setOwner({ phone: p })}
                error={shown('phone')}
              />
            </div>
          </FormSection>
        )}

        {showPlan && (
          <FormSection title="Subscription Plan">
            <div className="grid grid-cols-2 gap-6">
              <SelectField
                label="Subscription Plan"
                required
                placeholder="Choose your subscription plan"
                options={subscriptionPlans.map((p) => ({ value: p, label: p }))}
                value={v.plan}
                onChange={(e) => set('plan', e.target.value)}
                error={shown('plan')}
              />
            </div>
          </FormSection>
        )}

        {showOnboarding && (
          <FormSection title="Auto-onboarding">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-6">
                <Switch checked={v.onboarding.enabled} onChange={(on) => setOnb({ enabled: on })} label="Enable Auto-onboarding" />
                <div className={cn('flex items-center gap-6', !v.onboarding.enabled && 'pointer-events-none opacity-50')}>
                  <CheckboxField label="Detect Agent" checked={v.onboarding.detect} onChange={(c) => setOnb({ detect: c })} />
                  <CheckboxField label="Respond Agent" checked={v.onboarding.respond} onChange={(c) => setOnb({ respond: c })} />
                </div>
              </div>
              {shown('onboarding') && (
                <p role="alert" className="flex items-center gap-1 text-xs text-error">
                  <Icon icon={AlertCircleIcon} size={14} /> {errors.onboarding}
                </p>
              )}
            </div>
          </FormSection>
        )}

        <FormSection title="Organization Features">
          <div className="grid grid-cols-2 gap-y-4">
            <span className="text-base font-medium">Manage Files</span>
            <div className="flex items-center gap-6">
              <CheckboxField label="Delete" checked={v.features.filesDelete} onChange={(c) => setFeat({ filesDelete: c })} />
              <CheckboxField label="Download" checked={v.features.filesDownload} onChange={(c) => setFeat({ filesDownload: c })} />
            </div>
            <span className="text-base font-medium">Manage Logs</span>
            <div className="flex items-center gap-6">
              <CheckboxField label="View" checked={v.features.logsView} onChange={(c) => setFeat({ logsView: c })} />
            </div>
          </div>
        </FormSection>
      </fieldset>

      {showSensors && orgId && <OrgSensorsSection orgId={orgId} />}

      <div className="flex items-center justify-between rounded-[var(--card-radius)] border border-line bg-card px-6 py-5">
        <button
          type="button"
          onClick={cancel}
          disabled={busy}
          className="flex h-10 items-center gap-2 rounded-md px-4 text-base text-link underline underline-offset-4 hover:bg-control-hover disabled:opacity-50"
        >
          <Icon icon={Cancel01Icon} size={20} /> Cancel
        </button>
        <Button type="submit" size="lg" loading={busy} disabled={isNew && !dirty}>
          {busy ? (isNew ? 'Adding organization…' : 'Saving…') : isNew ? 'Add Organization' : 'Save Changes'}
        </Button>
      </div>

      {discardShown && (
        <Modal
          tone="warning"
          icon={Alert02Icon}
          title="Discard changes?"
          description="You have unsaved changes. If you leave this page now, they’ll be lost."
          onClose={closeDiscard}
          footer={
            <>
              <Button variant="secondary" className="whitespace-nowrap" onClick={closeDiscard}>
                Keep editing
              </Button>
              <Button variant="danger" className="whitespace-nowrap" onClick={confirmDiscard}>
                Discard changes
              </Button>
            </>
          }
        />
      )}
    </form>
  )
}

/** Section card: header row (title) over a padded body. */
export function FormSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[var(--card-radius)] border border-line bg-card">
      <header className="flex items-center gap-3 border-b border-line px-6 py-5">
        <h2 className="flex-1 text-base font-medium">{title}</h2>
        {action}
      </header>
      <div className="px-6 py-6">{children}</div>
    </section>
  )
}

/** Sector of Work: multi-select (chips in the control, search menu). */
function SectorsField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string[]
  onChange: (v: string[]) => void
  error?: string
  disabled?: boolean
}) {
  const id = 'org-sectors'
  return (
    <FieldShell id={id} label="Sector of Work" required error={error}>
      <Popover
        className="w-full"
        trigger={({ open, toggle }) => (
          <div
            className={cn(
              controlCls(error),
              'flex min-h-10 cursor-pointer items-center gap-2 py-1.5',
              open && 'border-line-focus',
            )}
          >
            <button
              id={id}
              type="button"
              onClick={toggle}
              disabled={disabled}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-invalid={!!error || undefined}
              data-invalid={!!error || undefined}
              className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-left outline-none"
            >
              {value.length === 0 && <span className="text-fg-muted">Select your sector of work</span>}
              {value.map((s) => (
                <span key={s} className="flex h-6 items-center gap-1 rounded-sm bg-[var(--tone-gray-bg)] px-2 text-xs font-medium">
                  {s}
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Remove ${s}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onChange(value.filter((x) => x !== s))
                    }}
                    className="grid size-4 place-items-center rounded-sm hover:bg-control-hover"
                  >
                    <Icon icon={Cancel01Icon} size={12} />
                  </span>
                </span>
              ))}
            </button>
            {value.length > 0 && (
              <button
                type="button"
                aria-label="Clear sectors"
                onClick={() => onChange([])}
                disabled={disabled}
                className="grid size-6 place-items-center rounded-sm text-fg-secondary hover:bg-control-hover"
              >
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            )}
            <Icon
              icon={ArrowDown01Icon}
              size={16}
              className={cn('shrink-0 text-fg-muted transition-transform', open && 'rotate-180')}
            />
          </div>
        )}
      >
        {() => (
          <MultiSelectMenu
            label="Sector of Work"
            width={320}
            options={sectors.map((s) => ({ value: s, label: s }))}
            value={value}
            onChange={onChange}
            search="Search"
          />
        )}
      </Popover>
    </FieldShell>
  )
}

/** Phone Number: country code select + number input in one control. */
function PhoneField({
  code,
  phone,
  onCode,
  onPhone,
  error,
}: {
  code: string
  phone: string
  onCode: (c: string) => void
  onPhone: (p: string) => void
  error?: string
}) {
  const id = 'org-owner-phone'
  return (
    <FieldShell id={id} label="Phone Number" required error={error}>
      <div className={cn(controlCls(error), 'flex h-10 items-center gap-2 !px-0 focus-within:border-line-focus')}>
        <div className="relative flex h-full items-center">
          <select
            aria-label="Country code"
            value={code}
            onChange={(e) => onCode(e.target.value)}
            className="h-full appearance-none bg-transparent pr-7 pl-3 text-sm outline-none"
          >
            {phoneCodes.map((p) => (
              <option key={p.code} value={p.code} className="bg-raised">
                {p.code} {p.country}
              </option>
            ))}
          </select>
          <Icon icon={ArrowDown01Icon} size={14} className="pointer-events-none absolute right-2 text-fg-muted" />
        </div>
        <span aria-hidden className="h-5 w-px bg-line-strong" />
        <input
          id={id}
          type="tel"
          inputMode="tel"
          placeholder="5 xxxx xxxx"
          value={phone}
          onChange={(e) => onPhone(e.target.value.replace(/[^\d\s]/g, ''))}
          aria-invalid={!!error || undefined}
          aria-required
          aria-describedby={error ? `${id}-help` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none placeholder:text-fg-muted"
        />
      </div>
    </FieldShell>
  )
}
