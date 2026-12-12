import type { ReactNode } from 'react'
import { DeltaBadge } from '@/components/charts/DeltaBadge'
import { cn } from '@/lib/cn'
import type { StreamKpi } from '@/mocks/discover/dataStream'
import { Sparkline } from './Sparkline'

/**
 * Figma: "Pattern / Data Stream / Overview" — header card (title, BETA badge, description,
 * primary CTA) over a row of four KPI cards with a trend line. Loading = KPI skeletons.
 * `OverviewCard` is also the shell of "Attack Surface Overview".
 */
export function OverviewCard({
  title,
  badge,
  description,
  action,
  children,
  className,
}: {
  title: string
  badge?: string
  description: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      aria-label={title}
      className={cn('overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50', className)}
    >
      <header
        className="flex items-center gap-4 border-b border-line px-6 py-4"
        style={{ background: 'linear-gradient(100deg, var(--tone-blue-bg), transparent 70%)' }}
      >
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="flex items-center gap-2 text-base font-medium">
            {title}
            {badge && <span className="rounded-md bg-fg px-1.5 py-0.5 text-2xs font-medium text-[var(--surface-page)] uppercase">{badge}</span>}
          </h1>
          <p className="text-sm text-fg-secondary">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

export function StreamKpis({ kpis }: { kpis?: StreamKpi[] }) {
  return (
    <div className="grid grid-cols-4 gap-6 p-6">
      {kpis
        ? kpis.map((k, i) => <KpiTile key={k.id} kpi={k} index={i} />)
        : Array.from({ length: 4 }, (_, i) => <KpiSkeleton key={i} label={['Total Data Flows', 'Active Flows', 'Error Flows', 'Total Ingested Data'][i]} />)}
    </div>
  )
}

const tileCls =
  'relative flex flex-col gap-3 overflow-hidden rounded-xl border border-[var(--tone-blue-border)] bg-alpha-50 p-4'

function KpiTile({ kpi, index }: { kpi: StreamKpi; index: number }) {
  const bad = kpi.id === 'errors'
  return (
    <div className={cn(tileCls, 'animate-enter stagger')} style={{ ['--i' as string]: index }}>
      <span className="text-xs text-fg-secondary">{kpi.label}</span>
      <span className="flex items-center gap-3">
        <span className="text-xl font-bold">{kpi.value}</span>
        {kpi.delta !== 0 && <DeltaBadge delta={kpi.delta} goodWhenDown={false} />}
      </span>
      <Sparkline values={kpi.trend} tone={bad ? 'red' : 'green'} width={288} height={20} wave />
      <span className="text-xs text-fg-muted">vs last session</span>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: 'linear-gradient(to right, transparent, var(--tone-blue-solid), transparent)' }} />
    </div>
  )
}

function KpiSkeleton({ label }: { label: string }) {
  return (
    <div className={tileCls} aria-busy>
      <span className="text-xs text-fg-secondary">{label}</span>
      <span className="skeleton h-7 w-28 rounded-md" />
      <span className="skeleton h-2.5 w-48 rounded-sm" />
    </div>
  )
}
