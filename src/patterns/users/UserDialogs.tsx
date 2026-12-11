import { useId, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert02Icon,
  ArrowDown01Icon,
  InformationCircleIcon,
  Search01Icon,
  Tick02Icon,
  UserSwitchIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { FieldShell, controlCls } from '@/components/forms/Fields'
import { cn } from '@/lib/cn'
import type { ManagedUser } from '@/mocks/settings/users'

/**
 * Confirm modal for one user action (suspend / deactivate, activate, delete, resend / cancel invite).
 * Figma: Cancel invitation (198:30078), Delete (198:31968), Deactivate confirm (199:49575) +
 * submitting (199:51503), Suspend confirm (59:39077) + submitting (59:51654), Delete user (59:41553).
 * Cancel left, action right; busy while submitting; a failure shows inline and keeps the modal open.
 */
export function ConfirmUserAction({
  title,
  body,
  icon,
  tone = 'destructive',
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}: {
  title: string
  body: ReactNode
  icon: IconSvgElement
  tone?: 'default' | 'warning' | 'destructive'
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const run = async () => {
    setBusy(true)
    setFailure(null)
    try {
      await onConfirm()
    } catch (e) {
      setFailure((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal
      title={title}
      description={body}
      icon={icon}
      tone={tone}
      width={440}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'destructive' ? 'danger' : 'primary'} size="lg" loading={busy} onClick={run} data-autofocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {failure && (
        <NotificationBanner tone="error" title="That didn’t work" className="mb-2 text-left">
          {failure}
        </NotificationBanner>
      )}
    </Modal>
  )
}

/**
 * Owner flows: Transfer ownership (107:24392), Suspend owner → select new owner (60:51210,
 * validation 60:52580, selected 60:53803, submitting 60:55025), and Delete owner (same picker).
 * The organization always keeps an owner, so suspending or deleting the owner hands ownership
 * to an admin first.
 */
export function OwnerTransferModal({
  owner,
  candidates,
  mode,
  suspendLabel = 'Suspend',
  onSubmit,
  onClose,
}: {
  owner: ManagedUser
  candidates: ManagedUser[]
  mode: 'transfer' | 'suspend' | 'delete'
  /** "Suspend" (View Organization) or "Deactivate" (Manage Users). */
  suspendLabel?: string
  onSubmit: (newOwnerId: string) => Promise<unknown>
  onClose: () => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const copy = {
    transfer: {
      title: 'Transfer Ownership',
      body: 'You are about to transfer organization ownership to another user. Proceed?',
      action: 'Transfer Ownership',
      cancel: 'No, Discard',
    },
    suspend: {
      title: `${suspendLabel} the owner?`,
      body: `${owner.name} owns this organization. Choose a new owner for the organization before you ${suspendLabel.toLowerCase()} the current one.`,
      action: `${suspendLabel} and transfer ownership`,
      cancel: 'No, Keep it',
    },
    delete: {
      title: 'Delete the owner?',
      body: `${owner.name} owns this organization. Choose a new owner before you delete this user. This can’t be undone.`,
      action: 'Delete and transfer ownership',
      cancel: 'No, Keep it',
    },
  }[mode]

  const submit = async () => {
    if (!picked) {
      setError('Select the new owner to continue.')
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      await onSubmit(picked)
    } catch (e) {
      setFailure((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={copy.title}
      description={copy.body}
      icon={UserSwitchIcon}
      tone={mode === 'transfer' ? 'warning' : 'destructive'}
      width={440}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex flex-col gap-3">
          <Button size="lg" variant={mode === 'transfer' ? 'primary' : 'danger'} loading={busy} onClick={submit}>
            {copy.action}
          </Button>
          <Button size="lg" variant="secondary" onClick={onClose} disabled={busy}>
            {copy.cancel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 pt-2 pb-2 text-left">
        {failure && (
          <NotificationBanner tone="error" title="Ownership wasn’t transferred">
            {failure}
          </NotificationBanner>
        )}
        <OwnerPicker
          label={mode === 'transfer' ? 'New owner' : 'Select the new owner'}
          candidates={candidates}
          value={picked}
          onChange={(id) => {
            setPicked(id)
            setError(undefined)
          }}
          error={error}
          disabled={busy}
        />
      </div>
    </Modal>
  )
}

/** Searchable single select of eligible admins ("Search for a new owner"). The list opens inline. */
function OwnerPicker({
  label,
  candidates,
  value,
  onChange,
  error,
  disabled,
}: {
  label: string
  candidates: ManagedUser[]
  value: string | null
  onChange: (id: string) => void
  error?: string
  disabled?: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const selected = candidates.find((c) => c.id === value)
  const shown = candidates.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <FieldShell
      id={id}
      label={label}
      required
      error={error}
      help={
        <span className="inline-flex items-center gap-1">
          <Icon icon={InformationCircleIcon} size={14} /> Select one of the admins to be the new owner
        </span>
      }
    >
      <div className={cn(controlCls(error), 'flex h-10 items-center gap-2 focus-within:border-line-focus')}>
        <Icon icon={Search01Icon} size={18} className="shrink-0 text-fg-muted" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-invalid={!!error || undefined}
          aria-describedby={`${id}-help`}
          autoComplete="off"
          disabled={disabled}
          placeholder={selected ? selected.name : 'Search for a new owner'}
          value={open ? q : (selected?.name ?? '')}
          onClick={() => setOpen(true)}
          onKeyUp={(e) => e.key === 'ArrowDown' && setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.stopPropagation()
              setOpen(false)
            }
            if (e.key === 'Enter' && shown[0]) {
              e.preventDefault()
              onChange(shown[0].id)
              setOpen(false)
              setQ('')
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? 'Close list' : 'Open list'}
          onClick={() => setOpen((o) => !o)}
          disabled={disabled}
          className="text-fg-muted"
        >
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Admins"
          className="animate-enter max-h-48 overflow-y-auto rounded-[var(--popover-radius)] border border-line-brand bg-alpha-70 p-1"
        >
          {shown.length === 0 && (
            <li className="px-3 py-3 text-xs text-fg-muted">
              {candidates.length === 0 ? 'No active admins in this organization. Add or activate an admin first.' : `No admins match “${q}”.`}
            </li>
          )}
          {shown.map((c) => (
            <li key={c.id} role="option" aria-selected={c.id === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(c.id)
                  setOpen(false)
                  setQ('')
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[var(--dropdown-menu-item-radius)] px-3 py-2 text-left hover:bg-control-hover',
                  c.id === value && 'bg-selected-wash',
                )}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-xs font-medium">
                  {c.name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{c.name}</span>
                  <span className="truncate text-xs text-fg-muted">
                    {c.role} · {c.email}
                  </span>
                </span>
                {c.id === value && <Icon icon={Tick02Icon} size={16} className="text-success" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </FieldShell>
  )
}

/** Figma: "user limit reached" (107:24420). Upgrade Plan → Plan and Billing. */
export function UserLimitModal({ used, limit, onClose }: { used: number; limit: number; onClose: () => void }) {
  const navigate = useNavigate()
  return (
    <Modal
      title="User Limit Reached"
      description={`You’ve reached the maximum number of users allowed on your current plan (${used} of ${limit}). Upgrade your subscription to invite additional team members.`}
      icon={Alert02Icon}
      tone="warning"
      width={440}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3">
          <Button size="lg" onClick={() => navigate('/settings/billing' + window.location.search)} data-autofocus>
            Upgrade Plan
          </Button>
          <Button size="lg" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    />
  )
}
