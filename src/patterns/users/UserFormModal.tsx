import { useId, useState, type FormEvent } from 'react'
import { ArrowDown01Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { FieldShell, InputField, SelectField, controlCls } from '@/components/forms/Fields'
import { cn } from '@/lib/cn'
import { FieldError, OTHER_POSITION, type ManagedUser, type UserFormOptions, type UserInput } from '@/mocks/settings/users'

/**
 * Figma: "Pattern / Users / User form modal" — Add new user (107:24779 · 62:76218), Edit user
 * (107:25092 · 62:79207), Edit other position (107:25406), validation (199:46735), submitting
 * (199:47680 · 62:80440). Modal 540 wide, stacked footer (primary + "No, Cancel").
 * Organization shows only when the table isn't scoped to one organization and the role sees
 * several. Position "Other" reveals "Add position". Role help links to the permissions matrix.
 */
type Errors = Partial<Record<keyof UserInput | 'customPosition', string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(v: UserInput & { customPosition: string }, needOrg: boolean): Errors {
  const e: Errors = {}
  if (v.name.trim().length < 3) e.name = v.name.trim() ? 'Enter the full name (at least 3 characters).' : 'Enter the user’s full name.'
  if (!v.username.trim()) e.username = 'Enter a username.'
  else if (!/^[a-zA-Z0-9._-]{3,}$/.test(v.username.trim())) e.username = 'Use at least 3 letters, numbers, dots, dashes or underscores — no spaces.'
  if (!v.phone.trim()) e.phone = 'Enter a phone number.'
  else if (!/^\d{7,12}$/.test(v.phone.replace(/\s/g, ''))) e.phone = 'Enter 7–12 digits, without the country code.'
  if (!v.email.trim()) e.email = 'Enter an email address.'
  else if (!EMAIL.test(v.email.trim())) e.email = 'Enter a valid email, e.g. name@company.com.'
  if (needOrg && !v.orgId) e.orgId = 'Select an organization.'
  if (!v.position) e.position = 'Please select a position from the list.'
  else if (v.position === OTHER_POSITION && !v.customPosition.trim()) e.customPosition = 'Enter the position.'
  if (!v.role) e.role = 'Select a role.'
  return e
}

export function UserFormModal({
  user,
  options,
  showOrg,
  defaultOrgId,
  onClose,
  onSubmit,
  onViewMatrix,
}: {
  /** Edit when set, add otherwise. */
  user?: ManagedUser
  options: UserFormOptions
  showOrg: boolean
  defaultOrgId: string
  onClose: () => void
  onSubmit: (input: UserInput) => Promise<unknown>
  onViewMatrix: () => void
}) {
  const known = !user || options.positions.includes(user.position)
  const [v, setV] = useState({
    name: user?.name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    phoneCode: user?.phoneCode ?? options.dialCodes[0].value,
    phone: user?.phone ?? '',
    orgId: user?.orgId ?? (showOrg ? '' : defaultOrgId),
    position: user ? (known ? user.position : OTHER_POSITION) : '',
    customPosition: user && !known ? user.position : '',
    role: user?.role === 'Owner' ? 'Owner' : (user?.role ?? ''),
  })
  const [errors, setErrors] = useState<Errors>({})
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const formId = useId()

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    const next = { ...v, [k]: val }
    setV(next)
    if (tried) setErrors(validate(next, showOrg))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    const errs = validate(v, showOrg)
    setErrors(errs)
    if (Object.keys(errs).length) {
      setTimeout(() => document.querySelector<HTMLElement>(`#${CSS.escape(formId)} [aria-invalid="true"]`)?.focus(), 0)
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      await onSubmit({
        name: v.name,
        username: v.username.trim(),
        email: v.email.trim(),
        phoneCode: v.phoneCode,
        phone: v.phone.replace(/\s/g, ''),
        orgId: v.orgId,
        position: v.position === OTHER_POSITION ? v.customPosition.trim() : v.position,
        role: v.role,
      })
    } catch (err) {
      if (err instanceof FieldError) setErrors((x) => ({ ...x, [err.field]: err.message }))
      else setFailure((err as Error).message)
      setBusy(false)
    }
  }

  const roleOptions = [
    ...(v.role === 'Owner' ? [{ value: 'Owner', label: 'Owner' }] : []),
    ...options.roles.map((r) => ({ value: r.value, label: r.type === 'Custom' ? `${r.label} (custom)` : r.label })),
  ]

  return (
    <Modal
      title={user ? 'Edit user' : 'Add new user'}
      width={540}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button type="submit" form={formId} size="lg" loading={busy} className="w-full">
            {busy ? (user ? 'Saving…' : 'Adding…') : user ? 'Save changes' : 'Add'}
          </Button>
          <Button type="button" variant="secondary" size="lg" className="w-full" onClick={onClose} disabled={busy}>
            No, Cancel
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-5">
        {failure && (
          <NotificationBanner tone="error" title={user ? 'Couldn’t save the changes' : 'Couldn’t add the user'}>
            {failure}
          </NotificationBanner>
        )}
        <InputField
          label="Full name"
          required
          placeholder="Ex. Mohammed Khaled"
          value={v.name}
          onChange={(e) => set('name', e.target.value)}
          error={errors.name}
          autoComplete="name"
          disabled={busy}
        />
        <InputField
          label="Username"
          required
          placeholder="Ex. mohammedkhaled"
          value={v.username}
          onChange={(e) => set('username', e.target.value)}
          error={errors.username}
          autoComplete="username"
          disabled={busy}
        />
        <PhoneField
          id={`${formId}-phone`}
          code={v.phoneCode}
          phone={v.phone}
          codes={options.dialCodes}
          onCode={(c) => set('phoneCode', c)}
          onPhone={(p) => set('phone', p)}
          error={errors.phone}
          disabled={busy}
        />
        <InputField
          label="Email"
          required
          type="email"
          placeholder="name@company.com"
          value={v.email}
          onChange={(e) => set('email', e.target.value)}
          error={errors.email}
          autoComplete="email"
          disabled={busy}
        />
        {showOrg && (
          <SelectField
            label="Organization"
            required
            placeholder="Select an organization"
            options={options.organizations}
            value={v.orgId}
            onChange={(e) => set('orgId', e.target.value)}
            error={errors.orgId}
            disabled={busy}
          />
        )}
        <SelectField
          label="User Position"
          required
          placeholder="Select position"
          options={options.positions.map((p) => ({ value: p, label: p }))}
          value={v.position}
          onChange={(e) => set('position', e.target.value)}
          error={errors.position}
          help={v.position === OTHER_POSITION ? undefined : <HelpLine>Please select a position from the list</HelpLine>}
          disabled={busy}
        />
        {v.position === OTHER_POSITION && (
          <InputField
            className="animate-enter"
            label="Add position"
            required
            placeholder="Type the position"
            value={v.customPosition}
            onChange={(e) => set('customPosition', e.target.value)}
            error={errors.customPosition}
            help={<HelpLine>Please, enter the position if it’s not listed above.</HelpLine>}
            disabled={busy}
          />
        )}
        <SelectField
          label="User Role"
          required
          placeholder="Select a role"
          options={roleOptions}
          value={v.role}
          onChange={(e) => set('role', e.target.value)}
          error={errors.role}
          disabled={busy || v.role === 'Owner'}
          help={
            <>
              {v.role === 'Owner' ? 'Ownership changes through Transfer ownership. ' : 'Each role comes with its own set of permissions. '}
              <button type="button" onClick={onViewMatrix} className="text-link underline underline-offset-2 hover:text-fg">
                View Roles &amp; Permissions Matrix
              </button>
            </>
          }
        />
      </form>
    </Modal>
  )
}

