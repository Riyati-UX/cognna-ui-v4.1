import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: DS "Pagination" (Table Pagination Item + Table Page Size) as in "Pattern / Organizations / List".
 * Bar: ui/alpha-50, 1px border-brand, radius 20. Pages 36px (active = primary, radius 4),
 * prev/next bordered on cognna-dark (radius 8, disabled 50%). Range text + "Show N" page size.
 */
function pageList(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  loading,
  pageSizes = [8, 16, 32],
  bare,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
  onPageSize?: (s: number) => void
  loading?: boolean
  pageSizes?: number[]
  /** Inside a Table Block: no own border / background (the table container carries them). */
  bare?: boolean
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const arrow =
    'grid size-9 place-items-center rounded-md border border-line bg-[var(--cognna-brand-cognna-dark)] disabled:opacity-50'
  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex items-center justify-between px-5 py-3',
        bare ? 'border-t border-[var(--table-border)]' : 'rounded-2xl border border-line-brand bg-alpha-50',
        loading && 'pointer-events-none opacity-50',
      )}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          className={arrow}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <Icon icon={ArrowLeft01Icon} size={20} />
        </button>
        {pageList(page, pages).map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="grid h-9 min-w-9 place-items-center text-sm font-medium">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              aria-current={p === page ? 'page' : undefined}
              onClick={() => onPage(p)}
              className={cn(
                'h-9 min-w-9 rounded-sm px-3.5 text-sm font-medium',
                p === page ? 'bg-primary' : 'hover:bg-control-hover',
              )}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          className={arrow}
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          <Icon icon={ArrowRight01Icon} size={20} />
        </button>
      </div>
      <div className="flex items-center gap-4 text-xs text-fg-muted">
        <span>
          Showing {from} to {to} of {total} entries
        </span>
        <label className="relative flex h-9 items-center gap-2 rounded-md border border-line bg-[var(--cognna-brand-cognna-dark)] pr-2 pl-3 text-xs font-medium text-fg">
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSize?.(Number(e.target.value))}
            className="appearance-none bg-transparent pr-5 outline-none"
          >
            {pageSizes.map((s) => (
              <option key={s} value={s} className="bg-raised">
                Show {s}
              </option>
            ))}
          </select>
          <Icon icon={ArrowDown01Icon} size={20} className="pointer-events-none absolute right-2" />
        </label>
      </div>
    </nav>
  )
}
