import { useState } from 'react'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { BarList } from '@/components/charts/BarList'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { ColumnChart } from '@/components/charts/ColumnChart'
import { DeltaBadge } from '@/components/charts/DeltaBadge'
import { DonutChart } from '@/components/charts/DonutChart'
import { LineChart } from '@/components/charts/LineChart'
import { MeterBar } from '@/components/charts/MeterBar'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { cn } from '@/lib/cn'
import type { Viz, WidgetData } from '@/mocks/data/dashboard'
import type { Severity } from '@/mocks/types'

const fmt = (v: number) => Math.round(v).toLocaleString('en-US')
const sevColor = (l: Severity) => `var(--severity-${l}-solid)`
const sevLabel = (l: Severity) => l[0].toUpperCase() + l.slice(1)

/** "3h 10m" / "1d 2h" → hours, so MTTR can be drawn as bars / donut. */
function toHours(s: string) {
  let h = 0
  for (const [, n, u] of s.matchAll(/(\d+)\s*([dhm])/g)) h += Number(n) * (u === 'd' ? 24 : u === 'h' ? 1 : 1 / 60)
  return Math.round(h * 10) / 10
}

/** Any widget as label/value rows (used when the user picks another visualization). */
export function normalize(d: WidgetData): { key: string; label: string; value: number; color: string }[] {
  const palette = (i: number) => `var(--chart-${(i % 8) + 1})`
  switch (d.kind) {
    case 'severity-stat':
      return d.rows.map((r) => ({ key: r.level, label: sevLabel(r.level), value: r.value, color: sevColor(r.level) }))
    case 'line':
      return d.labels.map((l, i) => ({ key: l, label: l, value: d.series[Math.round((i * (d.series.length - 1)) / (d.labels.length - 1))], color: palette(0) }))
    case 'bar-list':
      return d.rows.map((r, i) => ({ key: r.label, label: r.label, value: r.value, color: palette(i) }))
    case 'donut':
    case 'meter':
      return d.segments.map((s) => ({ key: s.key, label: s.label, value: s.value, color: s.color }))
    case 'stacked-column':
      return d.labels.map((l, i) => ({ key: l, label: l, value: d.values[i].reduce((a, b) => a + b, 0), color: palette(i) }))
    case 'mttr':
      return d.rows.map((r) => ({ key: r.level, label: sevLabel(r.level), value: toHours(r.value), color: sevColor(r.level) }))
    case 'stat':
      return [{ key: 'v', label: d.unit, value: d.value, color: palette(0) }]
  }
}

const nativeViz: Record<WidgetData['kind'], Viz> = {
  'severity-stat': 'kpi',
  line: 'line',
  'bar-list': 'bar',
  donut: 'donut',
  'stacked-column': 'bar',
  mttr: 'kpi',
  stat: 'kpi',
  meter: 'bar',
}

/**
 * Renders one dashboard widget body (inside a ChartCard) — the native Figma chart for its kind,
 * or the visualization picked in Widget settings (Bar / Line / Donut / Table / KPI).
 */
export function WidgetView({
  data,
  title,
  viz,
  animateKey,
  onSelectSeverity,
  compact,
}: {
  data: WidgetData
  title: string
  viz?: Viz
  animateKey?: unknown
  onSelectSeverity?: (level: Severity) => void
  /** Builder canvas: smaller charts. */
  compact?: boolean
}) {
  if (viz && viz !== nativeViz[data.kind]) return <Converted data={data} title={title} viz={viz} animateKey={animateKey} compact={compact} />
  return <Native data={data} title={title} animateKey={animateKey} onSelectSeverity={onSelectSeverity} compact={compact} />
}

