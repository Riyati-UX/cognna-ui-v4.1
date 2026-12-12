import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown01Icon, ArrowUp01Icon, Cancel01Icon, InformationCircleIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { ColumnFilterIcon } from '@/components/ui/ColumnFilterIcon'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { MultiSelectMenu, type Option } from '@/patterns/menus/MultiSelectMenu'

/**
 * Figma: "Table Block" (449:304937) as used by the Discover tables — Data Stream (Stream table),
 * Unmanaged IPs, Attack Surface (Seeds / History / Findings).
 *
 * The shared `TableBlock` has no sorting, expandable rows or column visibility, which these
 * screens need, so this local block adds them on the same DS anatomy:
 *  - Table Header Cell (402:369857): label · optional info icon · Filter button (shown on hover /
 *    while a filter is applied, opens Drop list / Panel multi select with Clear / Apply) · sort
 *    (Unsorted → Ascending → Descending), aria-sort.
 *  - Row states 64px, expandable detail row (Data Stream "Stream row" issue banner).
 *  - Filter chips + RESET, skeleton rows + loading footer, empty / no results / error states.
 *
 * Shared-component request: fold `sort`, `expanded` and `hidden` into TableBlock, then swap this out.
 */
export interface GridFilter<T> {
  value: (row: T) => string | string[]
  options?: Option[]
  search?: boolean
}

export interface GridColumn<T> {
  key: string
  header: string
  width?: string
  align?: 'left' | 'right'
  cell: (row: T) => ReactNode
  /** Sortable when given (value to compare). */
  sort?: (row: T) => string | number
  filter?: GridFilter<T>
  searchValue?: (row: T) => string
  /** Info icon next to the label (tooltip). */
  info?: string
}

export interface GridEmptyCopy {
  title?: string
  body?: string
  icon?: IconSvgElement
  action?: ReactNode
}

export type SortState = { key: string; dir: 'asc' | 'desc' } | null

interface Props<T> {
  columns: GridColumn<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  title?: ReactNode
  /** Shown as "Title ( n )"; defaults to the number of rows. */
  count?: number
  searchPlaceholder?: string
  noSearch?: boolean
  /** Toolbar actions after the search (each brings its own left divider). */
  toolbar?: ReactNode
  empty?: GridEmptyCopy
  error?: GridEmptyCopy
  initialFilters?: Record<string, string[]>
  initialQuery?: string
  initialSort?: SortState
  /** Column keys to hide (Default view · Columns). */
  hidden?: string[]
  /** Detail row under a row (null = none). */
  expanded?: (row: T) => ReactNode | null
  onRowClick?: (row: T) => void
  rowClassName?: (row: T) => string | undefined
  pageSize?: number
  /** Called with the rows after search / filters / sort (Export). */
  onVisibleRows?: (rows: T[]) => void
  /** Row key to bring into view once rows load (jumps to its page, e.g. ?expand=ds-009). */
  focusKey?: string
  className?: string
}

