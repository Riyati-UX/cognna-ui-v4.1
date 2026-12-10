import { TrendingDown, TrendingUp } from 'lucide-react'
import { formatNumber } from '@/lib/format'
import type { Kpi } from '@/mocks/types'

/** Figma: "KPI Card" (2986:140441) / "Summary / Standard" (2920:1975). */
export function KpiCard({ kpi, goodWhenDown }: { kpi: Kpi; goodWhenDown?: boolean }) {
  const up = kpi.delta >= 0
  const good = goodWhenDown ? !up : up
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
      <span className="text-sm text-fg-muted">{kpi.label}</span>
      <span className="text-2xl font-bold">
        {formatNumber(kpi.value)}
        {kpi.unit && <span className="ml-1 text-sm font-normal text-fg-muted">{kpi.unit}</span>}
      </span>
      <span className="flex items-center gap-1 text-xs" style={{ color: good ? 'var(--tone-green-fg)' : 'var(--tone-red-fg)' }}>
        <Icon className="size-4" aria-hidden />
        {up ? '+' : ''}{kpi.delta}% <span className="text-fg-muted">vs last week</span>
      </span>
    </div>
  )
}

export function KpiCardSkeleton() {
  return <div className="h-[124px] animate-pulse rounded-2xl border border-line bg-card" aria-hidden />
}
