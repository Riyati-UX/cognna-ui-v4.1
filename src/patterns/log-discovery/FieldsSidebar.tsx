import { useState } from 'react'
import { ArrowDown01Icon, MinusSignIcon, PlusSignIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { LogSearchResult } from '@/mocks/investigate/logs'

/**
 * Fields sidebar: every log field with its count in the result; expand a field to see its top 5 values
 * (share bar) and add a value to the query as a filter (+) or an exclusion (−).
 */
export function FieldsSidebar({
  fields,
  total,
  loading,
  onFilter,
}: {
  fields?: LogSearchResult['fields']
  total: number
  loading?: boolean
  onFilter: (field: string, value: string, exclude: boolean) => void
}) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string[]>(['event.source'])
  const shown = (fields ?? []).filter((f) => f.field.includes(q.trim().toLowerCase()))
  return (
    <aside className="flex w-[280px] shrink-0 flex-col self-start rounded-[20px] border border-[var(--table-border)] bg-alpha-50" aria-label="Fields">
      <div className="flex flex-col gap-3 border-b border-[var(--table-border)] px-4 py-4">
        <h2 className="text-lg font-medium">Fields</h2>
        <label className="flex h-9 items-center gap-2 rounded-[var(--input-radius)] border border-line-control bg-inset px-3 text-fg-muted focus-within:border-line-focus">
          <Icon icon={Search01Icon} size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fields" aria-label="Search fields" className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted" />
        </label>
      </div>
      <ul className="flex flex-col py-2">
        {loading &&
          Array.from({ length: 9 }, (_, i) => (
            <li key={i} className="px-4 py-2">
              <div className="skeleton h-4 rounded-sm" style={{ width: `${50 + ((i * 23) % 40)}%` }} />
            </li>
          ))}
        {!loading && !shown.length && <li className="px-4 py-3 text-xs text-fg-muted">{fields?.length ? `No field matches “${q}”.` : 'Run a valid query to see its fields.'}</li>}
        {!loading &&
          shown.map((f) => {
            const isOpen = open.includes(f.field)
            const empty = f.count === 0
            return (
              <li key={f.field}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  disabled={empty}
                  onClick={() => setOpen((o) => (isOpen ? o.filter((x) => x !== f.field) : [...o, f.field]))}
                  className="flex h-9 w-full items-center gap-2 px-4 text-left font-mono text-xs transition-colors hover:bg-hover-wash disabled:cursor-default disabled:text-fg-disabled disabled:hover:bg-transparent"
                >
                  <Icon icon={ArrowDown01Icon} size={14} className={cn('shrink-0 transition-transform', !isOpen && '-rotate-90', empty && 'opacity-0')} />
                  <span className="flex-1 truncate">{f.field}</span>
                  <span className="font-sans text-fg-muted">{f.count}</span>
                </button>
                {isOpen && !empty && (
                  <ul className="animate-fade flex flex-col gap-1 px-4 pt-1 pb-3">
                    {f.top.map((v) => (
                      <li key={v.value} className="group flex flex-col gap-1 rounded-md px-2 py-1.5 hover:bg-hover-wash">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="flex-1 truncate text-fg" title={v.value}>
                            {v.value}
                          </span>
                          <span className="text-fg-muted">{Math.round((v.count / Math.max(1, total)) * 100)}%</span>
                          <button type="button" aria-label={`Filter for ${f.field} ${v.value}`} onClick={() => onFilter(f.field, v.value, false)} className="grid size-6 place-items-center rounded text-fg-secondary opacity-60 group-hover:opacity-100 hover:bg-control-hover hover:text-fg">
                            <Icon icon={PlusSignIcon} size={14} />
                          </button>
                          <button type="button" aria-label={`Filter out ${f.field} ${v.value}`} onClick={() => onFilter(f.field, v.value, true)} className="grid size-6 place-items-center rounded text-fg-secondary opacity-60 group-hover:opacity-100 hover:bg-control-hover hover:text-fg">
                            <Icon icon={MinusSignIcon} size={14} />
                          </button>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-control">
                          <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${(v.count / Math.max(1, total)) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
      </ul>
    </aside>
  )
}
