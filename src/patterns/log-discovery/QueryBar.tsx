import { useState, type ReactNode } from 'react'
import { ArrowDown01Icon, Bookmark01Icon, Clock01Icon, Delete02Icon, FloppyDiskIcon, PlayIcon, Search01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { DropListDivider, DropListGroupLabel, DropListPanel, DropListSearch } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { logRanges, type LogRange, type SavedQuery } from '@/mocks/investigate/logs'
import { AnchoredMenu } from '@/patterns/vulnerability/AnchoredMenu'

/** Time range picker of the query bar (Drop list / Menu / Time range). */
export function LogRangeMenu({ value, onChange }: { value: LogRange; onChange: (r: LogRange) => void }) {
  const current = logRanges.find((r) => r.id === value)!
  return (
    <AnchoredMenu
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('flex h-12 items-center gap-2 rounded-md border border-line-control bg-inset px-4 text-sm whitespace-nowrap transition-colors hover:border-line-strong', open && 'border-line-focus')}>
          <Icon icon={Clock01Icon} size={18} className="text-fg-secondary" />
          <span className="text-link">{current.label}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="animate-pop origin-top-right">
          <DropListPanel width={220} label="Time range">
            {logRanges.map((r) => (
              <button
                key={r.id}
                type="button"
                role="menuitemradio"
                aria-checked={r.id === value}
                onClick={() => (onChange(r.id), close())}
                className={cn('flex h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm transition-colors hover:bg-control-hover', r.id === value && 'bg-selected font-medium')}
              >
                <span className="flex-1">{r.label}</span>
                {r.id === value && <Icon icon={Tick02Icon} size={16} />}
              </button>
            ))}
          </DropListPanel>
        </div>
      )}
    </AnchoredMenu>
  )
}

/** Saved queries drop list: search, pick to load (query + range), delete. */
export function SavedQueriesMenu({
  items,
  status,
  onPick,
  onDelete,
  deletingId,
}: {
  items?: SavedQuery[]
  status: 'loading' | 'error' | 'success'
  onPick: (s: SavedQuery) => void
  onDelete: (s: SavedQuery) => void
  deletingId?: string | null
}) {
  const [q, setQ] = useState('')
  const shown = (items ?? []).filter((s) => `${s.name} ${s.query}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <AnchoredMenu
      align="end"
      trigger={({ open, toggle }) => (
        <Button variant="secondary" size="lg" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} leftIcon={<Icon icon={Bookmark01Icon} size={18} />} rightIcon={<Icon icon={ArrowDown01Icon} size={16} />}>
          Saved queries
        </Button>
      )}
    >
      {({ close }) => (
        <div className="animate-pop origin-top-right">
          <DropListPanel width={360} label="Saved queries" role="dialog">
            <DropListGroupLabel count={items?.length}>Saved queries</DropListGroupLabel>
            <DropListSearch value={q} onChange={setQ} placeholder="Search saved queries" />
            <DropListDivider />
            <div className="max-h-80 overflow-y-auto">
              {status === 'loading' && [0, 1, 2].map((i) => <div key={i} className="skeleton m-2 h-10 rounded-md" />)}
              {status === 'error' && <p className="px-2 py-3 text-xs text-error">Couldn’t load saved queries. Close and try again.</p>}
              {status === 'success' && !items?.length && <p className="px-2 py-3 text-xs text-fg-muted">No saved queries yet. Run a query, then Save it to reuse it later.</p>}
              {status === 'success' && !!items?.length && !shown.length && <p className="px-2 py-3 text-xs text-fg-muted">No saved query matches “{q}”.</p>}
              {shown.map((s) => (
                <div key={s.id} className={cn('group flex items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 py-2 hover:bg-control-hover', deletingId === s.id && 'opacity-50')}>
                  <button type="button" onClick={() => (onPick(s), close())} className="flex min-w-0 flex-1 flex-col text-left">
                    <span className="truncate text-sm font-medium">{s.name}</span>
                    <span className="truncate font-mono text-xs text-fg-muted">{s.query}</span>
                  </button>
                  <button type="button" aria-label={`Delete saved query ${s.name}`} disabled={deletingId === s.id} onClick={() => onDelete(s)} className="grid size-8 shrink-0 place-items-center rounded-md text-fg-muted opacity-0 group-hover:opacity-100 hover:bg-error-bg hover:text-error focus-visible:opacity-100">
                    <Icon icon={Delete02Icon} size={16} />
                  </button>
                </div>
              ))}
            </div>
          </DropListPanel>
        </div>
      )}
    </AnchoredMenu>
  )
}

/**
 * Log Discovery query bar: Lucene-like query input (Enter runs), time range, Run, Saved queries, Save.
 * Invalid queries show an inline error and don't run.
 */
export function QueryBar({
  value,
  onChange,
  onRun,
  range,
  onRange,
  error,
  running,
  saved,
  onSave,
}: {
  value: string
  onChange: (v: string) => void
  onRun: () => void
  range: LogRange
  onRange: (r: LogRange) => void
  error?: string | null
  running?: boolean
  saved: ReactNode
  onSave: () => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <label className={cn('flex h-12 flex-1 items-center gap-3 rounded-[var(--input-radius)] border bg-inset px-4 transition-colors focus-within:border-line-focus', error ? 'border-error-solid' : 'border-line-control hover:border-line-strong')}>
          <Icon icon={Search01Icon} size={20} className="text-fg-muted" />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onRun()}
            placeholder='Search logs, e.g. host.name:"WIN-FIN-023" AND event.code:4625'
            aria-label="Log query"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? 'log-query-error' : 'log-query-help'}
            spellCheck={false}
            className="w-full bg-transparent font-mono text-sm text-fg outline-none placeholder:font-sans placeholder:text-fg-muted"
          />
        </label>
        <LogRangeMenu value={range} onChange={onRange} />
        <Button size="lg" loading={running} onClick={onRun} leftIcon={<Icon icon={PlayIcon} size={18} />}>
          Run
        </Button>
        {saved}
        <Button variant="secondary" size="lg" onClick={onSave} disabled={!value.trim()} leftIcon={<Icon icon={FloppyDiskIcon} size={18} />}>
          Save
        </Button>
      </div>
      {error ? (
        <p id="log-query-error" role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : (
        <p id="log-query-help" className="text-xs text-fg-muted">
          Use <code className="font-mono">field:value</code>, quotes for spaces, <code className="font-mono">*</code> wildcards, AND / OR / NOT. Press Enter to run.
        </p>
      )}
    </div>
  )
}
