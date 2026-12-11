import { Fragment } from 'react'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { cn } from '@/lib/cn'
import type { ApiPermissionGroup } from '@/mocks/settings/apiAccessData'

/** Permissions that are on because another selected permission requires them. */
export function requiredBy(groups: ApiPermissionGroup[], selected: string[]) {
  const all = groups.flatMap((g) => g.permissions)
  const map = new Map<string, string>()
  all.filter((p) => selected.includes(p.id)).forEach((p) => p.requires?.forEach((r) => map.set(r, p.label)))
  return map
}

/** Adds required permissions so the saved set is always consistent. */
export function withRequired(groups: ApiPermissionGroup[], selected: string[]) {
  return [...new Set([...selected, ...requiredBy(groups, selected).keys()])]
}

/**
 * Figma: permission list of "Create API key · Step 2" (141:20973) and "Edit API key" (142:21280).
 * Group label (ALERTS …) + Checkbox Field with title, description and endpoints. A permission that another
 * one requires is checked and locked ("Required by Add case comments"). `original` shows a warning when
 * an existing permission is removed (Edit). `hidden` hides groups the org can't use (Organizations is MSSP-only).
 */
export function PermissionPicker({
  groups,
  value,
  onChange,
  original,
  hidden = [],
  error,
}: {
  groups: ApiPermissionGroup[]
  value: string[]
  onChange: (v: string[]) => void
  original?: string[]
  hidden?: string[]
  error?: string
}) {
  const req = requiredBy(groups, value)
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  return (
    <fieldset className="flex flex-col gap-4" aria-describedby={error ? 'perm-error' : undefined}>
      <legend className="sr-only">Permissions</legend>
      {groups
        .filter((g) => !hidden.includes(g.id))
        .map((g) => (
          <div key={g.id} className="flex flex-col gap-3">
            <p className="text-xs text-fg-muted uppercase">{g.label}</p>
            {g.permissions.map((p) => {
              const lockedBy = req.get(p.id)
              const checked = value.includes(p.id) || !!lockedBy
              const removed = original?.includes(p.id) && !checked
              return (
                <Fragment key={p.id}>
                  <label className={cn('flex items-start gap-3', lockedBy ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={checked}
                      disabled={!!lockedBy}
                      onChange={() => toggle(p.id)}
                    />
                    <Checkbox
                      checked={checked}
                      className="mt-0.5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus"
                    />
                    <span className="flex flex-col gap-1">
                      <span className="text-base font-medium">{p.label}</span>
                      <span className="text-sm text-fg-muted">
                        {lockedBy ? `Required by ${lockedBy} · ` : ''}
                        {p.description} <span className="text-fg-muted">{p.endpoints}</span>
                      </span>
                      {p.id === 'organizations:read' && hidden.length === 0 && (
                        <span className="flex items-center gap-1 text-xs text-fg-muted">
                          <Icon icon={InformationCircleIcon} size={14} /> MSSP organizations only.
                        </span>
                      )}
                    </span>
                  </label>
                  {removed && (
                    <NotificationBanner tone="warning" title={`Removing ${p.label}`} className="animate-pop">
                      Calls to {p.endpoints.split(' · ')[0]} from this key will get 403 errors as soon as you save.
                    </NotificationBanner>
                  )}
                </Fragment>
              )
            })}
          </div>
        ))}
      {error && (
        <p id="perm-error" role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
