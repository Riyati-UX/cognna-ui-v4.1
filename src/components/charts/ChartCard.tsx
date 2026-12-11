import type { ReactNode } from 'react'
import { AlertCircleIcon, ChartLineData02Icon, InformationCircleIcon, RefreshIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'

export type ChartStatus = 'loading' | 'error' | 'empty' | 'success'

/**
 * Figma: "Chart / Card" (418:93983) — the Charts block.
 * Surface ui/alpha-50 + brand stroke, radius 2xl, clips. Header = "Section / Header" Type=Standard
 * (bubble-outline-hover band, min 56, px 20 py 12, title Body/base/medium, subtitle Body/sm muted,
 * Info → Tooltip / Rich, More). Body padding 24 with "Chart / Body".
 * States use "Chart / State" (Empty / Loading / Error) at the same height, so the grid never jumps.
 * Motion: card rises in (staggered by `index`), lifts on hover.
 */
export function ChartCard({
  title,
  subtitle,
  info,
  status = 'success',
  onRetry,
  empty,
  menu,
  index = 0,
  className,
  bodyClassName,
  children,
}: {
  title: string
  subtitle?: string
  info?: string
  status?: ChartStatus
  onRetry?: () => void
  empty?: { title: string; body: string }
  menu?: ReactNode
  index?: number
  className?: string
  bodyClassName?: string
  children?: ReactNode
}) {
  return (
    <section
      aria-label={title}
      aria-busy={status === 'loading' || undefined}
      className={cn(
        'group/card lift animate-enter stagger relative flex min-w-0 flex-col overflow-visible rounded-2xl border border-[var(--tone-blue-border)] bg-alpha-50 backdrop-blur-[6px] hover:border-[var(--tone-blue-solid)]',
        className,
      )}
      style={{ ['--i' as string]: index }}
    >
      <header className="flex min-h-14 items-center gap-4 rounded-t-2xl border-b border-[var(--tone-blue-border)] bg-[var(--ui-bubble-outline-hover)] px-5 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-medium">{title}</h3>
            {info && (
              <Tooltip title={title} content={info}>
                {(p) => (
                  <button type="button" aria-label={`About ${title}`} {...p} className="grid size-6 place-items-center rounded-sm text-fg-secondary hover:text-fg">
                    <Icon icon={InformationCircleIcon} size={16} />
                  </button>
                )}
              </Tooltip>
            )}
          </div>
          {subtitle && <p className="truncate text-sm text-fg-muted">{subtitle}</p>}
        </div>
        {menu}
      </header>
      <div className={cn('flex flex-1 flex-col p-6', bodyClassName)}>
        {status === 'success' ? children : <ChartState status={status} onRetry={onRetry} empty={empty} />}
      </div>
    </section>
  )
}

/** Figma: "Chart / State" — Loading (skeleton plot), Empty, Error (+ Retry). Fills the body height. */
export function ChartState({
  status,
  onRetry,
  empty,
}: {
  status: Exclude<ChartStatus, 'success'>
  onRetry?: () => void
  empty?: { title: string; body: string }
}) {
  if (status === 'loading')
    return (
      <div className="flex min-h-[260px] flex-1 flex-col justify-end gap-4" role="status" aria-label="Loading chart">
        <div className="flex flex-1 items-end gap-3">
          {[55, 80, 40, 95, 65, 75, 45].map((h, i) => (
            <span key={i} className="skeleton flex-1 rounded-md" style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }} />
          ))}
        </div>
        <div className="flex gap-4">
          <span className="skeleton h-3 w-20" />
          <span className="skeleton h-3 w-16" />
          <span className="skeleton h-3 w-24" />
        </div>
        <p className="text-center text-xs text-fg-muted">Loading chart data…</p>
      </div>
    )
  const error = status === 'error'
  return (
    <div role={error ? 'alert' : 'status'} className="animate-fade flex min-h-[260px] flex-1 flex-col items-center justify-center gap-2 text-center">
      <span
        className={cn(
          'mb-1 grid size-10 place-items-center rounded-full',
          error ? 'bg-[var(--tone-red-bg)] text-[var(--tone-red-fg)]' : 'bg-control-hover text-fg-secondary',
        )}
      >
        <Icon icon={error ? AlertCircleIcon : ChartLineData02Icon} size={20} />
      </span>
      <p className="text-sm font-medium">{error ? 'Couldn’t load this chart' : (empty?.title ?? 'No data yet')}</p>
      <p className="max-w-[300px] text-xs text-fg-muted">
        {error ? 'The analytics service didn’t respond. Your filters are kept.' : (empty?.body ?? 'Data appears here once Cognna receives telemetry for this period.')}
      </p>
      {error && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 flex h-8 items-center gap-2 rounded-md border border-line-overlay px-3 text-sm font-medium transition-colors hover:bg-control-hover"
        >
          <Icon icon={RefreshIcon} size={16} />
          Retry
        </button>
      )}
    </div>
  )
}
