import { ArrowDown02Icon, ArrowUp02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'

/**
 * Delta pill from "Chart / Stat" → Badge Pill Soft. The arrow carries the direction;
 * the colour carries good (green) / bad (red). `goodWhenDown` for risk, threats, cases…
 */
export function DeltaBadge({
  delta,
  goodWhenDown = false,
  period,
}: {
  delta: number
  goodWhenDown?: boolean
  period?: string
}) {
  const up = delta >= 0
  const good = goodWhenDown ? !up : up
  const tone = good ? 'green' : 'red'
  return (
    <span className="flex items-center gap-2">
      <span
        className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium"
        style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone}-fg)` }}
      >
        <Icon icon={up ? ArrowUp02Icon : ArrowDown02Icon} size={16} />
        <span className="sr-only">{up ? 'Up' : 'Down'}</span>
        {Math.abs(delta).toFixed(2)}%
      </span>
      {period && <span className="text-xs text-fg-muted">vs {period}</span>}
    </span>
  )
}
