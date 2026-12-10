import { formatCompact, useTween } from '@/lib/motion'

/**
 * Counts up to `value` (and between values when it changes). The final text is
 * exposed to assistive tech once, not every frame.
 */
export function AnimatedNumber({
  value,
  format = formatCompact,
  duration = 1200,
  delay = 0,
  className,
}: {
  value: number
  format?: (v: number) => string
  duration?: number
  delay?: number
  className?: string
}) {
  const v = useTween(value, { duration, delay })
  return (
    <span className={className}>
      <span aria-hidden className="tabular-nums">
        {format(v)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  )
}
