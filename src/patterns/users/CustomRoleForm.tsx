import { useId, useMemo, useState, type FormEvent } from 'react'
import {
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Copy01Icon,
  InformationCircleIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tooltip } from '@/components/ui/Tooltip'
import { InputField, SelectField, Switch, TextAreaField } from '@/components/forms/Fields'
import { cn } from '@/lib/cn'
import { FieldError, type PermissionGroup, type RoleRecord } from '@/mocks/settings/users'

/**
 * Figma: "Pattern / Users / Custom role form" — Add custom role (107:28226).
 * Card 1: Role name · Clone from (copies another role's permissions) · Role purpose.
 * Card 2: "Permissions list" — groups on the left (enabled count), the selected group on the right
 * with ‹ › to step through groups, a warning when some toggles are locked, numbered switches.
 * Card 3: Cancel · Save Custom Role.
 * Modes: new / edit (custom roles) and view (managed roles are read-only; offer "Clone role").
 */
export interface RoleDraft {
  name: string
  purpose: string
  permissions: string[]
}

export function CustomRoleForm({
  mode,
  role,
  groups,
  roles,
  initialCloneId,
  onSubmit,
  onCancel,
  onDirtyChange,
  onClone,
}: {
  mode: 'new' | 'edit' | 'view'
  role?: RoleRecord
  groups: PermissionGroup[]
  /** Roles the "Clone from" select offers. */
  roles: RoleRecord[]
  initialCloneId?: string
  onSubmit: (d: RoleDraft) => Promise<unknown>
  onCancel: () => void
  onDirtyChange?: (dirty: boolean) => void
  /** View mode: start a custom role from this managed role. */
  onClone?: () => void
}) {
  const readOnly = mode === 'view'
  const cloneSource = roles.find((r) => r.id === initialCloneId)
  const initial = useMemo<RoleDraft>(
    () => ({
      name: role?.name ?? (cloneSource ? `${cloneSource.name} copy` : ''),
      purpose: role?.purpose ?? '',
      permissions: role?.permissions ?? cloneSource?.permissions ?? [],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const [d, setD] = useState<RoleDraft>(initial)
  const [cloneId, setCloneId] = useState(initialCloneId ?? '')
  const [errors, setErrors] = useState<{ name?: string; permissions?: string }>({})
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [groupId, setGroupId] = useState(groups[0]?.id)
  const [q, setQ] = useState('')
  const formId = useId()

  const check = (x: RoleDraft) => {
    const e: typeof errors = {}
    if (!x.name.trim()) e.name = 'Enter a role name.'
    else if (x.name.trim().length < 3) e.name = 'Use at least 3 characters.'
    if (x.permissions.length === 0) e.permissions = 'Turn on at least one permission for this role.'
    return e
  }
  const update = (x: RoleDraft) => {
    setD(x)
    onDirtyChange?.(JSON.stringify({ ...x, permissions: [...x.permissions].sort() }) !== JSON.stringify({ ...initial, permissions: [...initial.permissions].sort() }))
    if (tried) setErrors(check(x))
  }

  const term = q.trim().toLowerCase()
  const visibleGroups = groups
    .map((g) => ({ ...g, permissions: term ? g.permissions.filter((p) => p.name.toLowerCase().includes(term) || g.name.toLowerCase().includes(term)) : g.permissions }))
    .filter((g) => g.permissions.length > 0)
  const current = visibleGroups.find((g) => g.id === groupId) ?? visibleGroups[0]
  const idx = current ? visibleGroups.indexOf(current) : -1
  const enabled = new Set(d.permissions)
  const toggle = (id: string, on: boolean) =>
    update({ ...d, permissions: on ? [...d.permissions, id] : d.permissions.filter((x) => x !== id) })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    const errs = check(d)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    setFailure(null)
    try {
      await onSubmit(d)
    } catch (err) {
      if (err instanceof FieldError) setErrors({ name: err.message })
      else setFailure((err as Error).message)
      setBusy(false)
    }
  }

  const title = mode === 'new' ? 'Add custom role' : mode === 'edit' ? `Edit ${role?.name ?? 'role'}` : (role?.name ?? 'Role')

  return (
    <form id={formId} onSubmit={submit} noValidate className="animate-enter flex flex-col gap-5">
      <Card className="!p-0">
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="text-base font-medium">{title}</h2>
          {role && <Badge tone={role.type === 'Managed' ? 'blue' : 'violet'}>{role.type}</Badge>}
          {readOnly && onClone && (
            <Button type="button" variant="secondary" size="sm" className="ml-auto" leftIcon={<Icon icon={Copy01Icon} size={16} />} onClick={onClone}>
              Clone role
            </Button>
          )}
        </header>
        <div className="flex flex-col gap-5 p-5">
          {readOnly && (
            <NotificationBanner tone="info" title="Managed roles are view-only">
              Cognna maintains this role and keeps its permissions up to date. Clone it to build a custom role you can change.
            </NotificationBanner>
          )}
          {failure && (
            <NotificationBanner tone="error" title="Couldn’t save the role">
              {failure}
            </NotificationBanner>
          )}
          <div className="grid grid-cols-2 gap-5">
            <InputField
              label="Role name"
              required={!readOnly}
              placeholder="Ex. Threat researcher"
              value={d.name}
              maxLength={40}
              onChange={(e) => update({ ...d, name: e.target.value })}
              error={errors.name}
              disabled={busy}
              readOnly={readOnly}
            />
            {mode === 'new' ? (
              <SelectField
                label="Clone from"
                placeholder="Build from scratch"
                options={roles.map((r) => ({ value: r.id, label: `${r.name}${r.type === 'Custom' ? ' (custom)' : ''}` }))}
                value={cloneId}
                onChange={(e) => {
                  setCloneId(e.target.value)
                  const src = roles.find((r) => r.id === e.target.value)
                  if (src) update({ ...d, permissions: [...src.permissions] })
                }}
                help={
                  <span className="inline-flex items-center gap-1">
                    <Icon icon={InformationCircleIcon} size={14} /> You can skip this if you want to build the role from scratch
                  </span>
                }
                disabled={busy}
              />
            ) : (
              <div className="flex flex-col gap-2 text-sm">
                <span className="font-medium">Created by</span>
                <span className="flex h-10 items-center text-fg-secondary">{role?.createdBy ?? 'Cognna (managed)'}</span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-5">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">Role Purpose</span>
              <span className="text-sm text-fg-muted">Say who this role is for and what they do. Admins see it when they assign roles.</span>
            </div>
            <TextAreaField
              aria-label="Role purpose"
              placeholder="Role purpose …"
              value={d.purpose}
              maxLength={200}
              rows={2}
              onChange={(e) => update({ ...d, purpose: e.target.value })}
              disabled={busy}
              readOnly={readOnly}
            />
          </div>
        </div>
      </Card>

      <Card className="!p-0">
        <header className="flex items-center gap-4 border-b border-line px-5 py-3">
          <h2 className="text-base font-medium">Permissions list</h2>
          <span className="text-xs text-fg-muted">
            {d.permissions.length} of {groups.reduce((n, g) => n + g.permissions.length, 0)} on
          </span>
          <label className="ml-auto flex h-10 w-72 items-center gap-2 text-fg-muted">
            <Icon icon={Search01Icon} size={18} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by permission name"
              aria-label="Search by permission name"
              className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted"
            />
            {q && (
              <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="hover:text-fg">
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            )}
          </label>
        </header>
        {errors.permissions && (
          <div className="px-5 pt-4">
            <NotificationBanner tone="error" title="No permissions selected">
              {errors.permissions}
            </NotificationBanner>
          </div>
        )}
        {groups.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-fg-muted">No permissions are available for your organization yet.</p>
        ) : visibleGroups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <p className="text-sm font-medium">No permissions match “{q}”</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => setQ('')}>
              Clear search
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-[minmax(0,455px)_1fr]">
            <ul className="border-r border-line" aria-label="Permission groups">
              {visibleGroups.map((g) => {
                const on = g.permissions.filter((p) => enabled.has(p.id)).length
                return (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => setGroupId(g.id)}
                      aria-current={g.id === current?.id || undefined}
                      className={cn(
                        'flex h-[45px] w-full items-center border-b border-line px-5 text-left text-xs font-medium transition-colors last:border-b-0',
                        g.id === current?.id ? 'bg-selected-wash text-fg' : 'hover:bg-hover-wash',
                      )}
                    >
                      {g.name} ({on})
                    </button>
                  </li>
                )
              })}
            </ul>
            {current && (
              <section aria-label={current.name} className="flex flex-col gap-4 px-5 py-4">
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    aria-label="Previous group"
                    disabled={idx <= 0}
                    onClick={() => setGroupId(visibleGroups[idx - 1].id)}
                    className="grid size-8 place-items-center rounded-md hover:bg-control-hover disabled:opacity-40"
                  >
                    <Icon icon={ArrowLeft01Icon} size={16} />
                  </button>
                  <h3 className="min-w-[200px] text-center text-sm font-medium">{current.name}</h3>
                  <button
                    type="button"
                    aria-label="Next group"
                    disabled={idx >= visibleGroups.length - 1}
                    onClick={() => setGroupId(visibleGroups[idx + 1].id)}
                    className="grid size-8 place-items-center rounded-md hover:bg-control-hover disabled:opacity-40"
                  >
                    <Icon icon={ArrowRight01Icon} size={16} />
                  </button>
                </div>
                {!readOnly && current.permissions.some((p) => p.locked) && (
                  <NotificationBanner tone="warning" title="Some permissions can’t be changed" icon={<Icon icon={Alert02Icon} size={20} className="shrink-0 text-[var(--tone-yellow-fg)]" />}>
                    Your role in this tenant doesn’t allow setting them, or the platform needs them for access to the interface.
                  </NotificationBanner>
                )}
                <ol key={current.id} className="flex flex-col">
                  {current.permissions.map((p, i) => {
                    const on = enabled.has(p.id)
                    const disabled = readOnly || busy || !!p.locked
                    return (
                      <li key={p.id} className="animate-enter stagger flex h-8 items-center gap-2" style={{ ['--i' as string]: i }}>
                        <span className={cn('flex flex-1 items-center gap-1 text-xs font-medium', p.locked && !readOnly && 'text-fg-disabled')}>
                          {i + 1}. {p.name}
                          {p.locked && p.hint && (
                            <Tooltip content={p.hint}>
                              {(a) => (
                                <span tabIndex={0} {...a} className="inline-flex text-fg-muted">
                                  <Icon icon={InformationCircleIcon} size={14} />
                                  <span className="sr-only">Why is this locked?</span>
                                </span>
                              )}
                            </Tooltip>
                          )}
                        </span>
                        <Switch checked={on} disabled={disabled} onChange={(v) => toggle(p.id, v)} label={<span className="sr-only">{p.name}</span>} />
                      </li>
                    )
                  })}
                </ol>
              </section>
            )}
          </div>
        )}
      </Card>

      <Card className="flex items-center justify-between !px-5 !py-4">
        <button type="button" onClick={onCancel} disabled={busy} className="flex items-center gap-2 px-3 text-sm font-medium text-link underline underline-offset-4 hover:text-fg disabled:opacity-50">
          {readOnly ? (
            <>
              <Icon icon={ArrowLeft01Icon} size={18} /> Back to roles
            </>
          ) : (
            <>
              <Icon icon={Cancel01Icon} size={18} /> Cancel
            </>
          )}
        </button>
        {!readOnly && (
          <Button type="submit" loading={busy}>
            {busy ? 'Saving…' : mode === 'new' ? 'Save Custom Role' : 'Save changes'}
          </Button>
        )}
      </Card>
    </form>
  )
}