export function DataGrid<T>({
  columns: allColumns,
  rows,
  rowKey,
  status,
  onRetry,
  title,
  count,
  searchPlaceholder = 'Search',
  noSearch,
  toolbar,
  empty,
  error,
  initialFilters = {},
  initialQuery = '',
  initialSort = null,
  hidden = [],
  expanded,
  onRowClick,
  rowClassName,
  pageSize: initialPageSize = 8,
  onVisibleRows,
  focusKey,
  className,
}: Props<T>) {
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [filters, setFilters] = useState<Record<string, string[]>>(initialFilters)
  const [sort, setSort] = useState<SortState>(initialSort)
  const columns = allColumns.filter((c) => !hidden.includes(c.key))

  const optionsFor = (c: GridColumn<T>): Option[] => {
    if (c.filter?.options) return c.filter.options
    const vals = new Set<string>()
    rows?.forEach((r) => {
      const v = c.filter!.value(r)
      ;(Array.isArray(v) ? v : [v]).forEach((x) => x && vals.add(x))
    })
    return [...vals].sort().map((v) => ({ value: v, label: v }))
  }

  const activeFilters = Object.entries(filters).filter(([, v]) => v.length > 0)

  const filtered = useMemo(() => {
    if (!rows) return []
    const q = query.trim().toLowerCase()
    const out = rows.filter((r) => {
      if (q && !allColumns.some((c) => c.searchValue?.(r).toLowerCase().includes(q))) return false
      return Object.entries(filters).every(([key, vals]) => {
        if (!vals.length) return true
        const c = allColumns.find((x) => x.key === key)
        if (!c?.filter) return true
        const v = c.filter.value(r)
        return (Array.isArray(v) ? v : [v]).some((x) => vals.includes(x))
      })
    })
    const col = sort && allColumns.find((c) => c.key === sort.key)
    if (sort && col?.sort) {
      const get = col.sort
      out.sort((a, b) => {
        const x = get(a)
        const y = get(b)
        const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
        return sort.dir === 'asc' ? d : -d
      })
    }
    return out
  }, [rows, query, allColumns, filters, sort])

  useEffect(() => {
    onVisibleRows?.(filtered)
  }, [filtered, onVisibleRows])

  // Jump to the page holding `focusKey` once, when the rows first arrive.
  const focused = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!focusKey || focused.current === focusKey || status !== 'success') return
    const idx = filtered.findIndex((r) => rowKey(r) === focusKey)
    if (idx < 0) return
    focused.current = focusKey
    setPage(Math.floor(idx / pageSize) + 1)
  }, [focusKey, filtered, status, rowKey, pageSize])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages)
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize)
  const isEmpty = status === 'success' && rows?.length === 0

  const setFilter = (key: string, vals: string[]) => {
    setFilters((f) => ({ ...f, [key]: vals }))
    setPage(1)
  }
  const reset = () => {
    setFilters({})
    setPage(1)
  }
  const cycleSort = (key: string) =>
    setSort((s) => (s?.key !== key ? { key, dir: 'asc' } : s.dir === 'asc' ? { key, dir: 'desc' } : null))
  const optionLabel = (key: string, v: string) => {
    const c = allColumns.find((x) => x.key === key)
    return (c?.filter && optionsFor(c).find((o) => o.value === v)?.label) ?? v
  }

  return (
    <div className={cn('overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50', className)}>
      {(title !== undefined || !noSearch || toolbar) && (
        <div className="flex min-h-[80px] items-center gap-4 border-b border-[var(--table-border)] px-5 py-4">
          {title !== undefined && (
            <h2 className="flex items-center gap-2 text-lg font-medium whitespace-nowrap">
              {title}
              {status === 'success' && (
                <span className="font-normal text-fg-secondary">( {count ?? rows?.length ?? 0} )</span>
              )}
            </h2>
          )}
          <div className="ml-auto flex items-center">
            {!noSearch && (
              <label
                className={cn(
                  'relative flex h-10 w-80 items-center gap-2 rounded-[var(--input-radius)] pr-2 pl-4 text-fg-muted',
                  'before:absolute before:top-1/2 before:left-0 before:h-6 before:w-px before:-translate-y-1/2 before:bg-[var(--border-default)]',
                  'focus-within:ring-1 focus-within:ring-line-focus',
                  status === 'success' && !isEmpty && query && filtered.length === 0 && 'ring-1 ring-error-solid',
                )}
              >
                <Icon icon={Search01Icon} size={20} />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                  onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  disabled={status !== 'success' || isEmpty}
                  className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed"
                />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="grid size-6 place-items-center rounded-sm hover:bg-control-hover hover:text-fg">
                    <Icon icon={Cancel01Icon} size={16} />
                  </button>
                )}
              </label>
            )}
            {toolbar}
          </div>
        </div>
      )}

      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--table-border)] px-5 py-3" aria-label="Applied filters">
          {activeFilters.flatMap(([key, vals]) =>
            vals.map((v) => (
              <span key={`${key}:${v}`} className="animate-pop inline-flex h-8 items-center gap-2 rounded-md border border-line-brand bg-inset px-3 text-xs font-medium">
                {optionLabel(key, v)}
                <button
                  type="button"
                  aria-label={`Remove filter ${optionLabel(key, v)}`}
                  onClick={() => setFilter(key, vals.filter((x) => x !== v))}
                  className="text-fg-secondary hover:text-fg"
                >
                  <Icon icon={Cancel01Icon} size={14} />
                </button>
              </span>
            )),
          )}
          <button type="button" onClick={reset} className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-error uppercase hover:underline">
            <Icon icon={Cancel01Icon} size={14} /> Reset
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {columns.map((c) => (
                <HeaderCell
                  key={c.key}
                  column={c}
                  sort={sort?.key === c.key ? sort.dir : null}
                  onSort={c.sort && status === 'success' ? () => cycleSort(c.key) : undefined}
                  filterActive={(filters[c.key]?.length ?? 0) > 0}
                  filterMenu={
                    c.filter && status === 'success' && !isEmpty
                      ? (close) => (
                          <FilterMenu
                            label={c.header}
                            options={optionsFor(c)}
                            initial={filters[c.key] ?? []}
                            search={c.filter!.search}
                            onApply={(v) => {
                              setFilter(c.key, v)
                              close()
                            }}
                          />
                        )
                      : undefined
                  }
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {status === 'loading' &&
              Array.from({ length: 8 }, (_, i) => (
                <tr key={i} className="h-[var(--table-row-comfortable)] border-t border-[var(--table-border)]">
                  {columns.map((c) => (
                    <td key={c.key} className="px-[var(--inset-cell-x)]">
                      <div className={cn('skeleton rounded-sm', i % 3 === 2 ? 'h-5 w-12' : 'h-2.5 w-24 max-w-full')} style={{ animationDelay: `${i * 80}ms` }} />
                    </td>
                  ))}
                </tr>
              ))}
            {status === 'success' &&
              visible.map((row, i) => {
                const detail = expanded?.(row)
                return (
                  <Fragment key={rowKey(row)}>
                    <tr
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn(
                        'animate-enter stagger h-[var(--table-row-comfortable)] border-t border-[var(--table-border)] text-fg transition-colors',
                        onRowClick && 'cursor-pointer hover:bg-hover-wash',
                        rowClassName?.(row),
                      )}
                      style={{ ['--i' as string]: Math.min(i, 8) }}
                    >
                      {columns.map((c) => (
                        <td key={c.key} className={cn('px-[var(--inset-cell-x)] py-2', c.align === 'right' && 'text-right')} style={{ width: c.width }}>
                          {c.cell(row)}
                        </td>
                      ))}
                    </tr>
                    {detail && (
                      <tr className="animate-fade">
                        <td colSpan={columns.length} className="p-0">
                          {detail}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
          </tbody>
        </table>
      </div>

      {status === 'error' && (
        <TableEmptyState type="error" onAction={onRetry} actionLabel="Try again" title={error?.title} body={error?.body} icon={error?.icon} />
      )}
      {isEmpty && (
        <div className="flex flex-col items-center">
          <TableEmptyState type="no-records" title={empty?.title} body={empty?.body} icon={empty?.icon} />
          {empty?.action && <div className="-mt-10 pb-12">{empty.action}</div>}
        </div>
      )}
      {status === 'success' && !isEmpty && filtered.length === 0 &&
        (query ? (
          <TableEmptyState
            type="no-search-results"
            title={`No results for “${query}”`}
            body="Check the spelling or try a different search term."
            onAction={() => setQuery('')}
            actionLabel="Clear search"
          />
        ) : (
          <TableEmptyState type="no-filter-results" onAction={reset} actionLabel="Reset filters" />
        ))}

      {status === 'loading' && <LoadingFooter />}
      {status === 'success' && filtered.length > Math.min(8, pageSize) && (
        <Pagination
          bare
          page={current}
          pageSize={pageSize}
          pageSizes={[8, 16, 32]}
          total={filtered.length}
          onPage={setPage}
          onPageSize={(s) => {
            setPageSize(s)
            setPage(1)
          }}
        />
      )}
    </div>
  )
}

/** Figma: "Table Header Cell" (402:369857). */
function HeaderCell<T>({
  column: c,
  sort,
  onSort,
  filterActive,
  filterMenu,
}: {
  column: GridColumn<T>
  sort: 'asc' | 'desc' | null
  onSort?: () => void
  filterActive: boolean
  filterMenu?: (close: () => void) => ReactNode
}) {
  return (
    <th
      scope="col"
      style={{ width: c.width }}
      aria-sort={sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : c.sort ? 'none' : undefined}
      className="group h-[var(--table-header-comfortable)] border-b border-line-brand bg-[var(--table-head-bg)] px-[var(--inset-cell-x)] text-left font-normal"
    >
      <div className={cn('flex items-center gap-2', c.align === 'right' && 'flex-row-reverse')}>
        {onSort ? (
          <button
            type="button"
            onClick={onSort}
            aria-label={`Sort by ${c.header}${sort ? (sort === 'asc' ? ', ascending' : ', descending') : ''}`}
            className={cn(
              'group/sort flex min-w-0 flex-1 items-center gap-1 text-xs text-[var(--table-head-text)] outline-none hover:text-fg focus-visible:underline',
              c.align === 'right' && 'flex-row-reverse',
            )}
          >
            <span className="truncate">{c.header}</span>
            <Icon
              icon={sort === 'desc' ? ArrowDown01Icon : ArrowUp01Icon}
              size={14}
              className={cn('shrink-0 transition-opacity', sort ? 'text-fg opacity-100' : 'opacity-40 group-hover/sort:opacity-80')}
            />
          </button>
        ) : (
          <span className={cn('min-w-0 flex-1 truncate text-xs text-[var(--table-head-text)]', c.align === 'right' && 'text-right')}>{c.header}</span>
        )}
        {c.info && (
          <Tooltip content={c.info}>
            {(p) => (
              <button type="button" aria-label={`About ${c.header}`} {...p} className="grid text-fg-muted hover:text-fg">
                <Icon icon={InformationCircleIcon} size={16} />
              </button>
            )}
          </Tooltip>
        )}
        {filterMenu ? (
          <Popover
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-label={`Filter ${c.header}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-pressed={filterActive}
                onClick={toggle}
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-sm',
                  filterActive || open ? 'bg-[var(--surface-selected)] text-fg' : 'text-fg-muted hover:text-fg-secondary',
                )}
              >
                <ColumnFilterIcon />
              </button>
            )}
          >
            {({ close }) => filterMenu(close)}
          </Popover>
        ) : (
          c.filter && (
            <span className="shrink-0 text-fg-muted opacity-50">
              <ColumnFilterIcon />
            </span>
          )
        )}
      </div>
    </th>
  )
}

function FilterMenu({
  label,
  options,
  initial,
  search,
  onApply,
}: {
  label: string
  options: Option[]
  initial: string[]
  search?: boolean
  onApply: (v: string[]) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <div className="animate-pop origin-top-left">
      <MultiSelectMenu
        options={options}
        value={value}
        onChange={setValue}
        onApply={onApply}
        footer="apply"
        footerLayout="fill"
        search={search ? 'Search' : false}
        selectAll={search}
        label={`Filter ${label}`}
        width={260}
      />
    </div>
  )
}

/** Table Footer · Loading (controls disabled + spinner). */
function LoadingFooter() {
  return (
    <div className="flex items-center justify-between border-t border-[var(--table-border)] px-5 py-3 opacity-50" aria-hidden>
      <div className="flex items-center gap-1 text-sm">
        {['‹', '1', '2', '3', '4', '5', '…', '12', '›'].map((x, i) => (
          <span key={i} className="grid h-9 min-w-9 place-items-center">
            {x}
          </span>
        ))}
        <span className="ml-2 size-4 animate-spin rounded-full border-2 border-fg-muted border-t-transparent" />
      </div>
      <div className="flex items-center gap-4 text-xs text-fg-muted">
        <span>Loading entries…</span>
        <span className="h-9 rounded-md border border-line px-3 leading-9">Show 8</span>
      </div>
    </div>
  )
}

/** Toolbar action (Table Toolbar Action 260:42549) — ghost button with its own left divider. */
export function ToolbarDivider({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex items-center pl-2 before:absolute before:top-1/2 before:left-0 before:h-6 before:w-px before:-translate-y-1/2 before:bg-[var(--border-default)]">
      {children}
    </div>
  )
}
