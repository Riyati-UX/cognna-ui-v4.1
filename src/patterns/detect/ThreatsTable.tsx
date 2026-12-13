import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown01Icon,
  Briefcase01Icon,
  Cancel01Icon,
  Delete02Icon,
  FileExportIcon,
  MoreHorizontalIcon,
  PlusSignIcon,
  RefreshIcon,
  Search01Icon,
  Tick02Icon,
  UserAdd01Icon,
} from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { ColumnFilterIcon } from '@/components/ui/ColumnFilterIcon'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { analysts } from '@/mocks/respond/casesData'
import { currentRole } from '@/mocks/session'
import { MultiSelectMenu, type Option } from '@/patterns/menus/MultiSelectMenu'
import { ExportMenu, MoreActionsMenu, StatusMenu, TagsMenu, type MoreAction } from './ThreatActions'
import { CasesLink } from './ThreatSummary'
import { ViewsMenu } from './ViewsMenu'
import { ThreatStatusBadge, assetLink, fmtTime, severityLabel, threatStatusMeta, threatStatuses, threatTags } from './meta'

export type Filters = Record<string, string[]>

export interface ThreatColumn {
  key: string
  label: string
  width?: string
  cell: (t: Threat) => ReactNode
  /** Column filter (Figma [5]–[5.3]); `single` = radio list (Associated Case(s)). */
  filter?: { value: (t: Threat) => string | string[]; options?: Option[]; search?: boolean; single?: boolean }
  /** Sortable (Figma [5.4] Sort by). */
  sort?: (a: Threat, b: Threat) => number
}

const sevRank = { critical: 4, high: 3, medium: 2, low: 1, info: 0 }
const sevOptions = (['low', 'medium', 'high', 'critical'] as const).map((s) => ({ value: severityLabel[s], label: severityLabel[s] }))
const aiLabel = { awaiting: 'Awaiting review', held: 'Held', monitoring: 'Monitoring', decided: 'Decided' }

/** Every column of the Threats list (the view selector shows / hides them). */
export const threatColumns: ThreatColumn[] = [
  { key: 'id', label: 'ID', width: '120px', cell: (t) => <span className="whitespace-nowrap text-link">{t.id}</span>, sort: (a, b) => a.id.localeCompare(b.id) },
  { key: 'title', label: 'Threat title', width: '260px', cell: (t) => <span className="line-clamp-2 text-fg">{t.title}</span>, filter: { value: (t) => t.title, search: true } },
  { key: 'timestamp', label: 'Timestamp', width: '140px', cell: (t) => <span className="block w-[110px] truncate" title={fmtTime(t.timestamp)}>{fmtTime(t.timestamp)}</span>, sort: (a, b) => a.timestamp.localeCompare(b.timestamp) },
  { key: 'severity', label: 'Severity', width: '150px', cell: (t) => <SeverityBadge level={t.severity} />, filter: { value: (t) => severityLabel[t.severity], options: sevOptions }, sort: (a, b) => sevRank[a.severity] - sevRank[b.severity] },
  {
    key: 'host',
    label: 'Host',
    width: '170px',
    cell: (t) => (
      <Link to={assetLink(t.hostId)} onClick={(e) => e.stopPropagation()} title={t.host} className="block max-w-[150px] truncate whitespace-nowrap text-link hover:underline">
        {t.host}
      </Link>
    ),
    filter: { value: (t) => t.host, search: true },
  },
  { key: 'category', label: 'Category', width: '120px', cell: (t) => t.category, filter: { value: (t) => t.category } },
  {
    key: 'cases',
    label: 'Associated Case(s)',
    width: '120px',
    cell: (t) => <CasesLink threat={t} />,
    filter: { value: (t) => (t.cases.length ? 'Has associated cases' : 'No associated cases'), single: true, options: [{ value: 'Has associated cases', label: 'Has associated cases' }, { value: 'No associated cases', label: 'No associated cases' }] },
    sort: (a, b) => a.cases.length - b.cases.length,
  },
  { key: 'org', label: 'Organization', width: '140px', cell: (t) => <span className="block max-w-[120px] truncate" title={t.org}>{t.org}</span>, filter: { value: (t) => t.org, search: true } },
  { key: 'detectionType', label: 'Detection type', width: '140px', cell: (t) => <span className="block max-w-[120px] truncate" title={t.detectionType}>{t.detectionType}</span>, filter: { value: (t) => t.detectionType } },
  { key: 'tags', label: 'Tags', width: '170px', cell: () => null, filter: { value: (t) => t.tags, options: threatTags.map((x) => ({ value: x, label: x })) } },
  { key: 'tactic', label: 'Attack tactics', width: '140px', cell: (t) => <span className="block max-w-[120px] truncate" title={t.mitre.map((m) => m.tactic).join(', ')}>{t.mitre[0]?.tactic ?? '—'}</span>, filter: { value: (t) => t.mitre.map((m) => m.tactic) } },
  { key: 'technique', label: 'Attack technique', width: '150px', cell: (t) => <span className="block max-w-[130px] truncate" title={t.mitre.map((m) => `${m.techniqueId} ${m.technique}`).join(', ')}>{t.mitre[0]?.techniqueId ?? '—'}</span>, filter: { value: (t) => t.mitre.map((m) => m.techniqueId), search: true } },
  { key: 'status', label: 'Status', width: '140px', cell: (t) => <ThreatStatusBadge status={t.status} />, filter: { value: (t) => threatStatusMeta[t.status].label, options: threatStatuses.map((s) => ({ value: threatStatusMeta[s].label, label: threatStatusMeta[s].label })) } },
  { key: 'ai', label: 'AI verdict', width: '150px', cell: (t) => (t.ai ? `${t.ai.disposition}` : '—'), filter: { value: (t) => (t.ai ? aiLabel[t.ai.review] : 'Not triaged') } },
  { key: 'hostType', label: 'Host type', width: '130px', cell: (t) => t.hostType, filter: { value: (t) => t.hostType } },
  { key: 'country', label: 'Origin country', width: '140px', cell: (t) => t.country, filter: { value: (t) => t.country, search: true } },
]

