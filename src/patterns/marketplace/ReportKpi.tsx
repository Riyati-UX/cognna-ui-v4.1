import type { ReactNode } from 'react'
import { ChartCard } from '@/components/charts/ChartCard'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { formatNumber } from '@/lib/format'

/**
 * Figma: "Chart / Card" with a centred Heading number + unit (VA report "Assessed Assets",
 * Gap report "Total controls"). Header can carry info + ⋯ menu.
 */
export function ReportKpi({
  title,
  value,
  unit,
  info,
  menu,
  index,
}: {
  title: string
  value: number
  unit: string
  info?: string
  menu?: ReactNode
  index?: number
}) {
  return (
    <ChartCard title={title} info={info} menu={menu} index={index} bodyClassName="items-center justify-center py-8">
      <p className="flex items-baseline gap-3">
        <AnimatedNumber value={value} format={(v) => formatNumber(Math.round(v))} className="text-4xl font-bold" />
        <span className="text-base font-medium text-fg-secondary">{unit}</span>
      </p>
    </ChartCard>
  )
}

/** Loading placeholder at the same height as ReportKpi. */
export function ReportKpiSkeleton({ title }: { title: string }) {
  return (
    <ChartCard title={title} bodyClassName="items-center justify-center py-8">
      <span className="skeleton h-9 w-48" />
    </ChartCard>
  )
}
