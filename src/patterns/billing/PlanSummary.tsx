import { Add01Icon, ArrowDown01Icon, Cancel01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { PlanDef, SubStatus } from '@/mocks/settings/billingData'

const statusBadge: Record<SubStatus, { tone: Tone; label: string; date: string }> = {
  active: { tone: 'green', label: 'Active', date: 'Expires on' },
  trial: { tone: 'blue', label: 'Free Trial', date: 'Trial ends on' },
  cancelled: { tone: 'gray', label: 'Cancelled', date: 'Access until' },
  expired: { tone: 'red', label: 'Expired', date: 'Expired on' },
}

/**
 * Figma: "Billing / Plan summary" — Summary / Main: plan name + status badge, description,
 * All features / Less features (toggles the features panel), Change Plan (primary). Divider, then the
 * details row (date + 4 plan facts). Change Plan becomes "Upgrade requested" (disabled) while a request
 * is pending, and is hidden for view-only users and on the top plan.
 */
export function PlanSummary({
  plan,
  status,
  date,
  expanded,
  onToggle,
  onChangePlan,
  pending,
  canChange = true,
}: {
  plan: PlanDef
  status: SubStatus
  date: string
  expanded: boolean
  onToggle: () => void
  onChangePlan: () => void
  pending?: boolean
  canChange?: boolean
}) {
  const s = statusBadge[status]
  return (
    <section aria-labelledby="plan-title" className="animate-enter flex flex-col gap-4 rounded-2xl border border-line-brand bg-[image:var(--surface-diamond-bar)] bg-cover p-6">
      <div className="flex items-center gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 id="plan-title" className="text-base font-bold">
              {plan.name}
            </h1>
            <Badge tone={s.tone} dot>
              {s.label}
            </Badge>
          </div>
          <p className="text-sm text-fg-secondary">{plan.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls="plan-features"
            className="inline-flex h-12 items-center gap-3 rounded-md border border-primary px-6 text-sm font-medium transition-colors hover:bg-control-hover"
          >
            <Icon icon={ArrowDown01Icon} size={20} className={cn('transition-transform', expanded && 'rotate-180')} />
            {expanded ? 'Less features' : 'All features'}
          </button>
          {canChange && plan.id !== 'enterprise' &&
            (pending ? (
              <Button size="lg" disabled leftIcon={<Icon icon={Add01Icon} size={20} />}>
                Upgrade requested
              </Button>
            ) : (
              <Button size="lg" onClick={onChangePlan}>
                Change Plan
              </Button>
            ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-xs">
        <span>
          {s.date}: <span className={cn(status === 'expired' ? 'text-error' : 'text-fg-muted')}>{date}</span>
        </span>
        {plan.meta.map(([k, v, accent]) => (
          <span key={k}>
            {k}: <span className={accent ? 'font-medium text-link' : 'text-fg-muted'}>{v}</span>
          </span>
        ))}
      </div>
    </section>
  )
}

/** Figma: "Plan & Billing · All features" (123:6258) — the expanded features panel, 4 columns. */
export function AllFeaturesPanel({ groups }: { groups: { title: string; items: [string, string, boolean][] }[] }) {
  return (
    <section id="plan-features" aria-label="All plan features" className="animate-enter grid grid-cols-4 gap-8 rounded-2xl border border-line-brand bg-alpha-50 p-6">
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{g.title}</h3>
          <ul className="flex flex-col gap-3">
            {g.items.map(([k, v, ok]) => (
              <li key={k} className="flex gap-2 text-xs">
                <Icon icon={ok ? Tick02Icon : Cancel01Icon} size={16} className={ok ? 'shrink-0 text-success' : 'shrink-0 text-error'} />
                <span className="flex flex-col">
                  <span className="font-medium">{k}:</span>
                  <span className="text-fg-secondary">{v}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