function Native({
  data: d,
  title,
  animateKey,
  onSelectSeverity,
  compact,
}: {
  data: WidgetData
  title: string
  animateKey?: unknown
  onSelectSeverity?: (level: Severity) => void
  compact?: boolean
}) {
  const [active, setActive] = useState<string | null>(null)
  switch (d.kind) {
    case 'severity-stat':
      return (
        <div className="flex flex-1 items-center justify-between gap-6">
          <div className="flex flex-col gap-3">
            <p className="flex items-baseline gap-2">
              <AnimatedNumber value={d.total} format={fmt} className="text-[32px] leading-none font-medium tabular-nums" />
              <span className="text-base font-medium">{d.unit}</span>
            </p>
            <DeltaBadge delta={d.delta} period="last 7 days" />
          </div>
          <ul className={cn('flex w-[180px] flex-col', compact ? 'gap-2' : 'gap-5')} aria-label={`${title} by severity`}>
            {d.rows.map((r, i) => {
              const content = (
                <>
                  <SeverityBadge level={r.level} />
                  <AnimatedNumber value={r.value} format={fmt} delay={i * 80} className="text-sm font-medium tabular-nums" />
                </>
              )
              return (
                <li key={r.level} className="animate-enter stagger" style={{ ['--i' as string]: i + 2 }}>
                  {onSelectSeverity ? (
                    <button
                      type="button"
                      onClick={() => onSelectSeverity(r.level)}
                      aria-label={`${r.value} ${r.level} threats — view list`}
                      className="flex w-full items-center justify-between rounded-md p-1 transition-colors hover:bg-[var(--ui-control-wash)] focus-visible:outline-2 focus-visible:outline-line-focus"
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center justify-between p-1">{content}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )
    case 'line':
      return <LineChart labels={d.labels} series={d.series} previous={d.previous} max={d.max} name="Threats" previousName="Previous 7 days" height={compact ? 150 : 200} animateKey={animateKey} />
    case 'bar-list':
      return <BarList rows={d.rows} label={title} animateKey={animateKey} labelWidth={compact ? 120 : 148} />
    case 'donut':
      return (
        <div className="flex flex-1 items-center justify-between gap-6 px-2">
          <DonutChart
            data={d.segments}
            size={compact ? 150 : 180}
            label={title}
            active={active}
            onActiveChange={setActive}
            animateKey={animateKey}
            center={(() => {
              const seg = d.segments.find((s) => s.key === active)
              return (
                <span className="flex flex-col items-center">
                  <span className="text-2xl font-medium tabular-nums">{seg ? (seg.display ?? fmt(seg.value)) : d.total}</span>
                  <span className="text-xs text-fg-muted">{seg ? seg.label : d.unit}</span>
                </span>
              )
            })()}
          />
          <ChartLegend
            layout="vertical"
            className={compact ? 'w-[160px]' : undefined}
            items={d.segments.map((s) => ({ ...s, value: s.display ?? fmt(s.value) }))}
            active={active}
            onActiveChange={setActive}
          />
        </div>
      )
    case 'stacked-column':
      return <ColumnChart labels={d.labels} keys={d.keys} values={d.values} max={d.max} unit={d.unit} label={title} height={compact ? 150 : 184} animateKey={animateKey} />
    case 'mttr':
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-8">
          <div className="flex flex-col items-center gap-3">
            <p className="flex items-baseline gap-2">
              <span className="animate-pop text-[32px] leading-none font-medium">{d.overall}</span>
              <span className="text-base font-medium text-fg-muted">Overall</span>
            </p>
            <DeltaBadge delta={d.delta} period="last 7 days" />
          </div>
          <ul className="grid w-full grid-cols-4 gap-2">
            {d.rows.map((r, i) => (
              <li key={r.level} className="animate-enter stagger flex flex-col items-center gap-2" style={{ ['--i' as string]: i + 2 }}>
                <SeverityBadge level={r.level} />
                <span className="text-sm font-medium">{r.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'stat':
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <p className="flex items-baseline gap-2">
            <AnimatedNumber value={d.value} format={fmt} className="text-[40px] leading-none font-medium tabular-nums" />
            <span className="text-base font-medium">{d.unit}</span>
          </p>
          <DeltaBadge delta={d.delta} goodWhenDown={d.unit !== 'Assets' && d.unit !== 'TB'} period="last 7 days" />
        </div>
      )
    case 'meter':
      return (
        <div className="flex flex-1 flex-col justify-center gap-4">
          <MeterBar data={d.segments} label={title} animateKey={animateKey} />
          <ChartLegend items={d.segments} />
        </div>
      )
  }
}

function Converted({ data, title, viz, animateKey, compact }: { data: WidgetData; title: string; viz: Viz; animateKey?: unknown; compact?: boolean }) {
  const rows = normalize(data)
  const [active, setActive] = useState<string | null>(null)
  const total = rows.reduce((s, r) => s + r.value, 0)
  if (viz === 'bar') return <BarList rows={rows} label={title} animateKey={`${animateKey}-bar`} labelWidth={compact ? 110 : 148} />
  if (viz === 'line') {
    const max = Math.ceil((Math.max(...rows.map((r) => r.value), 1) * 1.25) / 10) * 10
    return <LineChart labels={rows.map((r) => r.label)} series={rows.map((r) => r.value)} max={max} name={title} height={compact ? 150 : 200} animateKey={`${animateKey}-line`} />
  }
  if (viz === 'donut')
    return (
      <div className="flex flex-1 items-center justify-between gap-6 px-2">
        <DonutChart
          data={rows}
          size={compact ? 150 : 180}
          label={title}
          active={active}
          onActiveChange={setActive}
          animateKey={`${animateKey}-donut`}
          center={
            <span className="flex flex-col items-center">
              <span className="text-2xl font-medium tabular-nums">{fmt(rows.find((r) => r.key === active)?.value ?? total)}</span>
              <span className="text-xs text-fg-muted">{rows.find((r) => r.key === active)?.label ?? 'Total'}</span>
            </span>
          }
        />
        <ChartLegend layout="vertical" className={compact ? 'w-[160px]' : undefined} items={rows.map((r) => ({ ...r, value: fmt(r.value) }))} active={active} onActiveChange={setActive} />
      </div>
    )
  if (viz === 'table')
    return (
      <div className="overflow-hidden rounded-xl border border-[var(--table-border)]">
        <table className="w-full text-left text-xs">
          <thead className="bg-inset text-fg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 text-right font-medium">Value</th>
              <th className="px-3 py-2 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.key} className="animate-enter stagger border-t border-[var(--table-border)]" style={{ ['--i' as string]: i }}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: r.color }} aria-hidden />
                    {r.label}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{fmt(r.value)}</td>
                <td className="px-3 py-2 text-right text-fg-muted tabular-nums">{total ? Math.round((r.value / total) * 100) : 0}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  // KPI
  const top = [...rows].sort((a, b) => b.value - a.value)[0]
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
      <AnimatedNumber value={total} format={fmt} className="text-[40px] leading-none font-medium tabular-nums" />
      <span className="text-sm text-fg-muted">Total · top: {top?.label}</span>
    </div>
  )
}
