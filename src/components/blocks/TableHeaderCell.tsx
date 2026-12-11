import { useState, type ReactNode } from 'react'
import { ColumnFilterIcon } from '@/components/ui/ColumnFilterIcon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'

/**
 * Figma: "Pattern / Table / Header cell" (53:30252) on DS "Table Header Cell" (402:369857).
 * Filter=None (muted icon) · Hover (header hover wash, icon secondary) · Active (filter applied: icon selected).
 * Clicking the icon opens a Drop list / Panel (multi select) anchored under the column.
 * 56px high, table-head-bg, 1px border-brand bottom, Body/xs/regular label.
 */
export function TableHeaderCell({
  label,
  name,
  width,
  active = false,
  filterMenu,
}: {
  label: ReactNode
  /** Accessible name for the filter button when label is not a string. */
  name?: string
  width?: number | string
  active?: boolean
  filterMenu?: (close: () => void) => ReactNode
}) {
  const [hover, setHover] = useState(false)
  return (
    <th
      scope="col"
      style={{ width }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={cn(
        'h-[var(--table-header-comfortable)] border-b border-line-brand bg-[var(--table-head-bg)] px-[var(--inset-cell-x)] text-left font-normal',
        hover &&
          !active &&
          'bg-[linear-gradient(var(--ui-control-hover),var(--ui-control-hover)),linear-gradient(var(--table-head-bg),var(--table-head-bg))]',
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex-1 truncate text-xs text-[var(--table-head-text)]">{label}</span>
        {filterMenu ? (
          <Popover
            align="start"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-label={`Filter ${name ?? (typeof label === 'string' ? label : '')}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-pressed={active}
                onClick={toggle}
                className={cn(
                  'grid size-6 place-items-center rounded-sm',
                  active || open
                    ? 'bg-[var(--surface-selected)] text-fg'
                    : hover
                      ? 'text-fg-secondary'
                      : 'text-fg-muted',
                )}
              >
                <ColumnFilterIcon />
              </button>
            )}
          >
            {({ close }) => filterMenu(close)}
          </Popover>
        ) : (
          <span className="text-fg-muted">
            <ColumnFilterIcon />
          </span>
        )}
      </div>
    </th>
  )
}
