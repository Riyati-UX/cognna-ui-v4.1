import { ArrowDown02Icon, ArrowUp02Icon, SquareArrowUpRightIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { coverageOf, type Coverage, type Technique } from '@/mocks/detect/threatIntel'

export const coverageTone: Record<Coverage, 'blue' | 'gray' | 'red'> = { covered: 'blue', partial: 'gray', none: 'red' }
export const coverageLabel: Record<Coverage, string> = { covered: 'Covered', partial: 'Part. Covered', none: 'Not Covered' }

/**
 * Figma: "Pattern / Threat Intel / Technique card" — coverage "(n/6)", technique name, ↓ expands.
 * Fill by coverage: Covered = tone/blue, Part. Covered = tone/gray, Not Covered = tone/red.
 * Expanded ([2] 340:4084): Show Rules ↗ (opens the technique rules drawer) + Sub-Techniques + ↑ collapses.
 */
export function TechniqueCard({
  technique: t,
  expanded,
  onToggle,
  onShowRules,
  dimmed,
}: {
  technique: Technique
  expanded?: boolean
  onToggle?: () => void
  onShowRules?: () => void
  dimmed?: boolean
}) {
  const cov = coverageOf(t)
  const tone = coverageTone[cov]
  return (
    <div
      className={cn('flex flex-col overflow-hidden rounded-md transition-[opacity,filter] duration-300', dimmed && 'opacity-50')}
      style={{ background: `var(--tone-${tone}-bg)` }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`${t.name}, ${coverageLabel[cov]} (${t.covered} of ${t.total} rules). ${expanded ? 'Collapse' : 'Expand'}`}
        className="group flex w-full flex-col gap-1 px-3 pt-3 pb-2 text-left outline-none hover:brightness-125 focus-visible:ring-2 focus-visible:ring-line-focus focus-visible:ring-inset"
      >
        <span className="text-xs text-fg-muted">
          ({t.covered}/{t.total})
        </span>
        <span className="text-sm font-medium">{t.name}</span>
        {!expanded && (
          <span className="mt-1 flex justify-center text-fg-secondary transition-transform group-hover:translate-y-0.5">
            <Icon icon={ArrowDown02Icon} size={16} />
          </span>
        )}
      </button>
      {expanded && (
        <div className="animate-enter flex flex-col">
          <button
            type="button"
            onClick={onShowRules}
            className="flex h-10 w-full items-center justify-center gap-2 bg-primary text-sm font-medium transition-colors hover:bg-primary-hover"
          >
            Show Rules
            <Icon icon={SquareArrowUpRightIcon} size={18} />
          </button>
          <div className="flex flex-col gap-2 px-3 pt-4 pb-2">
            <span className="text-xs text-fg-muted">Sub-Techniques</span>
            {t.subTechniques.length ? (
              <ul className="flex flex-col gap-3">
                {t.subTechniques.map((s) => (
                  <li key={s} className="text-sm text-fg-muted">
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm text-fg-muted">No sub-techniques</span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label={`Collapse ${t.name}`}
            className="flex justify-center pt-1 pb-3 text-fg-secondary hover:text-fg"
          >
            <Icon icon={ArrowUp02Icon} size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

export function TechniqueCardSkeleton({ i = 0 }: { i?: number }) {
  return (
    <div className="flex flex-col gap-2 rounded-md bg-alpha-50 px-3 py-3" aria-hidden>
      <span className="skeleton h-3 w-10 rounded-full" style={{ animationDelay: `${i * 60}ms` }} />
      <span className="skeleton h-3 w-3/4 rounded-full" style={{ animationDelay: `${i * 60}ms` }} />
      <span className="skeleton mx-auto mt-1 h-3 w-4 rounded-full" />
    </div>
  )
}