/**
 * Figma: "Pattern / Detect / Threats table" — Threats list in "[1]. Threat detections" (322:4838) with
 * row hover [1.4], bulk selected [1.5], search results [1.6] / no results [1.7], empty [1.8], error [1.9],
 * column filters + sort [5]–[5.4], saved views [6]–[6.10], Export [4.15], Open new case.
 * Filters are controlled so the page (severity donut, AI verdict review, overview links) can set them.
 */
export function ThreatsTable({
  rows,
  status,
  onRetry,
  filters,
  onFilters,
  query,
  onQuery,
  columns,
  onColumns,
  onOpen,
  openId,
  onChanged,
  onAction,
  onBulk,
  onAddToCase,
  onNewCase,
}: {
  rows: Threat[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  filters: Filters
  onFilters: (f: Filters) => void
  query: string
  onQuery: (q: string) => void
  columns: string[]
  onColumns: (c: string[]) => void
  onOpen: (t: Threat) => void
  openId?: string | null
  onChanged: (t: Threat | Threat[]) => void
  onAction: (t: Threat, a: MoreAction) => void
  onBulk: (kind: 'delete', threats: Threat[]) => void
  /** Bulk "Add to existing case" (Figma [6]). */
  onAddToCase?: (threats: Threat[]) => void
  onNewCase: (ids: string[]) => void
}) {
  const toast = useToast()
  const client = currentRole() === 'client'
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'timestamp', dir: 'desc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [selected, setSelected] = useState<string[]>([])
  const [pickMode, setPickMode] = useState(false)
  useEffect(() => setPage(1), [filters, query])
  // Drop selected ids that left the list (deleted), so the bulk bar never counts ghosts.
  useEffect(() => setSelected((s) => (rows ? s.filter((id) => rows.some((r) => r.id === id)) : s)), [rows])

  const visibleCols = threatColumns.filter((c) => columns.includes(c.key) && !(client && c.key === 'org'))
  const filtered = useMemo(() => {
    if (!rows) return []
    const q = query.trim().toLowerCase()
    const out = rows.filter((t) => {
      if (q && !`${t.id} ${t.title}`.toLowerCase().includes(q)) return false
      return Object.entries(filters).every(([k, vals]) => {
        if (!vals.length) return true
        const c = threatColumns.find((x) => x.key === k)
        if (!c?.filter) return true
        const v = c.filter.value(t)
        return (Array.isArray(v) ? v : [v]).some((x) => vals.includes(x))
      })
    })
    const c = threatColumns.find((x) => x.key === sort.key)
    if (c?.sort) out.sort((a, b) => (sort.dir === 'asc' ? 1 : -1) * c.sort!(a, b))
    return out
  }, [rows, query, filters, sort])
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const cur = Math.min(page, pages)
  const visible = filtered.slice((cur - 1) * pageSize, cur * pageSize)
  const chips = Object.entries(filters).flatMap(([k, vals]) => vals.map((v) => ({ k, v })))
  const allOnPage = visible.length > 0 && visible.every((t) => selected.includes(t.id))
  const selThreats = (rows ?? []).filter((t) => selected.includes(t.id))
  const isEmpty = status === 'success' && rows?.length === 0

  const setFilter = (k: string, v: string[]) => onFilters({ ...filters, [k]: v })
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const bulkPatch = (patch: { status?: Threat['status'] }, label: string) => {
    api.threats.bulkUpdate(selected, patch).then(
      (ts) => (onChanged(ts), toast({ tone: 'success', title: `${ts.length} threat${ts.length > 1 ? 's' : ''} updated`, body: label }), setSelected([])),
      (e: Error) => toast({ tone: 'error', title: 'Couldn’t update threats', body: e.message }),
    )
  }
  const exportAs = (f: 'PDF' | 'CSV', n: number) =>
    api.threats.exportAs(f, n).then(
      () => toast({ tone: 'success', title: `Exported as ${f}`, body: `${n} threat${n === 1 ? '' : 's'} download in a moment.` }),
      (e: Error) => toast({ tone: 'error', title: 'Export failed', body: e.message }),
    )

  const header =
    selected.length > 0 || pickMode ? (
      <div className="animate-pop flex shrink-0 items-center gap-2 rounded-xl border border-line-strong bg-raised px-4 py-2 text-sm">
        <button type="button" aria-label="Clear selection" onClick={() => setSelected([])} className="grid size-5 place-items-center rounded-[var(--checkbox-radius)] bg-primary">
          <span className="h-0.5 w-2.5 bg-fg" />
        </button>
        <span className="font-medium whitespace-nowrap">{selected.length} selected</span>
        {pickMode ? (
          <>
            <span className="text-xs text-fg-secondary">Select the threats to include in the new case</span>
            <Button size="sm" disabled={!selected.length} onClick={() => onNewCase(selected)}>
              Continue
            </Button>
            <Button size="sm" variant="ghost" onClick={() => (setPickMode(false), setSelected([]))}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            {selected.length < filtered.length && (
              <button type="button" onClick={() => setSelected(filtered.map((t) => t.id))} className="text-xs font-medium whitespace-nowrap text-link hover:underline">
                Select all {filtered.length}
              </button>
            )}
            <Popover trigger={({ toggle: tg }) => <BarBtn icon={UserAdd01Icon} label="Assign" onClick={tg} />}>
              {({ close }) => (
                <DropListPanel width={240} className="animate-pop" label="Assign to">
                  {analysts.slice(0, 5).map((a) => (
                    <DropListItem
                      key={a.id}
                      label={a.name}
                      description={a.title}
                      onSelect={() => {
                        close()
                        api.threats.assign(selected, a.name).then(
                          () => (toast({ tone: 'success', title: `Assigned to ${a.name}`, body: `${selected.length} threat(s) are now in their queue.` }), setSelected([])),
                          (e: Error) => toast({ tone: 'error', title: 'Couldn’t assign', body: e.message }),
                        )
                      }}
                    />
                  ))}
                </DropListPanel>
              )}
            </Popover>
            <Popover trigger={({ toggle: tg }) => <BarBtn icon={RefreshIcon} label="Change status" onClick={tg} />}>
              {({ close }) => <StatusMenu onPick={(s) => (close(), bulkPatch({ status: s }, `Status set to ${threatStatusMeta[s].label}.`))} />}
            </Popover>
            {onAddToCase && <BarBtn icon={Briefcase01Icon} label="Add to case" onClick={() => onAddToCase(selThreats)} />}
            <Popover trigger={({ toggle: tg }) => <BarBtn icon={FileExportIcon} label="Export" onClick={tg} />}>
              {({ close }) => <ExportMenu onPick={(f) => (close(), exportAs(f, selected.length))} />}
            </Popover>
            <BarBtn icon={Delete02Icon} label="Delete" danger onClick={() => onBulk('delete', selThreats)} />
            <BarBtn icon={Cancel01Icon} label="Clear" onClick={() => setSelected([])} />
          </>
        )}
      </div>
    ) : (
      <h2 className="text-lg font-medium whitespace-nowrap">Threats list</h2>
    )

  return (
    <div className="overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50">
      <div className="flex min-h-[80px] items-center gap-4 border-b border-[var(--table-border)] px-5 py-4">
        {header}
        <div className="ml-auto flex min-w-0 items-center gap-4">
          <label className="flex h-10 w-72 min-w-40 shrink items-center gap-2 border-l border-line pl-4 text-fg-muted">
            <Icon icon={Search01Icon} size={20} />
            <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search by threat title" aria-label="Search by threat title" disabled={isEmpty || status !== 'success'} className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted" />
            {query && (
              <>
                <span className="text-2xs whitespace-nowrap text-error">{filtered.length === 0 ? '0 results' : `${filtered.length} results`}</span>
                <button type="button" aria-label="Clear search" onClick={() => onQuery('')} className="hover:text-fg">
                  <Icon icon={Cancel01Icon} size={16} />
                </button>
              </>
            )}
          </label>
          <div className="flex shrink-0 items-center gap-3 border-l border-line pl-4">
            <Popover align="end" trigger={({ open, toggle: tg }) => (
              <button type="button" aria-expanded={open} onClick={tg} disabled={status !== 'success'} className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50">
                <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
              </button>
            )}>
              {({ close }) => <ExportMenu onPick={(f) => (close(), exportAs(f, filtered.length))} />}
            </Popover>
            <ViewsMenu columns={columns} onColumns={onColumns} filters={filters} onFilters={onFilters} />
            <Button size="lg" className="shrink-0 whitespace-nowrap" leftIcon={<Icon icon={PlusSignIcon} size={22} />} onClick={() => (selected.length ? onNewCase(selected) : setPickMode(true))}>
              Open new case
            </Button>
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--table-border)] px-5 py-3" aria-label="Applied filters">
          {chips.map(({ k, v }) => (
            <span key={`${k}:${v}`} className="animate-pop inline-flex h-8 items-center gap-2 rounded-md border border-line-brand bg-inset px-3 text-xs font-medium">
              <span className="text-fg-muted">{threatColumns.find((c) => c.key === k)?.label}:</span> {v}
              <button type="button" aria-label={`Remove filter ${v}`} onClick={() => setFilter(k, filters[k].filter((x) => x !== v))} className="text-fg-secondary hover:text-fg">
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => onFilters({})} className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-error uppercase hover:underline">
            <Icon icon={Cancel01Icon} size={14} /> Reset
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1500px] border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="h-14 w-14 border-b border-line-brand bg-[var(--table-head-bg)] pl-4">
                <button type="button" aria-label={allOnPage ? 'Unselect page' : 'Select page'} onClick={() => setSelected((s) => (allOnPage ? s.filter((id) => !visible.some((t) => t.id === id)) : [...new Set([...s, ...visible.map((t) => t.id)])]))} disabled={status !== 'success' || !visible.length}>
                  <Checkbox checked={allOnPage} />
                </button>
              </th>
              {visibleCols.map((c) => (
                <HeaderCell key={c.key} col={c} rows={rows ?? []} value={filters[c.key] ?? []} onFilter={(v) => setFilter(c.key, v)} sort={sort.key === c.key ? sort.dir : null} onSort={(dir) => setSort({ key: c.key, dir })} />
              ))}
              <th scope="col" className="w-12 border-b border-line-brand bg-[var(--table-head-bg)]">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {status === 'loading' &&
              Array.from({ length: 8 }, (_, i) => (
                <tr key={i} className="h-16 border-t border-[var(--table-border)]">
                  <td className="pl-4">
                    <Checkbox checked={false} />
                  </td>
                  {visibleCols.map((c) => (
                    <td key={c.key} className="px-[var(--inset-cell-x)]">
                      <div className="skeleton h-3 w-3/4 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
                    </td>
                  ))}
                  <td />
                </tr>
              ))}
            {status === 'success' &&
              visible.map((t, i) => {
                const sel = selected.includes(t.id)
                return (
                  <tr
                    key={t.id}
                    onClick={() => (pickMode ? toggle(t.id) : onOpen(t))}
                    className={cn('animate-enter stagger group h-16 cursor-pointer border-t border-[var(--table-border)] text-fg-secondary transition-colors hover:bg-hover-wash', (sel || openId === t.id) && 'bg-selected-wash shadow-[inset_3px_0_0_var(--color-primary)]')}
                    style={{ ['--i' as string]: Math.min(i, 8) }}
                  >
                    <td className="pl-4" onClick={(e) => (e.stopPropagation(), toggle(t.id))}>
                      <button type="button" aria-label={`Select ${t.id}`} aria-pressed={sel}>
                        <Checkbox checked={sel} />
                      </button>
                    </td>
                    {visibleCols.map((c) => (
                      <td key={c.key} className="px-[var(--inset-cell-x)] py-2">
                        {c.key === 'tags' ? <TagsCell threat={t} onChanged={onChanged} /> : c.cell(t)}
                      </td>
                    ))}
                    <td className="pr-3" onClick={(e) => e.stopPropagation()}>
                      <Popover align="end" trigger={({ open, toggle: tg }) => (
                        <button type="button" aria-label={`Actions for ${t.id}`} aria-expanded={open} onClick={tg} className={cn('grid size-8 place-items-center rounded-md text-fg-secondary opacity-0 group-hover:opacity-100 hover:bg-control-hover focus:opacity-100', open && 'opacity-100')}>
                          <Icon icon={MoreHorizontalIcon} size={20} />
                        </button>
                      )}>
                        {({ close }) => <MoreActionsMenu threat={t} onAction={(a) => (close(), onAction(t, a))} />}
                      </Popover>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
      {status === 'error' && <TableEmptyState type="error" onAction={onRetry} actionLabel="Retry" title="We couldn’t load threats" body="Something went wrong on our side. Try again." />}
      {isEmpty && <TableEmptyState type="no-records" title="No threats detected" body="Threats detected across your organizations in the selected period appear here." />}
      {status === 'success' && !isEmpty && filtered.length === 0 &&
        (query ? (
          <TableEmptyState type="no-search-results" title={`No threats match “${query}”`} body="Check the spelling or search by another threat title." onAction={() => onQuery('')} actionLabel="Clear search" />
        ) : (
          <TableEmptyState type="no-filter-results" onAction={() => onFilters({})} actionLabel="Reset filters" />
        ))}
      {/* Like TableBlock: pagination only when the rows don't fit the smallest page. */}
      {status === 'success' && filtered.length > 8 && (
        <Pagination bare page={cur} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={(s) => (setPageSize(s), setPage(1))} />
      )}
    </div>
  )
}

function BarBtn({ icon, label, onClick, danger }: { icon: typeof UserAdd01Icon; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn('flex h-8 shrink-0 items-center gap-1.5 rounded-md border-l border-line px-3 text-xs font-medium whitespace-nowrap hover:bg-control-hover', danger && 'text-error')}>
      <Icon icon={icon} size={18} /> {label}
    </button>
  )
}

/** Tags cell: first tag + "+N", or a "+" that opens the Tags menu [4.4]. */
function TagsCell({ threat, onChanged }: { threat: Threat; onChanged: (t: Threat) => void }) {
  const toast = useToast()
  const save = (tags: string[]) => {
    const prev = threat
    onChanged({ ...threat, tags })
    api.threats.update(threat.id, { tags }).then(
      () => toast({ tone: 'success', title: 'Tags updated', body: `${threat.id}: ${tags.join(', ') || 'no tags'}.` }),
      (e: Error) => (onChanged(prev), toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message })),
    )
  }
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Popover trigger={({ open, toggle }) =>
        threat.tags.length ? (
          <button type="button" aria-expanded={open} onClick={toggle} className="flex items-center gap-1" aria-label={`Tags: ${threat.tags.join(', ')}. Edit`}>
            <span className="rounded-md bg-control px-2 py-1 text-sm font-medium whitespace-nowrap text-fg">{threat.tags[0]}</span>
            {threat.tags.length > 1 && <span className="rounded-md bg-control px-2 py-1 text-sm font-medium text-fg">+{threat.tags.length - 1}</span>}
          </button>
        ) : (
          <button type="button" aria-label={`Add tags to ${threat.id}`} aria-expanded={open} onClick={toggle} className="grid size-8 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover">
            <Icon icon={PlusSignIcon} size={18} />
          </button>
        )
      }>
        {({ close }) => <TagsMenu value={threat.tags} onApply={(tags) => (close(), save(tags))} />}
      </Popover>
    </div>
  )
}

