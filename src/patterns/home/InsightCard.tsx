import { Clock01Icon, FlashIcon, Shield01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { Insight } from '@/mocks/data/home'

const impactTone: Record<Insight['impact'], string> = {
  Low: 'blue',
  Medium: 'yellow',
  High: 'orange',
  Critical: 'red',
}

function Chip({ tone, icon, children }: { tone: string; icon?: boolean; children: string }) {
  return (
    <span
      className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap"
      style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone}-fg)` }}
    >
      {icon && <Icon icon={Clock01Icon} size={16} />}
      {children}
    </span>
  )
}

const cardBase =
  'relative flex flex-col overflow-hidden rounded-2xl border border-primary bg-no-repeat [background-size:100%_100%]'

/**
 * Figma: "Pattern / Home / Insight card" (212:25102) Type=Recommendation.
 * tone/Surface/Diamond fill, digital-blue border, radius 20, meta = effort · category · impact.
 */
export function InsightCard({ insight, index = 0, wide }: { insight: Insight; index?: number; wide?: boolean }) {
  return (
    <article
      className={cn(cardBase, 'group lift animate-enter stagger gap-3 p-5 hover:border-[var(--tone-blue-solid)] hover:shadow-[0_8px_32px_var(--ai-bg)]', !wide && 'min-h-[164px]')}
      style={{ backgroundImage: 'var(--surface-diamond-card)', ['--i' as string]: index }}
    >
      <header className="flex items-center gap-3">
        <span className="rounded-md border border-line-brand p-1.5 transition-colors group-hover:border-[var(--tone-blue-border)]">
          <Icon icon={Shield01Icon} size={20} />
        </span>
        <h3 className="text-base font-medium">{insight.title}</h3>
      </header>
      <p className={cn('text-sm text-fg-secondary', !wide && 'line-clamp-2')}>{insight.description}</p>
      <div className="flex flex-wrap gap-2">
        <Chip tone="gray" icon>
          {insight.effort}
        </Chip>
        <Chip tone="gray">{insight.category}</Chip>
        <Chip tone={impactTone[insight.impact]}>{`Impact: ${insight.impact}`}</Chip>
      </div>
    </article>
  )
}

/** Type=View all — dashed card that opens every recommendation. */
export function InsightViewAllCard({ index = 0, onViewAll }: { index?: number; onViewAll: () => void }) {
  return (
    <article
      className={cn(cardBase, 'animate-enter stagger min-h-[164px] items-center justify-center gap-4 border-dashed px-5 py-6')}
      style={{ backgroundImage: 'var(--surface-diamond-card)', ['--i' as string]: index }}
    >
      <Icon icon={FlashIcon} size={28} className="animate-breathe" />
      <p className="text-base font-medium">Check all the Security Recommendation</p>
      <button
        type="button"
        onClick={onViewAll}
        aria-haspopup="dialog"
        className="h-10 rounded-md border border-line-overlay px-4 text-sm transition-colors hover:bg-control-hover"
      >
        View all
      </button>
    </article>
  )
}

export function InsightCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <span className="skeleton h-2.5 w-10" />
          <span className="skeleton h-2.5 w-24" />
        </div>
      ))}
    </div>
  )
}
