import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown01Icon, ArrowUp01Icon, Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { MultiSelectMenu, type Option } from '@/patterns/menus/MultiSelectMenu'
import { Pagination } from './Pagination'
import { TableEmptyState } from './TableEmptyState'
import { TableHeaderCell } from './TableHeaderCell'

/**
 * Figma: Table Block (Tables page 5:102) — title + count, Table Search, toolbar actions,
 * filter chips + RESET, Table Header Cell (column filter ▲▼), Table Row, Pagination (4687:152785).
 * DS rules: container has NO surface/card background — ui/alpha-50 fill, table/border 1px, radius 20.
 * Every table filters by column ("Column filter · Flow"): give a column `filter` and its header gets
 * the filter button, a multi-select with Clear / Apply, and chips above the rows.
 * States: loading (skeleton rows), empty, no search results, no filter results, error.
 */
export interface ColumnFilter<T> {
  /** Value(s) of the row for this column. */
  value: (row: T) => string | string[]
  /** Fixed options; default = distinct values in the rows. */
  options?: Option[]
  /** Search box inside the filter menu (long lists, e.g. Organization). */
  search?: boolean
}

export interface Column<T> {
  key: string
  /** Text or a node (e.g. a select-all checkbox). Give `label` when it isn't a string. */
  header: ReactNode
  /** Accessible name when `header` is not a string. */
  label?: string
  width?: string
  align?: 'left' | 'center' | 'right'
  cell: (row: T) => ReactNode
  searchValue?: (row: T) => string
  filter?: ColumnFilter<T>
  /** Makes the header sortable (click: ascending → descending → off). */
  sort?: (row: T) => string | number
}

export interface TableEmptyCopy {
  title?: string
  body?: string
  icon?: IconSvgElement
  action?: ReactNode
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  pageSize?: number
  pageSizes?: number[]
  /** Toolbar actions on the right of the search (Export, primary button …). */
  toolbar?: ReactNode
  onRowClick?: (row: T) => void
  searchPlaceholder?: string
  /** Header title, e.g. "Users"; count shows as "Users ( 3 )". */
  title?: ReactNode
  count?: number
  /** Hide the search box. */
  noSearch?: boolean
  /** Screen-specific copy for the empty (no records) state. */
  empty?: TableEmptyCopy
  /** Screen-specific copy for the error state. */
  error?: TableEmptyCopy
  /** Initial column filters, e.g. { status: ['Active'] } (review a filtered state from a link). */
  initialFilters?: Record<string, string[]>
  /** Highlight a row (selected / just changed). */
  rowClassName?: (row: T) => string | undefined
  /** Screen-specific copy for "no search results". */
  noResults?: (query: string) => { title: string; body?: string }
  /** Row under the header (e.g. a bulk-action bar while rows are selected). */
  subHeader?: ReactNode
  className?: string
}

