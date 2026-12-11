import type { ReactNode } from 'react'
import { Alert02Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'

export type UsageLevel = 'ok' | 'warning' | 'limit'
/** DS rule for consumption: warning ≥ 90 %, limit reached at 100 %. */
export const usageLevel = (used: number, limit: number): UsageLevel => (used >= limit ? 'limit' : used / limit >= 0.9 ? 'warning' : 'ok')

const fill: Record<UsageLevel, string> = {
  ok: 'var(--primary)',
  warning: 'var(--tone-orange-solid)',
  limit: 'var(--tone-red-solid)',
}
const text: Record<UsageLevel, string> = {
  ok: 'text-fg',
  warning: 'text-[var(--tone-orange-fg)]',
  limit: 'text-[var(--tone-red-fg)]',
}

const tips: Record<Exclude<UsageLevel, 'ok'>, { title: string; body: string }> = {
  warning: { title: 'You have almost reached your usage limit.', body: 'Consider upgrading your plan or adjusting allocations to avoid service interruption' },
  limit: { title: 'Limit reached.', body: 'Upgrade your plan or adjust limits immediately to maintain visibility.' },
}

/**
 * Figma: "Billing / Usage bar" — 6 px track, fill by level (blue / orange ≥ 90 % / red at 100 %),
 * optional gray "reserved" segment (requests in review), value "used /limit unit", warning icon with
 * Tooltip / Rich, percentage on the right.
 */
export function UsageBar({
  used,
  limit,
  unit,
  reserved,
  addonTip,
  width = 300,
}: {
  used: number
  limit: number
  unit?: string
  reserved?: number
  /** Add-on wording of the warning tooltip ("adjusting volume"). */
  addonTip?: boolean
  width?: number
}) {
  const level = usageLevel(used, limit)
  const pct = Math.min(100, (used / limit) * 100)
  const res = reserved ? Math.min(100 - pct, (reserved / limit) * 100) : 0
  const tip = level !== 'ok' && (addonTip && level === 'warning' ? { ...tips.warning, body: 'Consider adjusting volume to avoid service interruption' } : tips[level])
  return (
    <div className="flex shrink-0 flex-col gap-2" style={{ width }}>
      <div
        role="meter"
        aria-label="Usage"
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit}
        className="flex h-1.5 w-full gap-1 overflow-hidden"
      >
        <span className="relative h-full flex-1 overflow-hidden rounded-full bg-[var(--ui-track-strong)]">
          <span
            className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700"
            style={{ width: `${pct}%`, background: fill[level] }}
          />
          {res > 0 && (
            <span className="absolute inset-y-0 rounded-full bg-fg-muted/60" style={{ left: `calc(${pct}% + 2px)`, width: `${res}%` }} />
          )}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <span className={cn('text-lg font-medium', text[level])}>{used.toLocaleString('en-US')}</span>
        <span className="text-xs text-fg-secondary">
          /{limit.toLocaleString('en-US')}
          {unit ? ` ${unit}` : ''}
        </span>
        {tip && (
          <Tooltip title={tip.title} content={tip.body}>
            {(p) => (
              <button type="button" aria-label={tip.title} {...p} className={cn('grid size-5 place-items-center', text[level])}>
                <Icon icon={Alert02Icon} size={16} />
              </button>
            )}
          </Tooltip>
        )}
        {!tip && reserved !== undefined && reserved > 0 && (
          <Tooltip content={`${reserved} more ${reserved === 1 ? 'request is' : 'requests are'} in review and will count when approved.`}>
            {(p) => (
              <button type="button" aria-label="Requests in review" {...p} className="grid size-5 place-items-center text-fg-secondary">
                <Icon icon={InformationCircleIcon} size={16} />
              </button>
            )}
          </Tooltip>
        )}
        <span className="ml-auto text-xs font-medium">{Math.round((used / limit) * 100)}%</span>
      </div>
    </div>
  )
}

/** Figma: "Billing / Usage item" — feature card: title + description left, usage bar and/or action right. */
export function UsageItem({
  title,
  description,
  children,
  index = 0,
}: {
  title: string
  description: string
  children?: ReactNode
  index?: number
}) {
  return (
    <section
      className="animate-enter stagger flex items-center gap-6 rounded-xl border border-line-brand bg-alpha-50 px-6 py-5"
      style={{ ['--i' as string]: index }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-base font-medium">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      {children}
    </section>
  )
}

export function UsageItemSkeleton() {
  return (
    <div className="flex items-center gap-6 rounded-xl border border-line bg-alpha-50 px-6 py-5" aria-hidden>
      <div className="flex flex-1 flex-col gap-2">
        <span className="skeleton h-4 w-56 rounded-sm" />
        <span className="skeleton h-3 w-96 rounded-sm" />
      </div>
      <div className="flex w-[300px] flex-col gap-2">
        <span className="skeleton h-1.5 w-full rounded-full" />
        <span className="skeleton h-4 w-20 rounded-sm" />
      </div>
    </div>
  )
}
