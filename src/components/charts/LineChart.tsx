import { useId, useMemo, useState } from 'react'
import { ArrowDown02Icon, ArrowUp02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { useDrawIn } from '@/lib/motion'

/**
 * Figma: "Chart / Line" (418:93966) Type=Line — Axis Y (40 px) + Plot (Chart / Grid + Series 1 solid
 * chart/1 + Series 2 dashed chart/8 6/4) + Axis X. Plot height 200.
 * Hover state: ui/foreground-wash band + crosshair + marker + Tooltip (value + change vs previous).
 * Keyboard: the plot is focusable; ←/→ move the hovered point. Screen readers get a summary.
 * Motion: lines draw left → right (stroke-dashoffset), the previous-period line fades in after.
 */
export function LineChart({
  labels,
  series,
  previous,
  max,
  name = 'Threats',
  previousName = 'Previous 7 days',
  height = 200,
  animateKey,
}: {
  labels: string[]
  series: number[]
  previous?: number[]
  max: number
  name?: string
  previousName?: string
  height?: number
  animateKey?: unknown
}) {
  const gid = useId()
  const W = 1000
  const H = height
  const inset = 8
  const p = useDrawIn(1400, 200, animateKey)
  const [hover, setHover] = useState<number | null>(null)

  const pts = (vals: number[]) =>
    vals.map((v, i) => [(i / (vals.length - 1)) * W, inset + (1 - v / max) * (H - inset * 2)] as const)
  const main = useMemo(() => pts(series), [series, max, H]) // eslint-disable-line react-hooks/exhaustive-deps
  const prev = useMemo(() => (previous ? pts(previous) : null), [previous, max, H]) // eslint-disable-line react-hooks/exhaustive-deps

  // One hover slot per x label; map it onto the nearest data point.
  const slotOf = (i: number) => Math.round((i / (labels.length - 1)) * (series.length - 1))
  const hi = hover === null ? null : slotOf(hover)
  const value = hi === null ? 0 : series[hi]
  const before = hi === null || !previous ? 0 : previous[hi]
  const change = before ? ((value - before) / before) * 100 : 0

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex gap-2" style={{ height: H }}>
        <div className="flex w-10 flex-col items-end justify-between py-[calc(8px-8px)] text-xs text-[var(--chart-axis)]">
          {[1, 0.75, 0.5, 0.25, 0].map((t) => (
            <span key={t} className="-translate-y-0 leading-4">
              {Math.round(max * t)}
            </span>
          ))}
        </div>
        <div
          className="relative flex-1 outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
          tabIndex={0}
          role="img"
          aria-label={`${name} per day: ${labels.map((l, i) => `${l} ${series[slotOf(i)]}`).join(', ')}`}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((e.clientX - r.left) / r.width) * (labels.length - 1)))))
          }}
          onMouseLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setHover((h) => Math.min(labels.length - 1, (h ?? -1) + 1))
            if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? labels.length) - 1))
          }}
        >
          {/* Chart / Grid */}
          <div className="absolute inset-0 flex flex-col justify-between py-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-px w-full bg-[var(--chart-grid)]" />
            ))}
            <span className="h-px w-full bg-line-strong" />
          </div>
          {hover !== null && (
            <span
              aria-hidden
              className="absolute inset-y-0 w-10 -translate-x-1/2 bg-[var(--ui-control-wash)] transition-[left] duration-150"
              style={{ left: `${(hover / (labels.length - 1)) * 100}%` }}
            >
              <span className="absolute inset-y-0 left-1/2 w-px bg-[var(--tone-blue-border)]" />
            </span>
          )}
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.25" />
                <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {prev && (
              <path
                d={smooth(prev)}
                fill="none"
                stroke="var(--chart-8)"
                strokeWidth={2}
                strokeDasharray="6 4"
                vectorEffect="non-scaling-stroke"
                style={{ opacity: Math.max(0, (p - 0.4) / 0.6) }}
              />
            )}
            <path d={`${smooth(main)} L ${W} ${H} L 0 ${H} Z`} fill={`url(#${gid})`} style={{ opacity: p * 0.9 }} />
            <path
              d={smooth(main)}
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth={2}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - p}
            />
          </svg>
          {hi !== null && (
            <>
              <span
                aria-hidden
                className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--chart-1)] bg-page transition-[left,top] duration-150"
                style={{ left: `${(main[hi][0] / W) * 100}%`, top: main[hi][1] }}
              />
              <span
                role="status"
                className="animate-pop pointer-events-none absolute z-10 flex -translate-x-1/2 items-center gap-2 rounded-md bg-tooltip px-3 py-2 text-sm whitespace-nowrap shadow-tooltip transition-[left,top] duration-150"
                style={{ left: `${(main[hi][0] / W) * 100}%`, top: main[hi][1] - 52 }}
              >
                <span className="sr-only">{labels[hover!]}:</span>
                <span className="font-medium">{value}</span>
                {previous && (
                  <span className="flex items-center gap-0.5 text-xs" style={{ color: `var(--tone-${change >= 0 ? 'green' : 'red'}-fg)` }}>
                    <Icon icon={change >= 0 ? ArrowUp02Icon : ArrowDown02Icon} size={14} />
                    {Math.abs(change).toFixed(2)}%
                  </span>
                )}
              </span>
            </>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <span className="w-10 shrink-0" />
        <div className="flex flex-1">
          {labels.map((l, i) => (
            <span key={l} className={`flex-1 text-center text-xs transition-colors ${hover === i ? 'text-fg' : 'text-[var(--chart-axis)]'}`}>
              {l}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs text-fg-muted">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-4 bg-[var(--chart-1)]" aria-hidden />
          {name}
        </span>
        {previous && (
          <span className="flex items-center gap-2">
            <span className="w-4 border-t-2 border-dashed border-[var(--chart-8)]" aria-hidden />
            {previousName}
          </span>
        )}
      </div>
    </div>
  )
}

/** Catmull-Rom → cubic Bézier, so the line reads as the DS "Wave" shape. */
function smooth(pts: readonly (readonly [number, number])[]) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`
  }
  return d
}