export function TableBlock<T>({
  columns,
  rows,
  rowKey,
  status,
  onRetry,
  pageSize: initialPageSize = 8,
  pageSizes = [8, 16, 32],
  toolbar,
  onRowClick,
  searchPlaceholder = 'Search',
  title,
  count,
  noSearch,
  empty,
  error,
  initialFilters = {},
  rowClassName,
  noResults,
  subHeader,
  className,
}: Props<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [filters, setFilters] = useState<Record<string, string[]>>(initialFilters)

  const filterOptions = (c: Column<T>): Option[] => {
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
    return rows.filter((r) => {
      if (q && !columns.some((c) => c.searchValue?.(r).toLowerCase().includes(q))) return false
      return activeFilters.every(([key, vals]) => {
        const c = columns.find((x) => x.key === key)
        if (!c?.filter) return true
        const v = c.filter.value(r)
        return (Array.isArray(v) ? v : [v]).some((x) => vals.includes(x))
      })
    })
  }, [rows, query, columns, filters])

  const sorted = useMemo(() => {
    const c = sort && columns.find((x) => x.key === sort.key)
    if (!c?.sort) return filtered
    const k = c.sort
    const m = sort!.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const x = k(a), y = k(b)
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * m
    })
  }, [filtered, sort, columns])

  const headerLabel = (c: Column<T>) => {
    if (!c.sort) return c.header
    const on = sort?.key === c.key ? sort.dir : null
    const name = c.label ?? (typeof c.header === 'string' ? c.header : c.key)
    return (
      <button
        type="button"
        onClick={() => setSort(on === 'asc' ? { key: c.key, dir: 'desc' } : on === 'desc' ? null : { key: c.key, dir: 'asc' })}
        aria-label={`Sort by ${name}${on ? (on === 'asc' ? ', ascending' : ', descending') : ''}`}
        className="group inline-flex items-center gap-1 rounded-sm hover:text-fg"
      >
        {c.header}
        <Icon
          icon={on === 'desc' ? ArrowDown01Icon : ArrowUp01Icon}
          size={14}
          className={cn('transition-opacity', on ? 'text-fg opacity-100' : 'opacity-40 group-hover:opacity-80')}
        />
      </button>
    )
  }

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages)
  const visible = sorted.slice((current - 1) * pageSize, current * pageSize)
  const optionLabel = (key: string, v: string) =>
    filterOptions(columns.find((c) => c.key === key)!).find((o) => o.value === v)?.label ?? v

  const setFilter = (key: string, vals: string[]) => {
    setFilters((f) => ({ ...f, [key]: vals }))
    setPage(1)
  }
  const reset = () => {
    setFilters({})
    setPage(1)
  }

  const hasHeader = title !== undefined || !noSearch || toolbar
  const isEmpty = status === 'success' && rows?.length === 0

  return (
    <div className={cn('overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50', className)}>
      {hasHeader && (
        <div className="flex min-h-[80px] items-center gap-4 border-b border-[var(--table-border)] px-5 py-4">
          {title !== undefined && (
            <h2 className="flex items-center gap-2 text-lg font-medium whitespace-nowrap">
              {title}
              {count !== undefined && status === 'success' && (
                <span className="font-normal text-fg-secondary">( {count} )</span>
              )}
            </h2>
          )}
          <div className="ml-auto flex items-center gap-4">
            {!noSearch && (
              <label className="flex h-[var(--control-height-md)] w-72 items-center gap-2 border-l border-line pl-4 text-fg-muted">
                <Icon icon={Search01Icon} size={20} />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
                  disabled={status !== 'success' || isEmpty}
                />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="text-fg-muted hover:text-fg">
                    <Icon icon={Cancel01Icon} size={16} />
                  </button>
                )}
              </label>
            )}
            {toolbar && <div className="flex items-center gap-3 border-l border-line pl-4">{toolbar}</div>}
          </div>
        </div>
      )}

      {subHeader}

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
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {columns.map((c) =>
                c.filter ? (
                  <TableHeaderCell
                    key={c.key}
                    label={headerLabel(c)}
                    name={c.label ?? (typeof c.header === 'string' ? c.header : undefined)}
                    width={c.width}
                    active={(filters[c.key]?.length ?? 0) > 0}
                    filterMenu={(close) => (
                      <FilterMenu
                        options={filterOptions(c)}
                        initial={filters[c.key] ?? []}
                        search={c.filter!.search}
                        onApply={(v) => {
                          setFilter(c.key, v)
                          close()
                        }}
                        label={`Filter ${c.label ?? (typeof c.header === 'string' ? c.header : c.key)}`}
                      />
                    )}
                  />
                ) : (
                  <th
                    key={c.key}
                    scope="col"
                    style={{ width: c.width }}
                    className={cn(
                      'h-[var(--table-header-comfortable)] border-b border-line-brand bg-[var(--table-head-bg)] px-[var(--inset-cell-x)] text-xs font-normal text-[var(--table-head-text)]',
                      c.align === 'center' ? 'text-center' : c.align === 'right' ? 'text-right' : 'text-left',
                    )}
                  >
                    {headerLabel(c)}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {status === 'loading' &&
              Array.from({ length: Math.min(pageSize, 6) }, (_, i) => (
                <tr key={i} className="h-[var(--table-row-comfortable)] border-t border-[var(--table-border)]">
                  {columns.map((c) => (
                    <td key={c.key} className="px-[var(--inset-cell-x)]">
                      <div className="skeleton h-3 w-3/4 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
                    </td>
                  ))}
                </tr>
              ))}
            {status === 'success' &&
              visible.map((row, i) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'animate-enter stagger h-[var(--table-row-comfortable)] border-t border-[var(--table-border)] text-fg-secondary transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-hover-wash',
                    rowClassName?.(row),
                  )}
                  style={{ ['--i' as string]: Math.min(i, 8) }}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn('px-[var(--inset-cell-x)] py-2', c.align === 'center' ? 'text-center' : c.align === 'right' ? 'text-right' : '')}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {status === 'error' && (
        <TableEmptyState type="error" onAction={onRetry} title={error?.title} body={error?.body} icon={error?.icon} />
      )}
      {isEmpty &&
        (empty?.action ? (
          <div className="flex flex-col items-center">
            <TableEmptyState type="no-records" title={empty.title} body={empty.body} icon={empty.icon} />
            <div className="-mt-10 pb-12">{empty.action}</div>
          </div>
        ) : (
          <TableEmptyState type="no-records" title={empty?.title} body={empty?.body} icon={empty?.icon} />
        ))}
      {status === 'success' && rows && rows.length > 0 && filtered.length === 0 &&
        (query ? (
          <TableEmptyState
            type="no-search-results"
            title={noResults?.(query).title ?? `No results for “${query}”`}
            body={noResults ? noResults(query).body : 'Check the spelling or try a different search term.'}
            onAction={() => setQuery('')}
            actionLabel="Clear search"
          />
        ) : (
          <TableEmptyState type="no-filter-results" onAction={reset} actionLabel="Reset filters" />
        ))}

      {status === 'success' && filtered.length > Math.min(...pageSizes, pageSize) && (
        <Pagination
          bare
          page={current}
          pageSize={pageSize}
          pageSizes={pageSizes}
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

/** Column filter: Drop list / Panel multi select with Clear / Apply (batch). */
function FilterMenu({
  options,
  initial,
  search,
  onApply,
  label,
}: {
  options: Option[]
  initial: string[]
  search?: boolean
  onApply: (v: string[]) => void
  label: string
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
        label={label}
        width={search ? 260 : 220}
      />
    </div>
  )
}
