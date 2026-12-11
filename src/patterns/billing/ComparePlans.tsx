import { Fragment } from 'react'
import { Cancel01Icon, Clock01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { compareGroups, planDefs, planOrder, type PlanDef, type PlanId } from '@/mocks/settings/billingData'

export type PlanCardState = 'current' | 'available' | 'submitting' | 'requested' | 'locked'

/**
 * Figma: "Billing / Plan card" (123:6466) — name, description, action, 5 highlights (✓ / ✗).
 * Current plan: primary border, disabled "Current Plan", "Expires on". Requested: Pending badge +
 * disabled "Request Sent"; other cards are locked while a request is pending.
 */
export function PlanCard({
  plan,
  state,
  expires,
  onChange,
  index = 0,
}: {
  plan: PlanDef
  state: PlanCardState
  expires?: string
  onChange?: () => void
  index?: number
}) {
  const current = state === 'current'
  return (
    <article
      aria-label={plan.name}
      className={cn(
        'animate-enter stagger flex flex-col rounded-2xl border bg-alpha-50',
        current ? 'border-primary' : state === 'requested' ? 'border-[var(--tone-yellow-border)]' : 'border-line-brand',
      )}
      style={{ ['--i' as string]: index }}
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-bold whitespace-nowrap">{plan.name}</h2>
            {current && expires && (
              <span className="text-xs">
                Expires on: <span className="text-[var(--tone-yellow-fg)]">{expires}</span>
              </span>
            )}
          </div>
          {state === 'requested' && (
            <Badge tone="yellow" dot>
              Pending
            </Badge>
          )}
        </div>
        <p className="flex-1 text-xs text-fg-secondary">{plan.description}</p>
        {current ? (
          <Button variant="secondary" size="lg" disabled className="w-full">
            Current Plan
          </Button>
        ) : state === 'requested' ? (
          <Button variant="secondary" size="lg" disabled className="w-full" leftIcon={<Icon icon={Clock01Icon} size={18} />}>
            Request Sent
          </Button>
        ) : (
          <Button size="lg" className="w-full" loading={state === 'submitting'} disabled={state === 'locked'} onClick={onChange}>
            {state === 'submitting' ? 'Sending request…' : 'Change Plan'}
          </Button>
        )}
      </div>
      <ul className="flex flex-col gap-4 border-t border-line p-5">
        {plan.highlights.map(([k, v, ok]) => (
          <li key={k} className="flex items-center gap-2 text-xs font-medium">
            <Icon icon={ok ? Tick02Icon : Cancel01Icon} size={16} className={ok ? 'shrink-0 text-success' : 'shrink-0 text-error'} />
            <span>
              {k}: {v}
            </span>
          </li>
        ))}
      </ul>
    </article>
  )
}

/** Figma: "Billing / Compare plans" (123:6466) — capability table with group header rows. */
export function CompareTable({ current }: { current?: PlanId }) {
  const col = current ? planOrder.indexOf(current) : -1
  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-alpha-50">
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">Compare plans</caption>
        <colgroup>
          <col className="w-[18%]" />
          {planOrder.map((p) => (
            <col key={p} />
          ))}
        </colgroup>
        <thead className="bg-[var(--table-head-bg)] text-xs text-fg-secondary">
          <tr>
            <th scope="col" className="px-4 py-4 text-left font-normal">
              Capability
            </th>
            {planOrder.map((p, i) => (
              <th key={p} scope="col" className={cn('px-4 py-4 text-left font-normal', i === col && 'text-fg')}>
                {planDefs[p].name}
                {i === col && <span className="ml-2 text-link">· Current</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {compareGroups.map((g) => (
            <Fragment key={g.title}>
              <tr className="bg-selected-wash">
                <th colSpan={5} scope="colgroup" className="px-4 py-3 text-center text-xs font-medium">
                  {g.title}
                </th>
              </tr>
              {g.rows.map((r) => (
                <tr key={r[0]} className="transition-colors hover:bg-control-hover">
                  <th scope="row" className="px-4 py-5 text-left text-xs font-normal">
                    {r[0]}
                  </th>
                  {r.slice(1).map((v, i) => (
                    <td key={i} className={cn('px-4 py-5 text-xs', v === 'Not included' ? 'text-fg-muted' : 'text-fg-secondary', i === col && 'bg-alpha-50')}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PlanCardSkeleton() {
  return (
    <div className="flex h-[360px] flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-5" aria-hidden>
      <span className="skeleton h-6 w-40 rounded-sm" />
      <span className="skeleton h-3 w-full rounded-sm" />
      <span className="skeleton h-3 w-3/4 rounded-sm" />
      <span className="skeleton h-12 w-full rounded-md" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="skeleton h-3 w-2/3 rounded-sm" />
      ))}
    </div>
  )
}
