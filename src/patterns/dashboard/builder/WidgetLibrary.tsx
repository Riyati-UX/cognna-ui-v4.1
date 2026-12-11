import { useState } from 'react'
import { DashboardSquare02Icon, Loading03Icon, SparklesIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import {
  libraryCategory,
  libraryDescription,
  libraryOrder,
  widgetCatalog,
  type LibraryCategory,
  type WidgetId,
} from '@/mocks/data/dashboard'

export const DRAG_TYPE = 'application/x-cognna-widget'

/**
 * Figma: AI Custom Dashboards › "Widget library" (300 wide, 232:16233). "Describe a widget for
 * Cognna AI" (typing filters the list; Enter asks Cognna AI to add one), widgets grouped by
 * category (INVENTORY / THREATS / ACTIVITIES / TELEMETRY / IDENTITY), "Click or drag widgets onto
 * the canvas". Cards are buttons (click adds) and drag sources (drop on the canvas).
 */
export function WidgetLibrary({
  onAdd,
  onAsk,
  asking,
  disabled,
  disabledReason,
  onDragState,
  className,
}: {
  onAdd: (id: WidgetId) => void
  onAsk: (prompt: string) => void
  asking: boolean
  disabled?: boolean
  disabledReason?: string
  onDragState: (id: WidgetId | null) => void
  className?: string
}) {
  const [q, setQ] = useState('')
  const match = (id: WidgetId) => {
    const t = q.trim().toLowerCase()
    return (
      !t ||
      `${widgetCatalog[id].title} ${libraryDescription(id)} ${libraryCategory(id)}`
        .toLowerCase()
        .includes(t)
    )
  }
  const cats: LibraryCategory[] = ['Inventory', 'Threats', 'Activities', 'Telemetry', 'Identity']
  const groups = cats
    .map((c) => ({ c, ids: libraryOrder.filter((id) => libraryCategory(id) === c && match(id)) }))
    .filter((g) => g.ids.length)

  return (
    <aside
      aria-label="Widget library"
      className={cn(
        'flex w-[300px] shrink-0 flex-col gap-4 rounded-2xl border border-line-brand bg-alpha-50 p-4 backdrop-blur-[6px]',
        className,
      )}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (q.trim() && !asking && !disabled) onAsk(q.trim())
        }}
        className="flex h-10 items-center gap-2 rounded-[var(--input-radius)] border border-line-control bg-inset px-3 focus-within:border-line-focus"
      >
        <Icon
          icon={asking ? Loading03Icon : SparklesIcon}
          size={16}
          className={cn('shrink-0 text-fg-secondary', asking && 'animate-spin')}
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Describe a widget for Cognna AI"
          aria-label="Describe a widget for Cognna AI, or filter the library"
          className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
        />
      </form>
      {disabled && disabledReason && (
        <p className="rounded-md bg-[var(--tone-yellow-bg)] px-3 py-2 text-xs text-[var(--tone-yellow-fg)]">
          {disabledReason}
        </p>
      )}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
        {groups.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <p className="text-sm font-medium">No widget matches “{q}”</p>
            <p className="text-xs text-fg-muted">
              Press Enter and Cognna AI will build it for you.
            </p>
          </div>
        )}
        {groups.map((g) => (
          <section key={g.c} aria-label={g.c} className="flex flex-col gap-2">
            <h3 className="text-xs font-medium tracking-wide text-fg-secondary uppercase">{g.c}</h3>
            {g.ids.map((id, i) => (
              <button
                key={id}
                type="button"
                draggable={!disabled}
                disabled={disabled}
                onClick={() => onAdd(id)}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_TYPE, id)
                  e.dataTransfer.effectAllowed = 'copy'
                  onDragState(id)
                }}
                onDragEnd={() => onDragState(null)}
                aria-label={`Add ${widgetCatalog[id].title} to the canvas`}
                className="animate-enter stagger group flex cursor-grab items-center gap-3 rounded-lg bg-[var(--surface-hover-wash)] px-3 py-3 text-left transition-[background-color,transform] hover:bg-selected active:cursor-grabbing active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                style={{ ['--i' as string]: i }}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-inset text-[var(--tone-blue-fg)]">
                  <Icon icon={DashboardSquare02Icon} size={16} />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{widgetCatalog[id].title}</span>
                  <span className="line-clamp-2 text-xs text-fg-muted">
                    {libraryDescription(id)}
                  </span>
                </span>
              </button>
            ))}
          </section>
        ))}
      </div>
      <p className="text-xs text-fg-muted">Click or drag widgets onto the canvas</p>
    </aside>
  )
}
