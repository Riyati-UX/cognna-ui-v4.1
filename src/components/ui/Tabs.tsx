import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Figma: "Tabs Block" / "Tabs / Bar" (2615:2646 · 2615:1200).
 * - pill: separate rounded buttons, selected = primary (View Organization tabs, My Organization).
 * - line: underlined tabs on a border (side panels, notifications, Plan & Billing).
 * Arrow keys move between tabs (roving tabindex). A tab can carry a badge (count or "New").
 */
export interface TabItem<T extends string> {
  id: T
  label: ReactNode
  badge?: ReactNode
  disabled?: boolean
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = 'pill',
  label,
  className,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (id: T) => void
  variant?: 'pill' | 'line'
  label: string
  className?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const move = (from: number, dir: 1 | -1) => {
    const enabled = items.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0)
    const pos = enabled.indexOf(from)
    const next = enabled[(pos + dir + enabled.length) % enabled.length]
    refs.current[next]?.focus()
    onChange(items[next].id)
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('flex', variant === 'pill' ? 'flex-wrap gap-2' : 'gap-1 border-b border-[var(--tabs-list-border)]', className)}
    >
      {items.map((t, i) => {
        const on = t.id === value
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            disabled={t.disabled}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') move(i, 1)
              if (e.key === 'ArrowLeft') move(i, -1)
            }}
            className={cn(
              'inline-flex items-center gap-2 font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
              variant === 'pill'
                ? cn(
                    'h-[52px] rounded-[var(--radius-lg,12px)] border px-6 text-base',
                    on ? 'border-primary bg-primary text-fg' : 'border-line-brand bg-alpha-50 text-fg hover:bg-control-hover',
                  )
                : cn(
                    'relative h-11 px-4 text-sm',
                    on
                      ? 'text-fg after:absolute after:inset-x-0 after:bottom-[-1px] after:h-0.5 after:bg-line-focus'
                      : 'text-fg-muted hover:text-fg-secondary',
                  ),
            )}
          >
            {t.label}
            {t.badge !== undefined && t.badge !== null && t.badge !== false && (
              <span className="rounded-md bg-fg px-1.5 py-0.5 text-xs font-medium text-[var(--surface-page)]">{t.badge}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
