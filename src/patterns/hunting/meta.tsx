import { useState, type ReactNode } from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { cn } from '@/lib/cn'
import type { HuntSeverity } from '@/mocks/investigate/huntingData'

export const severityLabel: Record<HuntSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  custom: 'Custom',
}
export const severityOptions = (['low', 'medium', 'custom', 'high', 'critical'] as HuntSeverity[]).map((v) => ({
  value: v,
  label: severityLabel[v],
}))

/** Figma: "Badge / Severity" (14:2406) — plus the blue "Custom" level hunts use (Badge Outline + Dot, blue). */
export function HuntSeverityBadge({ level, size = 28 }: { level: HuntSeverity; size?: 28 | 32 }) {
  if (level === 'custom')
    return (
      <Badge tone="blue" size={size} dot>
        Custom
      </Badge>
    )
  return <SeverityBadge level={level} size={size} />
}

/** Figma: "Badge" Outline + Dot — Published = green, Unpublished = gray. */
export function HuntStatusBadge({ status, size = 28 }: { status: string; size?: 24 | 28 | 32 }) {
  const tone = status === 'Published' || status === 'Active' ? 'green' : status === 'Open' || status === 'In progress' ? 'blue' : status === 'Pending' ? 'yellow' : 'gray'
  return (
    <Badge tone={tone} size={size} dot>
      <span className="text-sm">{status}</span>
    </Badge>
  )
}

/** "August 24, 2023 | 03:56:35 PM" */
export function fmtLong(iso: string) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
  return `${date} | ${time}`
}
/** "2023-08-30, 12:04 PM" */
export function fmtShort(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  const t = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}, ${t}`
}
/** "05.03.2024" */
export function fmtDots(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}
/** "30 Aug 2026" */
export function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/**
 * Figma: "Accordion / Content Row" (263:45834), Stacked layout — label above value.
 * Rendered as a <div> pair inside a <dl> grid (dt / dd).
 */
export function ContentRow({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className="text-xs font-medium text-fg-muted">{label}</dt>
      <dd className="min-h-5 text-sm break-words text-fg">{children ?? <span className="text-fg-disabled">No data</span>}</dd>
    </div>
  )
}

/**
 * Figma: "Accordion" section ("Section · Description", "Section · Details" …): card surface,
 * 1 px border, radius 12, header row (title + chevron) on ui/alpha-50 with a bottom border when open.
 */
export function Section({
  title,
  children,
  defaultOpen = true,
  open: controlled,
  onToggle,
  right,
  className,
  bodyClassName,
  collapsible = true,
}: {
  title: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  open?: boolean
  onToggle?: (open: boolean) => void
  right?: ReactNode
  className?: string
  bodyClassName?: string
  collapsible?: boolean
}) {
  const [inner, setInner] = useState(defaultOpen)
  const open = controlled ?? inner
  const toggle = () => {
    setInner(!open)
    onToggle?.(!open)
  }
  return (
    <section className={cn('overflow-hidden rounded-[var(--card-radius)] border border-line bg-card', className)}>
      <header className={cn('flex min-h-14 items-center gap-3 bg-alpha-50 px-4', open && 'border-b border-line')}>
        {collapsible ? (
          <button type="button" aria-expanded={open} onClick={toggle} className="flex flex-1 items-center gap-3 py-4 text-left text-sm font-bold">
            <span className="flex-1">{title}</span>
            {!right && <Icon icon={ArrowDown01Icon} size={20} className={cn('text-fg-secondary transition-transform', open && 'rotate-180')} />}
          </button>
        ) : (
          <h3 className="flex-1 py-4 text-sm font-bold">{title}</h3>
        )}
        {right}
        {collapsible && right && (
          <button type="button" aria-label={open ? 'Collapse' : 'Expand'} onClick={toggle} className="text-fg-secondary">
            <Icon icon={ArrowDown01Icon} size={20} className={cn('transition-transform', open && 'rotate-180')} />
          </button>
        )}
      </header>
      {open && <div className={cn('animate-fade p-4', bodyClassName)}>{children}</div>}
    </section>
  )
}

/** Rules summary grid: "[05] Sigma   [02] File Name" … */
export function RulesSummaryGrid({ summary }: { summary: Record<string, number> }) {
  const entries = Object.entries(summary)
  if (!entries.length) return <p className="text-sm text-fg-muted">No rules added yet.</p>
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
      {entries.map(([type, n]) => (
        <li key={type} className="text-sm font-medium">
          [{String(n).padStart(2, '0')}] {type === 'SIGMA' ? 'Sigma' : type === 'YARA' ? 'Yara' : type}
        </li>
      ))}
    </ul>
  )
}
