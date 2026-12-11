import { cn } from '@/lib/cn'
import { useDrawIn } from '@/lib/motion'

/**
 * Figma: "Chart / Bar list" (2944:1549) — ranked horizontal bars: label (fixed column, truncates),
 * track ui/control-wash with a chart/2 fill (radius full, 8 px), value right-aligned.
 * Rows are buttons when `onSelect` is given (drill into the item). Largest first.
 * Motion: bars grow left → right one after another; hovered row brightens, others dim slightly.
 */
export function BarList({
  rows,
  labelWidth = 148,
  color = 'var(--chart-2)',
  onSelect,
  animateKey,
  label,
}: {
  rows: { label: string; value: number }[]
  labelWidth?: number
  color?: string
  onSelect?: (label: string) => void
  animateKey?: unknown
  label: string
}) {
  const p = useDrawIn(1000, 150, animateKey)
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul aria-label={label} className="group/list flex flex-col">
      {rows.map((r, i) => {
        const local = Math.max(0, Math.min(1, p * 1.5 - i * 0.1))
        const Row = onSelect ? 'button' : 'div'
        return (
          <li key={r.label}>
            <Row
              {...(onSelect ? { type: 'button' as const, onClick: () => onSelect(r.label) } : {})}
              className={cn(
                'flex h-[46px] w-full items-center gap-6 rounded-md px-2 text-left text-xs transition-[opacity,background-color] duration-200 group-hover/list:opacity-70 hover:!opacity-100',
                onSelect && 'cursor-pointer hover:bg-[var(--ui-control-wash)] focus-visible:outline-2 focus-visible:outline-line-focus',
              )}
            >
              <span className="shrink-0 truncate text-fg-secondary" style={{ width: labelWidth }}>
                {r.label}
              </span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-[var(--ui-control-wash)]">
                <span
                  className="absolute inset-y-0 left-0 origin-left rounded-full"
                  style={{ width: `${(r.value / max) * 100}%`, transform: `scaleX(${local})`, background: color }}
                />
              </span>
              <span className="w-12 shrink-0 text-right font-medium tabular-nums">{Math.round(r.value * Math.min(1, local * 1.2)).toLocaleString('en-US')}</span>
            </Row>
          </li>
        )
      })}
    </ul>
  )
}
