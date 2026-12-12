import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AppleIcon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  CloudIcon,
  ComputerTerminal01Icon,
  CubeIcon,
  RouterIcon,
  SecurityBlockIcon,
  Shield01Icon,
  WindowsOldIcon,
} from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'
import type { Asset, AssetStatus, CoverageLevel, Criticality, OsFamily } from '@/mocks/discover/assets'

/* ---------- formatting ---------- */
const ord = (d: number) => (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th')
/** "Feb 14th, 2026 | 10:00:00 AM" (Figma date-time format). */
export function formatDateTime(isoStr: string | null) {
  if (!isoStr) return '—'
  const d = new Date(isoStr)
  const m = d.toLocaleString('en-US', { month: 'short' })
  const t = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  return `${m} ${d.getDate()}${ord(d.getDate())}, ${d.getFullYear()} | ${t}`
}
export function timeAgo(isoStr: string | null) {
  if (!isoStr) return 'N/A'
  const min = Math.max(1, Math.round((Date.parse('2026-12-12T09:00:00Z') - Date.parse(isoStr)) / 60_000))
  if (min < 60) return `${min} min ago`
  const h = Math.round(min / 60)
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`
}

/* ---------- criticality ---------- */
export const criticalityLabel: Record<Criticality, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
export const criticalities: Criticality[] = ['critical', 'high', 'medium', 'low']

/* ---------- OS ---------- */
const osIcons: Record<OsFamily, IconSvgElement> = {
  windows: WindowsOldIcon,
  macos: AppleIcon,
  linux: ComputerTerminal01Icon,
  network: RouterIcon,
  container: CubeIcon,
  cloud: CloudIcon,
}
export function OsLabel({ asset }: { asset: Pick<Asset, 'os' | 'osFamily'> }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-fg-secondary">
      <Icon icon={osIcons[asset.osFamily]} size={14} />
      {asset.os}
    </span>
  )
}

/* ---------- status / monitor / coverage ---------- */
export const statusTone: Record<AssetStatus, Tone> = { Active: 'green', Inactive: 'gray', Quarantined: 'yellow' }
export function AssetStatusBadge({ status, size = 28 }: { status: AssetStatus; size?: 24 | 28 | 32 }) {
  return (
    <Badge tone={statusTone[status]} dot size={size}>
      {status}
    </Badge>
  )
}

/** Monitor: Protected (green shield) / Unprotected (red, crossed shield). */
export function MonitorBadge({ protected: on, size = 28, solid }: { protected: boolean; size?: 24 | 28 | 32; solid?: boolean }) {
  if (solid)
    return (
      <span
        className={cn(
          'inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium',
          on ? 'bg-[var(--tone-green-solid)] text-[var(--surface-page)]' : 'bg-[var(--tone-red-solid)] text-fg',
        )}
      >
        <Icon icon={on ? Shield01Icon : SecurityBlockIcon} size={14} />
        {on ? 'Protected' : 'Unprotected'}
      </span>
    )
  return (
    <Badge tone={on ? 'green' : 'red'} size={size}>
      <Icon icon={on ? Shield01Icon : SecurityBlockIcon} size={16} />
      {on ? 'Protected' : 'Unprotected'}
    </Badge>
  )
}

export const coverageTone: Record<CoverageLevel, Tone> = { full: 'green', mid: 'yellow', low: 'orange', none: 'red' }
export const coverageLabel: Record<CoverageLevel, string> = {
  full: 'Full Coverage',
  mid: 'Mid Coverage',
  low: 'Low Coverage',
  none: 'No Coverage',
}
export function CoverageBadge({ level, size = 28 }: { level: CoverageLevel; size?: 24 | 28 | 32 }) {
  return (
    <Badge tone={coverageTone[level]} size={size}>
      {coverageLabel[level]}
    </Badge>
  )
}

/** Figma: "Coverage" cell — one bar per capability, filled bars in the coverage colour + "x/n". */
export function CoverageBars({ enabled, total, level }: { enabled: number; total: number; level: CoverageLevel }) {
  const color = level === 'none' ? 'var(--tone-gray-solid)' : `var(--tone-${coverageTone[level]}-solid)`
  return (
    <span className="flex items-center gap-2" aria-label={`Coverage ${enabled} of ${total}`}>
      <span className="flex h-4 items-stretch gap-[2px]" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <span
            key={i}
            className={cn('w-1 rounded-[1px]', i >= total && 'opacity-0')}
            style={{ background: i < enabled ? color : 'var(--tone-gray-bg)' }}
          />
        ))}
      </span>
      <span className="text-xs font-medium" style={{ color: level === 'none' ? `var(--tone-red-fg)` : color }}>
        {enabled}/{total}
      </span>
    </span>
  )
}

export function AgentStatusBadge({ enabled }: { enabled: boolean }) {
  return (
    <Badge tone={enabled ? 'green' : 'gray'} dot size={28}>
      {enabled ? 'Enabled' : 'Not Installed'}
    </Badge>
  )
}

export const enabledIcon = CheckmarkCircle02Icon
export const inactiveIcon = CancelCircleIcon

/* ---------- anchored overlay (portal, so table / panel overflow doesn't clip it) ---------- */
/**
 * Anchors a Drop list to its trigger in a portal. Opens below (flips above when short of room),
 * aligned to the trigger's start or end. Esc / outside click closes; focus returns to the trigger.
 */
export function Anchored({
  trigger,
  children,
  align = 'start',
  estimatedHeight = 260,
}: {
  trigger: (p: { open: boolean; toggle: () => void; ref: (el: HTMLElement | null) => void }) => ReactNode
  children: (p: { close: () => void }) => ReactNode
  align?: 'start' | 'end'
  estimatedHeight?: number
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<React.CSSProperties | null>(null)
  const btn = useRef<HTMLElement | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [refs] = useState(() => [btn, panel])
  const close = useCallback(() => {
    setOpen(false)
    btn.current?.focus({ preventScroll: true })
  }, [])
  useDismiss(open, refs, close)
  const setRef = useCallback((el: HTMLElement | null) => {
    btn.current = el
  }, [])

  useLayoutEffect(() => {
    if (!open || !btn.current) return
    const r = btn.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom > estimatedHeight + 8
    const x = align === 'start' ? { left: r.left } : { right: window.innerWidth - r.right }
    setPos(below ? { top: r.bottom + 4, ...x } : { bottom: window.innerHeight - r.top + 4, ...x })
    const onScroll = () => {
      const n = btn.current?.getBoundingClientRect()
      if (!n || Math.abs(n.top - r.top) > 2 || Math.abs(n.left - r.left) > 2) setOpen(false)
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open, align, estimatedHeight])

  return (
    <>
      {trigger({ open, toggle: () => setOpen((o) => !o), ref: setRef })}
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            className={cn('animate-pop fixed z-[65]', align === 'start' ? 'origin-top-left' : 'origin-top-right')}
            style={pos}
            onClick={(e) => e.stopPropagation()}
          >
            {children({ close: () => setOpen(false) })}
          </div>,
          document.body,
        )}
    </>
  )
}

/** Small square icon button (pencil / copy / link) used in cells and detail rows. */
export function IconButton({
  icon,
  label,
  onClick,
  className,
  size = 16,
  ref,
  disabled,
  expanded,
}: {
  icon: IconSvgElement
  label: string
  onClick?: (e: React.MouseEvent) => void
  className?: string
  size?: number
  ref?: (el: HTMLElement | null) => void
  disabled?: boolean
  expanded?: boolean
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(e)
      }}
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-sm text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg disabled:cursor-not-allowed disabled:opacity-40',
        expanded && 'bg-control-hover text-fg',
        className,
      )}
    >
      <Icon icon={icon} size={size} />
    </button>
  )
}

/** Tag chip ("Tag 01", "Duplicate ×"). */
export function TagChip({ label, onRemove, busy }: { label: string; onRemove?: () => void; busy?: boolean }) {
  return (
    <span className={cn('inline-flex h-8 items-center gap-1.5 rounded-md bg-control px-2 text-sm font-medium text-fg', busy && 'opacity-50')}>
      <span className="max-w-[160px] truncate">{label}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove tag ${label}`}
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="grid size-4 place-items-center text-fg-secondary hover:text-fg"
        >
          <Icon icon={CancelCircleIcon} size={0} className="hidden" />
          <span aria-hidden className="text-base leading-none">×</span>
        </button>
      )}
    </span>
  )
}
