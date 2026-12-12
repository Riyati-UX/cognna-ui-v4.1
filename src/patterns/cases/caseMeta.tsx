import { withFlags } from '@/lib/url'
import type { ReactNode } from 'react'
import { ArrowDown01Icon, Cancel01Icon, CheckmarkCircle02Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { Icon } from '@/components/ui/Icon'
import { DropListPanel } from '@/components/ui/DropList'
import { cn } from '@/lib/cn'
import type { CaseRecord, CaseStatus, SlaBucket } from '@/mocks/respond/cases'
import type { Severity } from '@/mocks/types'
import { FloatingMenu } from './FloatingMenu'

/* ---------- labels ---------- */
export const statusMeta: Record<CaseStatus, { label: string; tone: Tone }> = {
  open: { label: 'Open', tone: 'blue' },
  in_progress: { label: 'In progress', tone: 'blue' },
  on_hold: { label: 'On Hold', tone: 'orange' },
  closed: { label: 'Closed', tone: 'gray' },
}
export const statusOrder: CaseStatus[] = ['open', 'in_progress', 'on_hold', 'closed']
export const severityLabel: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Informative' }
/** Severity list order in Figma [9.4]. */
export const severityOrder: Severity[] = ['low', 'info', 'medium', 'high', 'critical']

export const fmtDur = (min: number) => {
  const m = Math.max(0, Math.round(Math.abs(min)))
  const h = Math.floor(m / 60)
  if (h >= 24) return `${Math.floor(h / 24)}d ${String(h % 24).padStart(2, '0')}h ${String(m % 60).padStart(2, '0')}m`
  return `${h}h ${String(m % 60).padStart(2, '0')}m`
}
export const fmtDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(' at ', ' | ').replace(/, (\d{2}:)/, ' | $1')
    : '—'
export const fmtShort = (iso: string) => {
  const d = new Date(iso)
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`
}

export function slaBucket(c: CaseRecord): SlaBucket {
  const s = c.sla
  switch (s.kind) {
    case 'on_track':
      return 'On-Track'
    case 'near_breach':
      return 'Near-Breach'
    case 'breached':
    case 'closed_breached':
      return 'Breached'
    case 'not_tracked':
      return 'Not tracked'
    default:
      return (s.mttrMin ?? 0) > s.targetMin ? 'Breached' : 'Met'
  }
}
export const slaBuckets: SlaBucket[] = ['On-Track', 'Near-Breach', 'Breached', 'Met', 'Not tracked']

/** Figma: SLA cell badge in the Cases table ("1h 20m left", "BREACHED (−1h 25m)", "MET (1h 14m)"). */
export function SlaBadge({ c }: { c: CaseRecord }) {
  const s = c.sla
  const left = s.targetMin - s.elapsedMin
  const pill = (tone: Tone, icon: ReactNode, text: string) => (
    <span
      className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium whitespace-nowrap"
      style={{ color: `var(--tone-${tone}-fg)`, borderColor: `var(--tone-${tone}-border)`, background: `var(--tone-${tone}-bg)` }}
    >
      {icon}
      {text}
    </span>
  )
  const dot = <span className="size-1.5 rounded-full" style={{ background: 'var(--tone-green-solid)' }} />
  switch (s.kind) {
    case 'on_track':
      return pill('green', dot, `${fmtDur(left)} left`)
    case 'near_breach':
      return pill('orange', <SeverityIcon level="high" />, `${fmtDur(left)} left`)
    case 'breached':
      return pill('red', <SeverityIcon level="critical" />, `BREACHED (−${fmtDur(-left)})`)
    case 'closed_breached':
      return pill('red', <SeverityIcon level="critical" />, `BREACHED (${fmtDur(s.mttrMin ?? 0)})`)
    case 'not_tracked':
      return pill('gray', null, 'Not tracked')
    default: {
      const over = (s.mttrMin ?? 0) > s.targetMin
      return over
        ? pill('red', <SeverityIcon level="critical" />, `BREACHED (${fmtDur(s.mttrMin ?? 0)})`)
        : pill('green', <Icon icon={Tick02Icon} size={14} />, `MET (${fmtDur(s.mttrMin ?? 0)})`)
    }
  }
}

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const m = statusMeta[status]
  return (
    <Badge tone={m.tone} dot size={28}>
      {m.label}
    </Badge>
  )
}

/** Figma: Severity selector in the case header ("= Critical ▾") — opens Edit Case Severity [9.3]. */
export function SeveritySelector({ level, onClick, disabled }: { level: Severity; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Severity: ${severityLabel[level]}. Change severity`}
      className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-sm font-medium transition-[filter] hover:brightness-125 disabled:cursor-default"
      style={{ color: `var(--severity-${level}-${level === 'critical' ? 'solid' : 'fg'})`, borderColor: `var(--severity-${level}-border)` }}
    >
      <SeverityIcon level={level} />
      {severityLabel[level]}
      {!disabled && <Icon icon={ArrowDown01Icon} size={14} />}
    </button>
  )
}

