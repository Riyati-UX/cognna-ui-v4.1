import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'
import type { ApiKey, KeyStatus } from '@/mocks/settings/apiAccessData'

/** Shared bits of the API patterns: status badge, permission tag, KPI card, row menu. */

const statusTone: Record<KeyStatus, { tone: Tone; label: string; dot: boolean }> = {
  active: { tone: 'green', label: 'Active', dot: true },
  expiring: { tone: 'orange', label: 'Expiring', dot: true },
  expired: { tone: 'gray', label: 'Expired', dot: false },
  revoked: { tone: 'red', label: 'Revoked', dot: true },
  deleted: { tone: 'gray', label: 'Deleted', dot: false },
}

export const keyStatusLabel = (s: KeyStatus) => statusTone[s].label

/** Figma: "Badge" Outline + Dot — key status (Active / Expiring · 8d / Expired / Revoked / Deleted). */
export function KeyStatusBadge({ status, days }: { status: KeyStatus; days?: number }) {
  const t = statusTone[status]
  return (
    <Badge tone={t.tone} dot={t.dot}>
      {t.label}
      {status === 'expiring' && days !== undefined && ` · ${Math.max(0, days)}d`}
    </Badge>
  )
}

/** Figma: "Badge" Outline 24 — scope tag; write scopes are violet, read scopes gray. */
export function PermissionTag({ id }: { id: string }) {
  const write = id.endsWith(':write')
  return (
    <span
      className="inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium whitespace-nowrap"
      style={{
        color: write ? 'var(--tone-violet-fg)' : 'var(--text-secondary)',
        borderColor: write ? 'var(--tone-violet-border)' : 'var(--border-strong)',
      }}
    >
      {id}
    </span>
  )
}

export type KpiTone = 'blue' | 'orange' | 'yellow' | 'green' | 'red'

/** Figma: "KPI Card" as used in "Pattern / API / Keys summary" (138:22365) — glass card + tone glow + bottom accent. */
export function ApiKpiCard({
  label,
  tone = 'blue',
  extra,
  children,
  className,
  index = 0,
}: {
  label: ReactNode
  tone?: KpiTone
  extra?: ReactNode
  children: ReactNode
  className?: string
  index?: number
}) {
  return (
    <div
      className={cn(
        'animate-enter stagger relative flex min-w-0 flex-col gap-2 rounded-xl border bg-alpha-50 p-4 backdrop-blur-[6px]',
        className,
      )}
      style={{ borderColor: `var(--tone-${tone}-border)`, ['--i' as string]: index }}
    >
      <div className="flex items-center gap-2">
        <span className="text-xs text-fg-muted">{label}</span>
        {extra}
      </div>
      {children}
      <span
        aria-hidden
        className="absolute inset-x-0 -bottom-px h-0.5 opacity-60"
        style={{ background: `linear-gradient(to right, transparent, var(--tone-${tone}-solid), transparent)` }}
      />
    </div>
  )
}

export function KpiValue({ value, unit }: { value: ReactNode; unit?: ReactNode }) {
  return (
    <p className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className="text-xl leading-8 font-bold">{value}</span>
      {unit && <span className="text-xs text-fg-muted">{unit}</span>}
    </p>
  )
}

/** Thin progress track (6 px) used in the KPI cards. */
export function Progress({ value, tone = 'blue', label }: { value: number; tone?: KpiTone; label: string }) {
  const pct = Math.max(0, Math.min(100, value * 100))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-control"
    >
      <div
        className="h-full origin-left rounded-full transition-[width] duration-700"
        style={{ width: `${pct}%`, background: tone === 'blue' ? 'var(--primary)' : `var(--tone-${tone}-solid)` }}
      />
    </div>
  )
}

export interface MenuAction {
  id: string
  label: string
  icon: IconSvgElement
  destructive?: boolean
}

/** "⋯" trigger + "Pattern / Menus / Row actions" panel, portalled so table overflow never clips it. */
export function RowMenuButton({
  actions,
  label,
  onAction,
  width = 220,
}: {
  actions: MenuAction[]
  label: string
  onAction: (id: string) => void
  width?: number
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  const [refs] = useState(() => [btn, menu])
  useDismiss(open, refs, close)

  useLayoutEffect(() => {
    if (!open || !btn.current) return
    const r = btn.current.getBoundingClientRect()
    const h = menu.current?.offsetHeight ?? 168
    const below = r.bottom + 4 + h < window.innerHeight
    setPos({ top: below ? r.bottom + 4 : r.top - 4 - h, left: Math.max(8, r.right - width) })
  }, [open, width])

  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open, close])

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className={cn(
          'grid size-10 place-items-center rounded-lg border border-[var(--tone-blue-solid)] text-fg transition-colors hover:bg-control-hover',
          open && 'bg-control-hover',
        )}
      >
        <Icon icon={MoreHorizontalIcon} size={20} />
      </button>
      {open &&
        createPortal(
          <div ref={menu} className="animate-pop fixed z-50" style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}>
            <DropListPanel width={width} label={label}>
              {actions.map((a) => (
                <DropListItem
                  key={a.id}
                  label={a.label}
                  icon={a.icon}
                  destructive={a.destructive}
                  onSelect={() => {
                    setOpen(false)
                    onAction(a.id)
                  }}
                />
              ))}
            </DropListPanel>
          </div>,
          document.body,
        )}
    </>
  )
}

/** Days from the mock "today" to a date. */
export function daysLeft(k: Pick<ApiKey, 'expiresAt'>, today = new Date('2026-12-11T10:00:00')) {
  return Math.ceil((new Date(k.expiresAt).getTime() - today.getTime()) / 864e5)
}

export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const fmtCompact = (n: number) =>
  n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)}K` : String(n)
