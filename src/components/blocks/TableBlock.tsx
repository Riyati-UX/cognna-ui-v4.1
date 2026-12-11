import { useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft01Icon, ArrowRight01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { TableEmptyState } from './TableEmptyState'

/**
 * Figma: Table Block (Tables page 5:102) — Table Row, Table Column, Table Header Cell,
 * Table Search, Table Footer, Pagination (4687:152785).
 * DS rules: container has NO surface/card background — ui/alpha-50 fill, table/border 1px, radius 20.
 * States: loading (skeleton rows), empty, no search results, error.
 */
export interface Column<T> {
  key: string
  header: string
  width?: string
  cell: (row: T) => ReactNode
  searchValue?: (row: T) => string
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  pageSize?: number
  toolbar?: ReactNode
  onRowClick?: (row: T) => void
  searchPlaceholder?: string
}

export function TableBlock<T>({
  columns,
  rows,
  rowKey,
  status,
  onRetry,
  pageSize = 10,
  toolbar,
  onRowClick,
  searchPlaceholder = 'Search',
}: Props<T>) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    if (!rows) return []
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => columns.some((c) => c.searchValue?.(r).toLowerCase().includes(q)))
  }, [rows, query, columns])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages - 1)
  const visible = filtered.slice(current * pageSize, current * pageSize + pageSize)

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--table-border)] bg-alpha-50">
      <div className="flex items-center gap-3 p-4">
        <label className="flex h-[var(--control-height-md)] w-80 items-center gap-2 rounded-[var(--input-radius)] border border-line-control px-[var(--input-px)] text-fg-muted focus-within:border-line-focus">
          <Icon icon={Search01Icon} size={16} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(0)
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
            disabled={status !== 'success'}
          />
        </label>
        <div className="ml-auto flex items-center gap-3">{toolbar}</div>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="h-[var(--table-header-comfortable)] bg-[var(--table-head-bg)] text-left text-[var(--table-head-text)]">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                style={{ width: c.width }}
                className="px-[var(--inset-cell-x)] font-medium"
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {status === 'loading' &&
            Array.from({ length: 6 }, (_, i) => (
              <tr
                key={i}
                className="h-[var(--table-row-comfortable)] border-t border-[var(--table-border)]"
              >
                {columns.map((c) => (
                  <td key={c.key} className="px-[var(--inset-cell-x)]">
                    <div className="h-3 w-3/4 animate-pulse rounded-sm bg-control-hover" />
                  </td>
                ))}
              </tr>
            ))}
          {status === 'success' &&
            visible.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'h-[var(--table-row-comfortable)] border-t border-[var(--table-border)] text-fg-secondary',
                  onRowClick && 'cursor-pointer hover:bg-hover-wash',
                )}
              >
                {columns.map((c) => (
                  <td key={c.key} className="px-[var(--inset-cell-x)]">
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>

      {status === 'error' && <TableEmptyState type="error" onAction={onRetry} />}
      {status === 'success' && rows?.length === 0 && <TableEmptyState type="no-records" />}
      {status === 'success' && rows && rows.length > 0 && filtered.length === 0 && (
        <TableEmptyState
          type="no-search-results"
          onAction={() => setQuery('')}
          actionLabel="Clear search"
        />
      )}

      {status === 'success' && filtered.length > 0 && (
        <div className="flex items-center justify-between border-t border-[var(--table-border)] px-4 py-3 text-sm text-fg-muted">
          <span>
            {current * pageSize + 1}–{Math.min((current + 1) * pageSize, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              aria-label="Previous page"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              className="grid size-8 place-items-center rounded-md hover:bg-control-hover disabled:opacity-40"
            >
              <Icon icon={ArrowLeft01Icon} size={16} />
            </button>
            <span className="px-2">
              Page {current + 1} of {pages}
            </span>
            <button
              aria-label="Next page"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
              className="grid size-8 place-items-center rounded-md hover:bg-control-hover disabled:opacity-40"
            >
              <Icon icon={ArrowRight01Icon} size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
