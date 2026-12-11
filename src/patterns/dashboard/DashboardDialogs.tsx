import { useId, useState, type ReactNode } from 'react'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { usedSlots } from '@/mocks/dashboards'
import { DASHBOARD_LIMIT, type CustomDashboard } from '@/mocks/data/dashboard'

/** Figma: "Text Field" / "Text Area Field" Size M as used in the dashboard modals (232:18890). */
export function FormField({
  label,
  required,
  optional,
  value,
  onChange,
  multiline,
  max,
  error,
  placeholder,
  autoFocus,
}: {
  label: string
  required?: boolean
  optional?: boolean
  value: string
  onChange: (v: string) => void
  multiline?: boolean
  max?: number
  error?: string
  placeholder?: string
  autoFocus?: boolean
}) {
  const id = useId()
  const cls = cn(
    'w-full rounded-[var(--input-radius)] border bg-inset px-3 text-sm text-fg outline-none transition-colors placeholder:text-fg-muted',
    'focus:border-line-focus',
    error ? 'border-error-solid' : 'border-line-control',
  )
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex items-center gap-1 text-sm font-medium">
        {label}
        {optional && <span className="font-medium"> (optional)</span>}
        {required && <span aria-hidden className="text-required">*</span>}
      </label>
      {multiline ? (
        <div className="relative">
          <textarea
            id={id}
            value={value}
            rows={3}
            placeholder={placeholder}
            onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
            className={cn(cls, 'resize-none py-3 pb-7')}
          />
          {max && <span className="absolute right-3 bottom-2 text-2xs text-fg-muted">{value.length}/{max}</span>}
        </div>
      ) : (
        <input
          id={id}
          value={value}
          autoFocus={autoFocus}
          data-autofocus={autoFocus || undefined}
          placeholder={placeholder}
          aria-invalid={!!error || undefined}
          onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
          className={cn(cls, 'h-10')}
        />
      )}
      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  )
}

export type DialogKind = 'rename' | 'duplicate' | 'archive' | 'delete'

/** Inline error under a modal body when the save fails (?save=error). */
function SaveError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="animate-enter mt-3 rounded-md border border-error-border bg-error-bg px-3 py-2 text-xs text-error">
      {message}
    </p>
  )
}

function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

const nameError = (name: string, list: CustomDashboard[], self?: string) => {
  const n = name.trim()
  if (!n) return 'Enter a dashboard name.'
  if (n.length > 60) return 'Use 60 characters or fewer.'
  if (list.some((d) => d.id !== self && !d.archived && d.name.toLowerCase() === n.toLowerCase())) return 'You already have a dashboard with this name.'
  return null
}

/**
 * Figma: AI Custom Dashboards modals (232:18890 …) — Rename, Duplicate (form, 500 wide),
 * Archive (warning) and Delete (destructive, red confirm) as confirm modals. Each validates,
 * shows Loading on the confirm button, keeps the modal open with an inline error if saving fails,
 * and reports success with a Toast.
 */