/** Header cell with the ▲▼ button: filter menu ([5]–[5.3]) or Sort by ([5.4]). Selected while a filter is applied. */
function HeaderCell({ col, rows, value, onFilter, sort, onSort }: { col: ThreatColumn; rows: Threat[]; value: string[]; onFilter: (v: string[]) => void; sort: 'asc' | 'desc' | null; onSort: (d: 'asc' | 'desc') => void }) {
  const active = value.length > 0 || !!sort
  const options = useMemo(() => {
    if (!col.filter) return []
    if (col.filter.options) return col.filter.options
    const s = new Set<string>()
    rows.forEach((r) => {
      const v = col.filter!.value(r)
      ;(Array.isArray(v) ? v : [v]).forEach((x) => x && s.add(x))
    })
    return [...s].sort().map((v) => ({ value: v, label: v }))
  }, [col, rows])
  const has = col.filter || col.sort
  return (
    <th scope="col" style={{ width: col.width }} className="h-14 border-b border-line-brand bg-[var(--table-head-bg)] px-[var(--inset-cell-x)] text-left font-normal">
      <div className="flex items-center gap-2">
        <span className="flex-1 truncate text-xs text-[var(--table-head-text)]" title={col.label}>
          {col.label}
        </span>
        {has && (
          <Popover
            align="start"
            trigger={({ open, toggle }) => (
              <button type="button" aria-label={`${col.filter ? 'Filter' : 'Sort'} ${col.label}`} aria-expanded={open} aria-pressed={active} onClick={toggle} className={cn('grid size-6 place-items-center rounded-sm', active || open ? 'bg-selected text-fg' : 'text-fg-muted hover:text-fg-secondary')}>
                <ColumnFilterIcon />
              </button>
            )}
          >
            {({ close }) =>
              col.filter ? (
                col.filter.single ? (
                  <DropListPanel width={260} className="animate-pop" label={`Filter ${col.label}`}>
                    {[{ value: '', label: 'Show All' }, ...options].map((o) => {
                      const sel = o.value ? value[0] === o.value : !value.length
                      return <DropListItem key={o.label} label={o.label} active={sel} onSelect={() => (onFilter(o.value ? [o.value] : []), close())} trailing={sel ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
                    })}
                  </DropListPanel>
                ) : (
                  <FilterPanel label={col.label} options={options} initial={value} search={col.filter.search} onApply={(v) => (onFilter(v), close())} />
                )
              ) : (
                <DropListPanel width={260} className="animate-pop" label="Sort by">
                  {(['asc', 'desc'] as const).map((d) => (
                    <DropListItem key={d} label={d === 'asc' ? 'Ascending Order' : 'Descending Order'} active={sort === d} onSelect={() => (onSort(d), close())} trailing={sort === d ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
                  ))}
                </DropListPanel>
              )
            }
          </Popover>
        )}
      </div>
    </th>
  )
}

function FilterPanel({ label, options, initial, search, onApply }: { label: string; options: Option[]; initial: string[]; search?: boolean; onApply: (v: string[]) => void }) {
  const [v, setV] = useState(initial)
  return (
    <div className="animate-pop origin-top-left">
      <MultiSelectMenu options={options} value={v} onChange={setV} onApply={onApply} footer="apply" footerLayout="fill" search={search ? 'Search' : false} label={label} width={260} />
    </div>
  )
}
