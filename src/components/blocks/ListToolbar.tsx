import type { ReactNode } from 'react'
import {
  ArrowDown01Icon,
  Cancel01Icon,
  FileExportIcon,
  FilterHorizontalIcon,
  PlusSignIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'

/**
 * Figma: DS "Table Toolbar" as used in "Pattern / Organizations / List" (45:9504).
 * Container: ui/alpha-50, 1px border-brand, radius 20. Title + (count) · Search (320) · Filter · Export · Primary CTA.
 * Optional Filter bar below: chips "Label: Value ×" + uppercase red RESET.
 */
export interface FilterChip {
  key: string
  label: string
  value: string
}

export function ListToolbar({
  title,
  count,
  search,
  onSearch,
  searchPlaceholder,
  resultCount,
  filterMenu,
  filterActive,
  cta,
  onCta,
  chips = [],
  onRemoveChip,
  onResetChips,
}: {
  title: string
  /** Omit while loading / on error: the total is unknown. */
  count?: number
  search: string
  onSearch: (v: string) => void
  searchPlaceholder: string
  resultCount?: number
  filterMenu?: (close: () => void) => ReactNode
  filterActive?: boolean
  cta: string
  onCta?: () => void
  chips?: FilterChip[]
  onRemoveChip?: (key: string) => void
  onResetChips?: () => void
}) {
  const divider = (
    <span aria-hidden className="absolute top-1/2 left-0 h-6 w-px -translate-y-1/2 bg-line" />
  )
  const noResults = search !== '' && resultCount === 0
  return (
    <div className="relative z-10 rounded-2xl border border-line-brand bg-alpha-50">
      <div className="flex items-center gap-4 px-5 py-4">
        <h2 className="flex min-w-0 flex-1 items-center gap-2 text-lg">
          <span className="truncate font-medium">{title}</span>
          {count !== undefined && <span className="text-fg-muted">( {count} )</span>}
        </h2>
        <div className="flex items-center">
          <label
            className={cn(
              'relative flex h-10 w-80 items-center gap-2 rounded-[var(--input-radius)] pr-2 pl-3 text-fg-muted',
              search && 'border border-line-control',
              noResults && 'border-[var(--feedback-error-border)]',
            )}
          >
            {!search && divider}
            <Icon icon={Search01Icon} size={20} />
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted"
            />
            {search && (
              <>
                {resultCount !== undefined && (
                  <span
                    className={cn('shrink-0 text-xs', noResults ? 'text-error' : 'text-fg-muted')}
                  >
                    {resultCount} results
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearch('')}
                  className="grid size-5 place-items-center rounded-sm hover:bg-control-hover"
                >
                  <Icon icon={Cancel01Icon} size={14} />
                </button>
              </>
            )}
          </label>
          {filterMenu && (
            <Popover
              align="end"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  className={cn(
                    'relative flex h-10 items-center gap-2 rounded-md px-4 text-xs font-medium hover:bg-control-hover',
                    (open || filterActive) && 'bg-selected-wash',
                  )}
                >
                  {divider}
                  <Icon icon={FilterHorizontalIcon} size={20} /> Filter{' '}
                  <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {({ close }) => filterMenu(close)}
            </Popover>
          )}
          <button
            type="button"
            className="relative flex h-10 items-center gap-2 rounded-md px-4 text-xs font-medium hover:bg-control-hover"
          >
            {divider}
            <Icon icon={FileExportIcon} size={20} /> Export{' '}
            <Icon icon={ArrowDown01Icon} size={16} />
          </button>
        </div>
        <button
          type="button"
          onClick={onCta}
          className="ml-3 flex items-center gap-3 rounded-md bg-primary py-3 pr-6 pl-5 text-base font-medium hover:bg-primary-hover"
        >
          <Icon icon={PlusSignIcon} size={24} /> {cta}
        </button>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line-brand px-5 py-3">
          {chips.map((c) => (
            <span
              key={c.key}
              className="flex h-7 items-center gap-1 rounded-md border border-line-brand bg-selected-wash pr-1.5 pl-2.5 text-xs"
            >
              <span className="text-fg-muted">{c.label}:</span>
              <span className="font-medium">{c.value}</span>
              <button
                type="button"
                aria-label={`Remove ${c.label}: ${c.value}`}
                onClick={() => onRemoveChip?.(c.key)}
                className="grid size-5 place-items-center rounded-sm hover:bg-control-hover"
              >
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onResetChips}
            className="flex items-center gap-1 text-xs font-medium text-[var(--tone-red-fg)] uppercase"
          >
            <Icon icon={Cancel01Icon} size={16} /> Reset
          </button>
        </div>
      )}
    </div>
  )
}