/** Figma: Status selector + "Status" drop list [6.1] (OPEN / IN PROGRESS / ON HOLD / CLOSED). */
export function StatusSelector({ status, onPick, disabled }: { status: CaseStatus; onPick: (s: CaseStatus) => void; disabled?: boolean }) {
  const m = statusMeta[status]
  return (
    <FloatingMenu
      align="start"
      estimatedHeight={170}
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Status: ${m.label}. Change status`}
          className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-sm font-medium transition-[filter] hover:brightness-125"
          style={{ color: `var(--tone-${m.tone}-fg)`, borderColor: `var(--tone-${m.tone}-border)`, background: `var(--tone-${m.tone}-bg)` }}
        >
          <Icon icon={CheckmarkCircle02Icon} size={14} />
          {m.label}
          <Icon icon={ArrowDown01Icon} size={14} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={260} label="Status">
          {statusOrder.map((s) => (
            <OptionRow
              key={s}
              label={statusMeta[s].label.toUpperCase()}
              selected={s === status}
              onSelect={() => {
                close()
                if (s !== status) onPick(s)
              }}
            />
          ))}
        </DropListPanel>
      )}
    </FloatingMenu>
  )
}

/** Drop list / Item with the selected check (Date range, Severity list, Reason list …). */
export function OptionRow({ label, selected, onSelect, description, disabled }: { label: ReactNode; selected?: boolean; onSelect: () => void; description?: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      aria-current={selected || undefined}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex min-h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-[var(--dropdown-menu-item-px)] py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-line-focus disabled:cursor-not-allowed disabled:text-fg-disabled',
        selected ? 'bg-selected font-medium text-fg' : 'text-fg hover:bg-control-hover',
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{label}</span>
        {description && <span className="truncate text-xs text-fg-muted">{description}</span>}
      </span>
      {selected && <Icon icon={Tick02Icon} size={16} className="text-link" />}
    </button>
  )
}

/** Select Field (DS) that opens a Drop list panel instead of a native list — used where Figma draws the list. */
export function MenuSelect({
  value,
  options,
  onChange,
  placeholder = 'Select from list',
  error,
  disabled,
  label,
  id,
}: {
  value: string
  options: { value: string; label: string; description?: string }[]
  onChange: (v: string) => void
  placeholder?: string
  error?: boolean
  disabled?: boolean
  label: string
  id?: string
}) {
  const current = options.find((o) => o.value === value)
  return (
    <FloatingMenu
      align="start"
      matchWidth
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          id={id}
          type="button"
          onClick={toggle}
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`${label}: ${current?.label ?? placeholder}`}
          aria-invalid={error || undefined}
          className={cn(
            'flex h-12 w-full items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-4 text-left text-base transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-50',
            error ? 'border-error-solid' : open ? 'border-line-focus' : 'border-line-control hover:border-line-strong',
          )}
        >
          <span className={cn('flex-1 truncate', !current && 'text-fg-muted')}>{current?.label ?? placeholder}</span>
          <Icon icon={ArrowDown01Icon} size={18} className={cn('text-fg-secondary transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close, width }) => (
        <DropListPanel width={width} label={label} className="max-h-72 overflow-y-auto">
          {options.map((o) => (
            <OptionRow
              key={o.value}
              label={o.label}
              description={o.description}
              selected={o.value === value}
              onSelect={() => {
                onChange(o.value)
                close()
              }}
            />
          ))}
        </DropListPanel>
      )}
    </FloatingMenu>
  )
}

/** Initials avatar (24 / 32). */
export function Avatar({ initials, size = 24 }: { initials: string; size?: 24 | 32 }) {
  return (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-full border border-line-brand bg-[var(--tone-blue-bg)] font-medium text-[var(--tone-blue-fg)]', size === 24 ? 'size-6 text-2xs' : 'size-8 text-xs')}
    >
      {initials}
    </span>
  )
}
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/** Field label + value pair of the case record grid. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-xs font-medium text-fg-muted">{label}</span>
      <div className="text-sm text-fg">{children}</div>
    </div>
  )
}

/** Gray chip with optional remove (Threats / Tags). */
export function Chip({ children, onRemove, to, removeLabel }: { children: ReactNode; onRemove?: () => void; to?: ReactNode; removeLabel?: string }) {
  return (
    <span className="animate-pop inline-flex h-7 items-center gap-1.5 rounded-md bg-control px-2 text-sm font-medium text-fg-secondary">
      {to ?? children}
      {onRemove && (
        <button type="button" aria-label={removeLabel ?? 'Remove'} onClick={onRemove} className="text-fg-muted hover:text-fg">
          <Icon icon={Cancel01Icon} size={14} />
        </button>
      )}
    </span>
  )
}

/** Case-area params (drawer, filters, review flags) that must not follow a link to another page. */
export const caseOnlyParams = () => [
  ...['state', 'tabState', 'case', 'tab', 'kpi', 'sla', 'range', 'action', 'id', 'modal', 'threats', 'panel', 'ai', 'from', 'errors'],
  ...[...new URLSearchParams(window.location.search).keys()].filter((k) => k.startsWith('f_')),
]
/** `withFlags` for links out of a case view: keeps ?role= and the failure flags, drops the case-view state. */
export const caseHref = (to: string) => withFlags(to, caseOnlyParams())

/** Real CSV download for Export (list toolbar, row ⋯ › Export). */
export function downloadCasesCsv(name: string, rows: CaseRecord[]) {
  const head = ['Case ID', 'Status', 'Title', 'Severity', 'SLA', 'Organization', 'Created', 'Created by', 'Assigned to', 'Threats', 'Tags']
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const lines = rows.map((r) =>
    [r.id, statusMeta[r.status].label, r.title, r.severity, slaBucket(r), r.org, r.createdAt, r.createdBy, r.assignee ?? 'Unassigned', r.threats.join(' '), r.tags.join(' ')].map(esc).join(','),
  )
  const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
