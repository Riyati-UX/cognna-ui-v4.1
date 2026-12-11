import { useState } from 'react'
import { cn } from '@/lib/cn'
import { useDrawIn } from '@/lib/motion'

/**
 * Figma: "Chart / Column" (2943:1553) Stacked — Axis Y (40 px, 5 ticks) + Chart / Grid + one stack per
 * x slot (24 px wide, 1 px separators, total label on top) + Axis X + horizontal legend.
 * Stack order = `keys` order bottom → top; legend shows them top → bottom severity first.
 * Hover: other columns dim, Tooltip / Rich lists every segment. Legend hover highlights one series.
 * Motion: columns grow from the baseline one after another; totals fade in.
 */
export function ColumnChart({
  labels,
  keys,
  values,
  max,
  unit,
  height = 184,
  animateKey,
  label,
}: {
  labels: string[]
  keys: { key: string; label: string; color: string }[]
  values: number[][]
  max: number
  unit?: string
  height?: number
  animateKey?: unknown
  label: string
}) {
  const p = useDrawIn(1100, 150, animateKey)
  const [hover, setHover] = useState<number | null>(null)
  const [series, setSeries] = useState<string | null>(null)
  const tick = (t: number) => `${Math.round(max * t)}${unit ? ` ${unit}` : ''}`
  const legend = [...keys].reverse()

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex gap-2" style={{ height }}>
        <div className={cn('flex shrink-0 flex-col items-end justify-between text-xs text-[var(--chart-axis)]', unit ? 'w-12' : 'w-10')}>
          {[1, 0.75, 0.5, 0.25, 0].map((t) => (
            <span key={t} className="leading-4">
              {tick(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1" role="img" aria-label={`${label}: ${labels.map((l, i) => `${l} ${values[i].reduce((a, b) => a + b, 0)}`).join(', ')}`}>
          <div className="absolute inset-0 flex flex-col justify-between py-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-px w-full bg-[var(--chart-grid)]" />
            ))}
            <span className="h-px w-full bg-line-strong" />
          </div>
          <div className="absolute inset-x-0 top-2 bottom-2 flex">
            {values.map((col, i) => {
              const total = col.reduce((a, b) => a + b, 0)
              const local = Math.max(0, Math.min(1, p * 1.6 - i * 0.09))
              return (
                <div
                  key={labels[i]}
                  className="relative flex flex-1 justify-center"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  <div
                    className={cn('relative flex h-full w-6 flex-col justify-end transition-opacity duration-200', hover !== null && hover !== i && 'opacity-40')}
                  >
                    <span
                      className="absolute left-1/2 -translate-x-1/2 text-xs font-medium transition-opacity duration-300"
                      style={{ bottom: `calc(${(total / max) * 100 * local}% + 4px)`, opacity: local >= 1 ? 1 : 0 }}
                    >
                      {total}
                    </span>
                    <div className="flex w-full origin-bottom flex-col-reverse gap-px" style={{ height: `${(total / max) * 100}%`, transform: `scaleY(${local})` }}>
                      {col.map((v, k) => (
                        <span
                          key={keys[k].key}
                          className={cn('w-full transition-opacity duration-200 first:rounded-b-[2px] last:rounded-t-[2px]', series && series !== keys[k].key && 'opacity-30')}
                          style={{ flexGrow: v, flexBasis: 0, background: keys[k].color }}
                        />
                      ))}
                    </div>
                  </div>
                  {hover === i && (
                    <div
                      role="status"
                      className="animate-pop pointer-events-none absolute z-20 flex w-max flex-col gap-1 rounded-md bg-tooltip px-3 py-2 text-xs shadow-tooltip"
                      style={{ bottom: `calc(${(total / max) * 100}% + 28px)`, left: '50%', transform: 'translateX(-50%)' }}
                    >
                      <span className="font-medium text-fg">
                        {labels[i]} · {total}
                        {unit ? ` ${unit}` : ''}
                      </span>
                      {legend.map((k) => (
                        <span key={k.key} className="flex items-center gap-2 text-fg-secondary">
                          <span className="size-2 rounded-full" style={{ background: k.color }} />
                          <span className="flex-1">{k.label}</span>
                          <span className="font-medium text-fg">{col[keys.indexOf(k)]}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <span className={cn('shrink-0', unit ? 'w-12' : 'w-10')} />
        <div className="flex flex-1">
          {labels.map((l, i) => (
            <span key={l} className={cn('flex-1 text-center text-xs whitespace-nowrap transition-colors', hover === i ? 'text-fg' : 'text-[var(--chart-axis)]')}>
              {l}
            </span>
          ))}
        </div>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {legend.map((k) => (
          <li key={k.key}>
            <button
              type="button"
              onMouseEnter={() => setSeries(k.key)}
              onMouseLeave={() => setSeries(null)}
              onFocus={() => setSeries(k.key)}
              onBlur={() => setSeries(null)}
              className={cn('flex items-center gap-2 transition-opacity', series && series !== k.key ? 'opacity-40' : '', series === k.key ? 'text-fg' : 'text-fg-muted')}
            >
              <span className="size-2 rounded-full" style={{ background: k.color }} aria-hidden />
              {k.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
