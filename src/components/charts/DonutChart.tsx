import { useId, type ReactNode } from 'react'
import { useDrawIn } from '@/lib/motion'

export interface DonutDatum {
  key: string
  label: string
  value: number
  /** CSS colour, always a token: var(--chart-1) or var(--severity-high-solid). */
  color: string
}

/**
 * Figma: "Chart / Donut" (418:93958). Part-to-whole for 2–6 categories.
 * Ring fixed square, track ui/control-wash, 2 px separators, segments start at 12 o'clock.
 * Motion: segments sweep in clockwise on mount (and when `animateKey` changes);
 * hover / focus dims the other segments to 35 % and the centre shows the hovered value.
 */
export function DonutChart({
  data,
  size = 180,
  thickness = 0.28,
  gapPx = 2,
  active,
  onActiveChange,
  onSelect,
  center,
  label,
  animateKey,
}: {
  data: DonutDatum[]
  size?: number
  /** Ring width as a share of the radius (DS inner radius 0.72 → 0.28). */
  thickness?: number
  gapPx?: number
  active?: string | null
  onActiveChange?: (key: string | null) => void
  onSelect?: (key: string) => void
  center?: ReactNode
  label: string
  animateKey?: unknown
}) {
  const id = useId()
  const p = useDrawIn(1100, 120, animateKey)
  const total = data.reduce((s, d) => s + d.value, 0)
  const R = size / 2
  const w = R * thickness
  const r = R - w / 2
  const C = 2 * Math.PI * r
  const gap = data.filter((d) => d.value > 0).length > 1 ? gapPx : 0

  const segs = data.map((d, i) => ({
    ...d,
    share: total ? d.value / total : 0,
    start: total ? data.slice(0, i).reduce((s, x) => s + x.value, 0) / total : 0,
  }))

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-labelledby={`${id}-t`}
      className="overflow-visible"
    >
      <title id={`${id}-t`}>
        {label}: {data.map((d) => `${d.label} ${d.value}`).join(', ')}
      </title>
      <circle cx={R} cy={R} r={r} fill="none" stroke="var(--ui-control-wash)" strokeWidth={w} />
      <g transform={`rotate(-90 ${R} ${R})`}>
        {segs.map((s) => {
          if (s.share <= 0) return null
          // Draw-in: the visible part of each segment grows with global progress p.
          const visible = Math.max(0, Math.min(s.share, p - s.start))
          const len = Math.max(0, visible * C - gap)
          const dim = active && active !== s.key
          const on = active === s.key
          return (
            <circle
              key={s.key}
              cx={R}
              cy={R}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={on ? w + 4 : w}
              strokeDasharray={`${len} ${C}`}
              strokeDashoffset={-s.start * C}
              tabIndex={onActiveChange ? 0 : undefined}
              aria-label={`${s.label}: ${s.value}`}
              className="cursor-pointer outline-none transition-[opacity,stroke-width] duration-200"
              style={{ opacity: dim ? 0.35 : 1 }}
              onMouseEnter={() => onActiveChange?.(s.key)}
              onMouseLeave={() => onActiveChange?.(null)}
              onFocus={() => onActiveChange?.(s.key)}
              onBlur={() => onActiveChange?.(null)}
              onClick={() => onSelect?.(s.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect?.(s.key)
                }
              }}
            />
          )
        })}
      </g>
      {center && (
        <foreignObject x={w} y={w} width={size - 2 * w} height={size - 2 * w} className="pointer-events-none">
          <div className="flex size-full flex-col items-center justify-center text-center">
            {center}
          </div>
        </foreignObject>
      )}
    </svg>
  )
}