export function DashboardDialog({
  kind,
  dashboard,
  all,
  onClose,
  onDone,
}: {
  kind: DialogKind
  dashboard: CustomDashboard
  all: CustomDashboard[]
  onClose: () => void
  /** Called with the dashboard that now exists (duplicate → the copy; delete → null). */
  onDone: (result: CustomDashboard | null, kind: DialogKind) => void
}) {
  const toast = useToast()
  const s = useSubmit()
  const [name, setName] = useState(kind === 'duplicate' ? `Copy of ${dashboard.name}` : dashboard.name)
  const [touched, setTouched] = useState(false)
  const used = usedSlots(all)
  const err = touched ? nameError(name, all, kind === 'rename' ? dashboard.id : undefined) : null
  const n = dashboard.widgets.length

  const finish = (result: CustomDashboard | null, title: string, body: string) => {
    toast({ tone: 'success', title, body })
    onDone(result, kind)
  }

  if (kind === 'rename' || kind === 'duplicate') {
    const full = kind === 'duplicate' && used >= DASHBOARD_LIMIT
    const submit = async () => {
      setTouched(true)
      if (nameError(name, all, kind === 'rename' ? dashboard.id : undefined) || full) return
      if (kind === 'rename') {
        let out: CustomDashboard | null = null
        if (await s.run(async () => (out = await api.dashboards.rename(dashboard.id, name.trim()))))
          finish(out, 'Dashboard renamed', `It’s now called ${name.trim()}.`)
      } else {
        let out: CustomDashboard | null = null
        if (await s.run(async () => (out = await api.dashboards.duplicate(dashboard.id, name.trim()))))
          finish(out, 'Dashboard duplicated', `${name.trim()} is in your Dashboard switcher.`)
      }
    }
    return (
      <Modal
        title={kind === 'rename' ? 'Rename dashboard' : 'Duplicate dashboard'}
        description={kind === 'duplicate' ? `Creates a copy with the same widgets. ${used} of ${DASHBOARD_LIMIT} dashboards used.` : undefined}
        onClose={onClose}
        busy={s.busy}
        footer={
          <>
            <Button variant="secondary" onClick={onClose} disabled={s.busy}>
              Cancel
            </Button>
            <Button onClick={submit} loading={s.busy} disabled={full}>
              {kind === 'rename' ? 'Rename' : 'Duplicate'}
            </Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <FormField
            label={kind === 'rename' ? 'Dashboard name' : 'New dashboard name'}
            value={name}
            onChange={(v) => {
              setName(v)
              setTouched(true)
            }}
            error={err ?? undefined}
            autoFocus
            max={80}
          />
          {full && <p className="mt-3 text-xs text-[var(--tone-yellow-fg)]">You’ve reached 10 custom dashboards. Delete or archive one to duplicate.</p>}
          <SaveError message={s.error} />
        </form>
      </Modal>
    )
  }

  const destructive = kind === 'delete'
  const confirm = async () => {
    if (destructive) {
      if (await s.run(() => api.dashboards.remove(dashboard.id)))
        finish(null, 'Dashboard deleted', `${dashboard.name} was deleted. You’re back on the Default Dashboard.`)
    } else {
      let out: CustomDashboard | null = null
      if (await s.run(async () => (out = await api.dashboards.archive(dashboard.id))))
        finish(out, 'Dashboard archived', `${dashboard.name} is in AI Custom Dashboards › Archived.`)
    }
  }
  return (
    <Modal
      icon={Alert02Icon}
      tone={destructive ? 'destructive' : 'warning'}
      title={destructive ? `Delete “${dashboard.name}”?` : `Archive “${dashboard.name}”?`}
      description={
        destructive
          ? `Its ${n} widgets and settings are removed for everyone. This can’t be undone.`
          : 'It’s hidden from the switcher and frees a slot. You can restore it from AI Custom Dashboards › Archived.'
      }
      onClose={onClose}
      busy={s.busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={s.busy}>
            {destructive ? 'Keep dashboard' : 'Cancel'}
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={confirm} loading={s.busy}>
            {destructive ? 'Delete dashboard' : 'Archive'}
          </Button>
        </>
      }
    >
      {s.error ? <SaveError message={s.error} /> : null}
    </Modal>
  )
}

/** Shared state for the menus that open these dialogs. */
export function useDashboardDialog() {
  const [open, setOpen] = useState<{ kind: DialogKind; dashboard: CustomDashboard } | null>(null)
  return {
    open: (kind: DialogKind, dashboard: CustomDashboard) => setOpen({ kind, dashboard }),
    render: (all: CustomDashboard[], onDone: (r: CustomDashboard | null, kind: DialogKind, src: CustomDashboard) => void): ReactNode =>
      open && (
        <DashboardDialog
          kind={open.kind}
          dashboard={open.dashboard}
          all={all}
          onClose={() => setOpen(null)}
          onDone={(r, k) => {
            setOpen(null)
            onDone(r, k, open.dashboard)
          }}
        />
      ),
  }
}
