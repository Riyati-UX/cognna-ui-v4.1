import type { ReactNode } from 'react'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Empty / no results / error message used inside list & table containers
 * (Figma "Pattern / Organizations / List" State=Empty | No results | Error).
 * 40px icon tile (error = red tone), title Body/sm/medium, body Body/xs muted, one action.
 */
export function StateMessage({
  icon,
  tone = 'default',
  title,
  body,
  action,
}: {
  icon: IconSvgElement
  tone?: 'default' | 'error'
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="flex flex-col items-center gap-2 py-24 text-center"
    >
      <span
        className={cn(
          'mb-2 grid size-10 place-items-center rounded-full',
          tone === 'error'
            ? 'bg-[var(--tone-red-bg)] text-[var(--tone-red-fg)]'
            : 'bg-control-hover text-fg-secondary',
        )}
      >
        <Icon icon={icon} size={20} />
      </span>
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-sm text-xs text-fg-muted">{body}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
