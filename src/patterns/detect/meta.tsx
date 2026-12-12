import { useState, type ReactNode } from 'react'
import { ArrowDown01Icon, Calendar03Icon, Cancel01Icon as Cancel, Copy01Icon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { threatStatusMeta, type ThreatStatus } from '@/mocks/detect/threatsData'
import type { Severity } from '@/mocks/types'

export { threatStatusMeta, severityLabel, threatTags, threatStatuses } from '@/mocks/detect/threatsData'

const dtf = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
const df = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
/** "26 Oct 2026, 04:30 PM" */
export const fmtTime = (iso: string) => dtf.format(new Date(iso)).replace(' am', ' AM').replace(' pm', ' PM')
/** "25 Nov 2025 16:06:06" */
export const fmtFull = (iso: string) => df.format(new Date(iso)).replace(',', '')

export const assetLink = (id: string) => withFlags(`/discover/assets/${id}`)
export const threatLink = (id: string, tab?: string) => withFlags(`/detect/threats/${id}${tab ? `/${tab}` : ''}`, ['state', 'threat', 'modal'])

/** Status = Outline + Dot (New / In progress blue, Resolved green, Ignored / Closed gray). */
export function ThreatStatusBadge({ status, size = 28 }: { status: ThreatStatus; size?: 24 | 28 | 32 }) {
  const m = threatStatusMeta[status]
  return (
    <Badge tone={m.tone} dot size={size}>
      {m.label}
    </Badge>
  )
}

/** Figma "Tags" chip (Duplicate ×). */
export function TagChip({ label, onRemove, size = 'sm' }: { label: string; onRemove?: () => void; size?: 'sm' | 'md' }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-md bg-control font-medium whitespace-nowrap text-fg', size === 'sm' ? 'h-7 px-2 text-xs' : 'h-8 px-2.5 text-sm')}>
      {label}
      {onRemove && (
        <button type="button" aria-label={`Remove tag ${label}`} onClick={onRemove} className="text-fg-secondary hover:text-fg">
          <Icon icon={Cancel} size={14} />
        </button>
      )}
    </span>
  )
}

/** Copy a value with the Figma toasts ("Copied · <label>" / "Copy failed"). */
export function useCopy() {
  const toast = useToast()
  return (label: string, value: string) => {
    const done = () => toast({ tone: 'success', title: `Copied · ${label}`, body: value.length > 60 ? `${value.slice(0, 60)}…` : value })
    const fail = () => toast({ tone: 'error', title: 'Copy failed', body: 'Your browser blocked the clipboard. Select the text and copy it manually.' })
    if (new URLSearchParams(window.location.search).get('copy') === 'error' || !navigator.clipboard) return fail()
    navigator.clipboard.writeText(value).then(done, done)
  }
}

export function CopyButton({ label, value, className }: { label: string; value: string; className?: string }) {
  const copy = useCopy()
  return (
    <button type="button" aria-label={`Copy ${label}`} onClick={(e) => (e.stopPropagation(), copy(label, value))} className={cn('grid size-6 shrink-0 place-items-center rounded-sm text-fg-secondary hover:bg-control-hover hover:text-fg', className)}>
      <Icon icon={Copy01Icon} size={16} />
    </button>
  )
}

/** Figma "Section · …" (2918:3156 header + content slot): collapsible card used on the threat page and panel. */
export function Section({
  title,
  icon,
  extra,
  children,
  defaultOpen = true,
  className,
  bodyClassName,
}: {
  title: ReactNode
  icon?: ReactNode
  extra?: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
  bodyClassName?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={cn('animate-enter overflow-hidden rounded-2xl border border-line-brand bg-alpha-50', className)}>
      <header className={cn('flex min-h-14 items-center gap-3 bg-[var(--ui-bubble-outline-hover)] px-4', open && 'border-b border-line-brand')}>
        {icon}
        <h2 className="flex-1 text-sm font-medium">{title}</h2>
        {extra}
        <button type="button" aria-expanded={open} aria-label={open ? `Collapse ${typeof title === 'string' ? title : ''}` : `Expand ${typeof title === 'string' ? title : ''}`} onClick={() => setOpen((o) => !o)} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
          <Icon icon={ArrowDown01Icon} size={18} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      </header>
      {open && <div className={cn('p-4', bodyClassName)}>{children}</div>}
    </section>
  )
}

/** "Accordion / Content Row": label column 156 + value. */
export function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[156px_1fr] items-start gap-4 py-2 text-sm">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="min-w-0 break-words text-fg">{children}</dd>
    </div>
  )
}

/** Renders one alert field value (date with calendar icon, host link, severity badge). */
export function FieldValue({ kind, value, hostId, copy }: { kind?: string; value: string; hostId?: string; copy?: string }) {
  const body =
    kind === 'date' ? (
      <span className="inline-flex items-center gap-2">
        <Icon icon={Calendar03Icon} size={16} className="text-fg-secondary" />
        {fmtFull(value)}
      </span>
    ) : kind === 'severity' ? (
      <SeverityBadge level={value as Severity} />
    ) : kind === 'host' && hostId ? (
      <Link to={assetLink(hostId)} className="inline-flex items-center gap-1.5 font-medium text-link hover:underline">
        {value}
        <Icon icon={LinkSquare02Icon} size={16} />
      </Link>
    ) : kind === 'mono' ? (
      <span className="font-mono text-[13px]">{value}</span>
    ) : (
      value
    )
  return (
    <span className="inline-flex items-center gap-2">
      {body}
      {copy && <CopyButton label={copy} value={kind === 'date' ? fmtFull(value) : value} />}
    </span>
  )
}
