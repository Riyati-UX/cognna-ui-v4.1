import { BookOpen01Icon, Briefcase01Icon, CheckmarkCircle02Icon, Loading03Icon, PauseIcon } from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { CaseRecord, CaseStatus } from '@/mocks/respond/cases'
import { fmtDur, slaBucket } from './caseMeta'

export type KpiFilter = 'all' | CaseStatus
export type SlaFilter = 'all' | 'Breached' | 'Near-Breach' | 'On-Track'

const kpis: { id: KpiFilter; label: string; caption?: string; icon: IconSvgElement; tone: string }[] = [
  { id: 'all', label: 'Total Cases', caption: 'All statuses', icon: Briefcase01Icon, tone: 'blue' },
  { id: 'on_hold', label: 'On Hold: Pending Customer Action', caption: 'MTTR completed', icon: PauseIcon, tone: 'orange' },
  { id: 'open', label: 'Open', icon: BookOpen01Icon, tone: 'cyan' },
  { id: 'in_progress', label: 'In Progress', icon: Loading03Icon, tone: 'yellow' },
  { id: 'closed', label: 'Closed', icon: CheckmarkCircle02Icon, tone: 'green' },
]

/**
 * Figma: KPI row of Case Management [1] — five KPI Cards; clicking one filters the list by status
 * ([1.3] KPI filter=Open). Loading = skeleton values, error = "—".
 */
export function CaseKpis({ rows, status, value, onChange }: { rows?: CaseRecord[]; status: 'loading' | 'error' | 'success'; value: KpiFilter; onChange: (k: KpiFilter) => void }) {
  const count = (k: KpiFilter) => (rows ?? []).filter((r) => k === 'all' || r.status === k).length
  return (
    <div className="grid grid-cols-5 gap-6" role="group" aria-label="Cases by status">
      {kpis.map((k, i) => {
        const on = value === k.id && k.id !== 'all'
        return (
          <button
            key={k.id}
            type="button"
            aria-pressed={on}
            disabled={status !== 'success'}
            onClick={() => onChange(on ? 'all' : k.id)}
            className={cn(
              'group lift animate-enter stagger relative flex h-[138px] flex-col gap-2 overflow-hidden rounded-xl border bg-alpha-50 p-4 text-left backdrop-blur-[6px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-line-focus disabled:cursor-default',
              on ? 'bg-[var(--surface-hover-wash)]' : 'border-[var(--tone-blue-border)] hover:bg-[var(--surface-hover-wash)]',
            )}
            style={{ ['--i' as string]: i, borderColor: on ? `var(--tone-${k.tone}-solid)` : undefined, boxShadow: on ? `0 0 18px var(--tone-${k.tone}-bg)` : undefined }}
          >
            <span className="flex w-full items-start gap-2">
              <span className="flex-1 text-sm text-fg-muted">{k.label}</span>
              <span className="grid size-7 place-items-center rounded-md" style={{ background: `var(--tone-${k.tone}-bg)`, color: `var(--tone-${k.tone}-fg)` }}>
                <Icon icon={k.icon} size={16} />
              </span>
            </span>
            {status === 'loading' ? (
              <span className="skeleton my-2 h-7 w-16 rounded-sm" />
            ) : status === 'error' ? (
              <span className="text-3xl font-bold">—</span>
            ) : (
              <AnimatedNumber value={count(k.id)} delay={150 + i * 60} className="text-3xl font-bold" />
            )}
            {k.caption && <span className="text-sm text-fg-muted">{status === 'error' ? 'Couldn’t load' : k.caption}</span>}
            <span aria-hidden className="absolute inset-x-[-1px] bottom-[-1px] h-0.5" style={{ background: `linear-gradient(to right, transparent, var(--tone-${k.tone}-solid), transparent)` }} />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Figma: SLA summary bar — SLA Compliance Rate, Avg MTTR (filtered cases) and the SLA pills
 * (All Cases / Breached / Near-Breach / On-Track with counts; [1.2] SLA filter=Breached).
 */
export function SlaSummary({ rows, filtered, status, value, onChange }: { rows?: CaseRecord[]; filtered?: CaseRecord[]; status: 'loading' | 'error' | 'success'; value: SlaFilter; onChange: (s: SlaFilter) => void }) {
  const all = rows ?? []
  const evaluated = all.filter((r) => slaBucket(r) === 'Met' || slaBucket(r) === 'Breached')
  const met = evaluated.filter((r) => slaBucket(r) === 'Met').length
  const rate = evaluated.length ? (met / evaluated.length) * 100 : 0
  const mttrs = (filtered ?? all).map((r) => r.sla.mttrMin).filter((m): m is number => !!m)
  const avg = mttrs.length ? mttrs.reduce((a, b) => a + b, 0) / mttrs.length : 0
  const pills: { id: SlaFilter; label: string }[] = [
    { id: 'all', label: 'All Cases' },
    { id: 'Breached', label: 'Breached' },
    { id: 'Near-Breach', label: 'Near-Breach' },
    { id: 'On-Track', label: 'On-Track' },
  ]
  const n = (id: SlaFilter) => (id === 'all' ? all.length : all.filter((r) => slaBucket(r) === id).length)
  return (
    <section aria-label="SLA performance" className="animate-enter flex items-center gap-6 rounded-xl border border-line bg-alpha-50 px-6 py-8">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-fg-secondary">SLA Compliance Rate</span>
        {status === 'loading' ? (
          <span className="skeleton h-8 w-48 rounded-sm" />
        ) : (
          <span className="flex items-baseline gap-2">
            <span className="text-2xl font-bold">{status === 'error' || !evaluated.length ? '—' : `${rate.toFixed(1)}%`}</span>
            {status === 'success' && <span className="text-sm text-fg-secondary">{evaluated.length ? `(${met} of ${evaluated.length} evaluated)` : '(No closed or breached cases yet)'}</span>}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 pl-4">
        <span className="text-sm text-fg-secondary">Avg MTTR</span>
        {status === 'loading' ? (
          <span className="skeleton h-8 w-40 rounded-sm" />
        ) : (
          <span className="flex items-baseline gap-2">
            <span className="text-2xl font-bold">{status === 'error' || !mttrs.length ? '—' : fmtDur(avg)}</span>
            {status === 'success' && <span className="text-sm text-fg-secondary">(Filtered cases)</span>}
          </span>
        )}
      </div>
      <div className="ml-auto flex gap-2" role="group" aria-label="Filter by SLA">
        {pills.map((p) => {
          const on = value === p.id
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              disabled={status !== 'success'}
              onClick={() => onChange(p.id)}
              className={cn(
                'inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-medium transition-colors disabled:opacity-50',
                on ? 'border-primary bg-primary text-fg' : 'border-line-brand bg-alpha-50 text-fg hover:bg-control-hover',
              )}
            >
              {p.label}
              <span className={cn('rounded-full px-1.5 py-0.5 text-2xs', on ? 'bg-[var(--tone-blue-bg)]' : 'bg-control')}>{status === 'success' ? `${n(p.id)}` : '–'}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
