import { CheckmarkCircle02Icon, MinusSignCircleIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { CoverageLevel } from '@/mocks/discover/assets'
import { coverageTone, MonitorBadge } from './parts'

const ringColor = (l: CoverageLevel) => (l === 'none' ? 'var(--tone-red-solid)' : `var(--tone-${coverageTone[l]}-solid)`)

/** Figma: "Pattern / Assets / Coverage score" — ring with "x/n", arc length = enabled / total. */
export function CoverageScore({ enabled, total, level, size = 72 }: { enabled: number; total: number; level: CoverageLevel; size?: number }) {
  const r = 32
  const c = 2 * Math.PI * r
  const frac = total ? enabled / total : 0
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${enabled} of ${total} capabilities enabled`}>
      <svg viewBox="0 0 72 72" width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--tone-gray-bg)" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={ringColor(level)}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
          style={{ transition: 'stroke-dasharray 600ms var(--ease-out-expo)' }}
        />
        <circle cx="36" cy="36" r="22" fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" />
      </svg>
      <span className="absolute text-base font-bold" style={{ color: level === 'full' ? ringColor(level) : `var(--tone-${coverageTone[level]}-fg)` }}>
        {enabled}/{total}
      </span>
    </span>
  )
}

const headline: Record<CoverageLevel, string> = {
  full: 'Full coverage',
  mid: 'Mid Coverage',
  low: 'Low Coverage',
  none: 'No Coverage',
}

/**
 * Figma: "Pattern / Assets / Security coverage" (Asset details [2.2]–[2.5]: 4/4, 3/4, 2/4, 0/4;
 * side panel [5.2]–[5.4] for endpoint 1/4, legacy OS 1/2, network / Kubernetes 1/1).
 * Tinted banner in the coverage colour: score ring, headline, sentence, counts, Protected / Unprotected.
 */
export function SecurityCoverage({
  enabled,
  total,
  level,
  className,
}: {
  enabled: number
  total: number
  level: CoverageLevel
  className?: string
}) {
  const prot = enabled === total && total > 0
  const tone = coverageTone[level]
  return (
    <div
      className={cn('flex items-start gap-5 px-6 py-5', className)}
      style={{ background: `color-mix(in srgb, var(--tone-${tone}-solid) 18%, var(--surface-card))` }}
    >
      <CoverageScore enabled={enabled} total={total} level={level} />
      <div className="flex flex-1 flex-col gap-1.5 pt-1">
        <span className="text-lg font-medium" style={{ color: `var(--tone-${tone}-fg)` }}>
          {headline[level]}
        </span>
        <span className="text-xs text-fg-secondary">
          {prot ? 'All agents deployed — asset is Protected' : enabled === 0 ? 'No agents deployed — asset is unprotected' : 'Some agents not deployed — asset is unprotected'}
        </span>
        <span className="flex items-center gap-4 text-xs font-medium">
          {enabled > 0 && (
            <span className="flex items-center gap-1 text-success">
              <Icon icon={CheckmarkCircle02Icon} size={16} /> {enabled} Enabled
            </span>
          )}
          {total - enabled > 0 && (
            <span className="flex items-center gap-1 text-fg-secondary">
              <Icon icon={MinusSignCircleIcon} size={16} /> {total - enabled} Not Installed
            </span>
          )}
        </span>
      </div>
      <MonitorBadge protected={prot} solid />
    </div>
  )
}
