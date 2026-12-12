import { useId } from 'react'

/** Tiny trend line (KPI cards, Activity column). Colour = tone solid. */
export function Sparkline({
  values,
  tone = 'blue',
  width = 128,
  height = 24,
  wave,
}: {
  values: number[]
  tone?: 'blue' | 'green' | 'red' | 'yellow'
  width?: number
  height?: number
  /** Smooth curve (KPI cards) instead of straight segments. */
  wave?: boolean
}) {
  const id = useId()
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts = values.map((v, i) => [
    (i / Math.max(1, values.length - 1)) * width,
    height - 2 - ((v - min) / (max - min || 1)) * (height - 4),
  ])
  const d = wave
    ? pts.reduce((acc, [x, y], i) => {
        if (i === 0) return `M${x},${y}`
        const [px, py] = pts[i - 1]
        const cx = (px + x) / 2
        return `${acc} C${cx},${py} ${cx},${y} ${x},${y}`
      }, '')
    : pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor={`var(--tone-${tone}-solid)`} stopOpacity={0.5} />
          <stop offset="1" stopColor={`var(--tone-${tone}-solid)`} />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke={`url(#${id})`} strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  )
}
