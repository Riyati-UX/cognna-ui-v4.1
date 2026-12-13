import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { DeltaBadge } from '@/components/charts/DeltaBadge'
import { DonutChart } from '@/components/charts/DonutChart'
import { MeterBar } from '@/components/charts/MeterBar'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { formatCompact } from '@/lib/motion'
import { useNavigate } from 'react-router-dom'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { dateRanges, kpiTargets, type DateRange, type HomeKpi, type KpiDetail } from '@/mocks/data/home'

/**
 * Figma: "Popover" (418:74301) Width M 360 + "Pattern / Home / KPI detail" (214:26432).
 * Opens beside its KPI card: Placement Right for the left column, Left for the right column,
 * arrow pointing at the card's centre. Non-modal dialog: focus moves to Close on open and back
 * to the card on close; Esc, Close or a click outside dismisses it.
 * Motion: pops in from the arrow side; inside, the stat counts up and the chart draws in.
 */
export function KpiDetailPopover({
  kpi,
  range,
  anchor,
  container,
  onClose,
}: {
  kpi: HomeKpi
  range: DateRange
  anchor: RefObject<HTMLButtonElement | null>
  container: RefObject<HTMLDivElement | null>
  onClose: () => void
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ top: number; arrow: number } | null>(null)
  const side = kpi.column === 'left' ? 'right' : 'left'
  const fetcher = useCallback(() => api.getKpiDetail(kpi.id, range), [kpi.id, range])
  const navigate = useNavigate()
  const go = () => {
    onClose()
    navigate(withFlags(kpiTargets[kpi.id]))
  }
  const q = useMockQuery(fetcher)
  const period = dateRanges.find((r) => r.id === range)!

  // Centre the bubble on the card, clamped to the KPI column (+ some overhang).
  useLayoutEffect(() => {
    const a = anchor.current
    const c = container.current
    const el = ref.current
    if (!a || !c || !el) return
    const place = () => {
      const ar = a.getBoundingClientRect()
      const cr = c.getBoundingClientRect()
      const h = el.offsetHeight
      const centre = ar.top - cr.top + ar.height / 2
      const top = Math.max(-20, Math.min(centre - h / 2, cr.height - h + 120))
      setPos({ top, arrow: centre - top })
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)
    return () => ro.disconnect()
  }, [anchor, container, q.status])

  // Focus management + dismissal.
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const trigger = anchor.current
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (ref.current?.contains(t) || trigger?.contains(t)) return
      onClose()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
      trigger?.focus({ preventScroll: true })
    }
  }, [anchor, onClose])

  return (
    <div
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      className={cn(
        'absolute z-40 flex items-center',
        side === 'right' ? 'left-[calc(100%+4px)] flex-row' : 'right-[calc(100%+4px)] flex-row-reverse',
      )}
      style={{ top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}
    >
      {/* Overlay / Arrow */}
      <span
        aria-hidden
        className={cn(
          'absolute z-[2] size-3 rotate-45 border-line-brand bg-[var(--ui-alpha-70)] backdrop-blur-[calc(var(--blur-md)/2)]',
          side === 'right' ? 'left-[2px] border-b border-l' : 'right-[2px] border-t border-r',
        )}
        style={{ top: (pos?.arrow ?? 0) - 6 }}
      />
      <div
        className={cn(
          'animate-pop relative flex w-[360px] flex-col gap-3 rounded-[var(--popover-radius)] p-4 shadow-popover',
          side === 'right' ? 'ml-2 origin-left' : 'mr-2 origin-right',
        )}
      >
        <span
          aria-hidden
          className="absolute inset-0 rounded-[var(--popover-radius)] border border-line-brand bg-[var(--ui-alpha-70)] backdrop-blur-[calc(var(--blur-md)/2)]"
        />
        <div className="relative flex items-center gap-2">
          <div className="flex flex-1 flex-col gap-1">
            <h2 id={titleId} className="text-base font-medium">
              {kpi.label}
            </h2>
            <span className="text-xs text-fg-muted">{period.label}</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${kpi.label} chart`}
            className="grid size-10 place-items-center rounded-md text-fg transition-colors hover:bg-control-hover"
          >
            <Icon icon={Cancel01Icon} size={20} />
          </button>
        </div>

        <div className="relative">
          {q.status === 'loading' && <DetailSkeleton />}
          {q.status === 'error' && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="text-sm font-medium">Couldn’t load this chart</span>
              <span className="text-xs text-fg-muted">{q.error.message}</span>
              <button type="button" onClick={q.refetch} className="h-10 rounded-md border border-primary px-4 text-sm font-medium hover:bg-control-hover">
                Retry
              </button>
            </div>
          )}
          {q.status === 'success' &&
            (q.data ? (
              <DetailBody detail={q.data} period={period.period} animateKey={range} onGo={go} />
            ) : (
              <p className="py-10 text-center text-sm text-fg-muted">No data in the {period.period} yet.</p>
            ))}
        </div>
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4 py-4" aria-busy aria-label="Loading chart">
      <span className="skeleton h-10 w-48" />
      <span className="skeleton h-5 w-32" />
      <span className="mt-4 size-[180px] rounded-full border-[25px] border-control" />
      <span className="skeleton h-4 w-full" />
    </div>
  )
}

function DetailBody({ detail, period, animateKey, onGo: go }: { detail: KpiDetail; period: string; animateKey: unknown; onGo: () => void }) {
  const [active, setActive] = useState<string | null>(null)
  const focused = detail.kind !== 'table' ? detail.segments.find((s) => s.key === active) : undefined
  return (
    <div className="flex flex-col gap-5">
      {/* Chart / Stat · Layout=Value */}
      <div className="flex flex-col items-center gap-4 py-2">
        <div className="flex items-baseline gap-2">
          <AnimatedNumber value={detail.total} className="text-4xl font-bold" />
          <span className="text-base font-medium text-fg-secondary">{detail.unit}</span>
        </div>
        <DeltaBadge delta={detail.delta} goodWhenDown={detail.goodWhenDown} period={period} />
      </div>

      {detail.kind === 'donut' && (
        <div className="flex flex-col gap-4">
          <div className="flex h-[224px] items-center justify-center">
            <DonutChart
              data={detail.segments}
              label={detail.unit}
              active={active}
              onActiveChange={setActive}
              animateKey={animateKey}
              center={
                <>
                  <span className="text-2xl font-bold tabular-nums">
                    {formatCompact(focused ? focused.value : detail.total)}
                  </span>
                  <span className="text-xs text-fg-muted">
                    {focused
                      ? `${focused.label} · ${Math.round((focused.value / detail.total) * 100)}%`
                      : detail.centerLabel}
                  </span>
                </>
              }
            />
          </div>
          <ChartLegend items={detail.segments} active={active} onActiveChange={setActive} />
        </div>
      )}

      {detail.kind === 'meter' && (
        <div className="flex flex-col gap-3">
          <MeterBar data={detail.segments} label={detail.unit} animateKey={animateKey} />
          <ChartLegend items={detail.segments} />
        </div>
      )}

      {detail.kind === 'table' && (
        <div className="overflow-hidden rounded-lg border border-line-brand bg-alpha-50">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-fg-secondary">
              <tr className="border-b border-line-brand">
                {detail.columns.map((c, i) => (
                  <th key={i} className={cn('h-10 px-4 font-normal', i === 2 && 'text-right')}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detail.rows.map((r, i) => (
                <tr
                  key={r.name}
                  className="animate-enter stagger transition-colors hover:bg-control-wash"
                  style={{ ['--i' as string]: i + 2 }}
                >
                  <td className="h-12 max-w-[110px] truncate px-4 text-xs" title={r.name}>
                    {r.name}
                  </td>
                  <td className="px-2">{r.severity && <SeverityBadge level={r.severity} />}</td>
                  <td className="px-4 text-right text-xs">{r.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line-brand px-4 py-2.5">
            <button type="button" onClick={go} className="text-xs font-medium text-link hover:underline">
              {detail.footer}
            </button>
          </div>
        </div>
      )}

      {detail.kind !== 'table' && (
        <div>
          <button type="button" onClick={go} className="h-10 rounded-md bg-primary px-4 text-sm font-medium transition-colors hover:bg-primary-hover">
            {detail.action}
          </button>
        </div>
      )}
    </div>
  )
}
