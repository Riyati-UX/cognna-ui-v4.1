import type { Severity } from '@/mocks/types'
import { cn } from '@/lib/cn'

/**
 * Figma: "Badge / Severity icon" (4687:88608). Exact 20×20 glyphs from the DS, coloured with
 * currentColor (= severity/<level>/solid): Critical ⇈ · High ↑ + bar · Medium = · Low bar + ↓ · Info dot.
 */
export function SeverityIcon({ level, className }: { level: Severity; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      width={20}
      height={20}
      fill="none"
      className={cn('shrink-0', className)}
      style={{ color: `var(--severity-${level}-solid)` }}
    >
      {level === 'info' ? (
        <circle cx="10" cy="10" r="4" fill="currentColor" />
      ) : (
        <path d={paths[level]} stroke="currentColor" strokeWidth={2} />
      )}
    </svg>
  )
}

const paths: Record<Exclude<Severity, 'info'>, string> = {
  critical: 'M16.25 8.75L10 6.25L3.75 8.75M16.25 13.75L10 11.25L3.75 13.75',
  high: 'M16.25 13.75L3.75 13.75M16.25 10L10 7.5L3.75 10',
  medium: 'M3.75 7.5H16.25M3.75 12.5H16.25',
  low: 'M3.75 7.5H16.25M3.75 11.25L10 13.75L16.25 11.25',
}

const labels: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Info',
}

/**
 * Figma: "Badge / Severity" (4687:88687). Outline, no fill: 1 px severity/<level>/border,
 * label severity/<level>/fg (Critical uses /solid), Body/xs/medium, padding 8, gap 4, radius 8.
 * Size 28 (tables, cards) · 32 (headers, side panel). `label` overrides the text ("Critical · 3").
 */
export function SeverityBadge({
  level,
  size = 28,
  label,
}: {
  level: Severity
  size?: 28 | 32
  label?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap',
        size === 28 ? 'h-7' : 'h-8',
      )}
      style={{
        color: `var(--severity-${level}-${level === 'critical' ? 'solid' : 'fg'})`,
        borderColor: `var(--severity-${level}-border)`,
      }}
    >
      <SeverityIcon level={level} />
      {label ?? labels[level]}
    </span>
  )
}
