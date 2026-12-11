import { Fragment, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Cancel01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { MatrixAction, MatrixRow, RoleScope } from '@/mocks/settings/users'

/**
 * Figma: "Pattern / Users / Permissions matrix" — Client (107:31192), MSSP (107:31910), Super (107:32358).
 * Read-only matrix of the managed roles (Admin, Responder, Analyst, Auditor) × View / Edit / Add / Delete.
 */
const ROLES = ['Admin', 'Responder', 'Analyst', 'Auditor']
const ACTIONS: MatrixAction[] = ['View', 'Edit', 'Add', 'Delete']
const scopeLabel: Record<RoleScope, string> = { client: 'Client', mssp: 'MSSP', super: 'Super User' }
const roleHelp: Record<string, string> = {
  Admin: 'Full access to every module, users and settings.',
  Responder: 'Investigates and responds; can invite users.',
  Analyst: 'Hunts and reviews detections; read-only settings.',
  Auditor: 'Read-only access for compliance reviews.',
}

export function PermissionsMatrix({ rows }: { rows: MatrixRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse text-xs">
        <caption className="sr-only">Permissions of the managed roles</caption>
        <thead>
          <tr>
            <td className="w-[220px] border-r border-line" />
            {ROLES.map((r) => (
              <th key={r} scope="colgroup" colSpan={4} className="border-r border-line px-4 pt-6 pb-4 font-normal last:border-r-0">
                <span className="block text-lg font-medium text-fg">{r}</span>
                <span className="mx-auto mt-2 block max-w-[220px] text-xs text-fg-muted">{roleHelp[r]}</span>
              </th>
            ))}
          </tr>
          <tr className="bg-[var(--table-head-bg)]">
            <td className="border-r border-line" />
            {ROLES.map((r) =>
              ACTIONS.map((a, i) => (
                <th
                  key={r + a}
                  scope="col"
                  className={cn('h-10 px-2 text-center text-xs font-medium', i === 3 && 'border-r border-line last:border-r-0')}
                >
                  <span className="sr-only">{r} · </span>
                  {a}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.module} className="h-[45px] border-t border-[var(--table-border)]">
              <th scope="row" className="border-r border-line px-4 text-left text-xs font-normal whitespace-nowrap text-fg">
                {row.module}
              </th>
              {ROLES.map((r) => (
                <Fragment key={r}>
                  {ACTIONS.map((a, i) => {
                    const on = row.access[r]?.includes(a)
                    return (
                      <td key={a} className={cn('text-center', i === 3 && 'border-r border-line last:border-r-0')}>
                        {on ? (
                          <span className="inline-grid size-5 place-items-center rounded-[var(--checkbox-radius)] bg-primary text-fg">
                            <Icon icon={Tick02Icon} size={14} strokeWidth={2} />
                            <span className="sr-only">Allowed</span>
                          </span>
                        ) : (
                          <span className="sr-only">Not allowed</span>
                        )}
                      </td>
                    )
                  })}
                </Fragment>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The matrix as a wide overlay ("Roles & Permissions [Client]"). Can open on top of the user form
 * modal: Esc closes only this layer.
 */
export function PermissionsMatrixModal({ scope, rows, onClose }: { scope: RoleScope; rows: MatrixRow[] | undefined; onClose: () => void }) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      closeRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      prev?.focus({ preventScroll: true })
    }
  }, [])
  return createPortal(
    <div className="fixed inset-0 z-[65] grid place-items-center p-6">
      <div className="animate-fade absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-pop relative flex max-h-full w-[1308px] max-w-full flex-col overflow-hidden rounded-xl border border-line-brand bg-raised shadow-overlay"
      >
        <header className="flex items-center gap-3 border-b border-line px-6 py-5">
          <h2 id={titleId} className="text-lg font-medium">
            Roles &amp; Permissions
          </h2>
          <Badge tone="gray">{scopeLabel[scope]}</Badge>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="ml-auto grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg"
          >
            <Icon icon={Cancel01Icon} size={20} />
          </button>
        </header>
        <div className="overflow-y-auto">
          {rows ? (
            <PermissionsMatrix rows={rows} />
          ) : (
            <div className="flex flex-col gap-3 p-6">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="skeleton h-6 rounded-sm" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