function HelpLine({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon icon={InformationCircleIcon} size={14} /> {children}
    </span>
  )
}

/** "Text Field" with a country-code prefix select (SA +966 ▾ | number). */
function PhoneField({
  id,
  code,
  phone,
  codes,
  onCode,
  onPhone,
  error,
  disabled,
}: {
  id: string
  code: string
  phone: string
  codes: { value: string; label: string }[]
  onCode: (c: string) => void
  onPhone: (p: string) => void
  error?: string
  disabled?: boolean
}) {
  return (
    <FieldShell id={id} label="Phone No." required error={error}>
      <div className={cn(controlCls(error), 'flex h-10 items-center gap-0 px-0 focus-within:border-line-focus')}>
        <span className="relative flex h-full items-center">
          <select
            aria-label="Country code"
            value={code}
            onChange={(e) => onCode(e.target.value)}
            disabled={disabled}
            className="h-full appearance-none bg-transparent pr-7 pl-3 text-sm text-fg-secondary outline-none"
          >
            {codes.map((c) => (
              <option key={c.value} value={c.value} className="bg-raised text-fg">
                {c.label}
              </option>
            ))}
          </select>
          <Icon icon={ArrowDown01Icon} size={14} className="pointer-events-none absolute right-2 text-fg-muted" />
        </span>
        <span aria-hidden className="h-5 w-px bg-line-control" />
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Ex. 520215521"
          value={phone}
          onChange={(e) => onPhone(e.target.value)}
          disabled={disabled}
          aria-invalid={!!error || undefined}
          aria-required
          aria-describedby={error ? `${id}-help` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-fg outline-none placeholder:text-fg-muted"
        />
      </div>
    </FieldShell>
  )
}
