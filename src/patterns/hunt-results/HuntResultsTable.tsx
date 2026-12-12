import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { huntSeverityOrder, huntStatusOrder, huntTypes, type HuntResult } from '@/mocks/investigate/huntResults'
import { RowActionButtons, type HuntAction } from './HuntResultActions'
import { HuntSeverityBadge, HuntStatusBadge, fmtListDate, huntSeverityLabel } from './huntMeta'
import { ColumnsMenu, DateRangeMenu, ExportMenu, type ColumnDef, type RangeId } from './TableMenus'

const columnDefs: ColumnDef[] = [
  { key: 'id', label: 'ID', locked: true },
  { key: 'timestamp', label: 'Timestamp' },
  { key: 'title', label: 'Hunt title', locked: true },
  { key: 'startedBy', label: 'Started by' },
  { key: 'severity', label: 'Severity' },
  { key: 'org', label: 'Organization' },
  { key: 'type', label: 'Hunt type' },
  { key: 'status', label: 'Status' },
]

/**
 * Figma: "Pattern / Investigate / Hunt results table" (instance 351:2829) — "Hunt results list" with
 * search by title, Export [3], Columns [3.1], Date range [3.2]; column filters Severity [3.4],
 * Organization [3.6], Hunt type [3.5], Status [3.3]; Action = View + ⋯ More [2] or Stop [2.2].
 * Row hover [1.1]; states loading [1.2], empty [1.3], search [1.4], filtered [1.5], no results [1.6], error [1.7].
 */
export function HuntResultsTable({
  rows,
  status,
  onRetry,
  range,
  onRange,
  onView,
  onAction,
  initialFilters,
  highlightId,
}: {
  rows?: HuntResult[]
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  range: RangeId
  onRange: (r: RangeId) => void
  onView: (r: HuntResult) => void
  onAction: (a: HuntAction, r: HuntResult) => void
  initialFilters?: Record<string, string[]>
  highlightId?: string
}) {
  const toast = useToast()
  const [hidden, setHidden] = useState<string[]>([])

  const columns = useMemo<Column<HuntResult>[]>(() => {
    const all: Column<HuntResult>[] = [
      {
        key: 'id',
        header: 'ID',
        width: '110px',
        cell: (r) => (
          <Link to={withFlags(`/investigate/hunt-results/${r.id}`)} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-fg hover:text-link hover:underline">
            {r.id}
          </Link>
        ),
        searchValue: (r) => `${r.id} ${r.title}`,
        filter: { value: (r) => r.id, search: true },
      },
      { key: 'timestamp', header: 'Timestamp', cell: (r) => <span className="whitespace-nowrap">{fmtListDate(r.createdAt)}</span> },
      {
        key: 'title',
        header: 'Hunt title',
        width: '240px',
        cell: (r) => (
          <span className="block max-w-[260px] truncate text-fg" title={r.title}>
            {r.title}
          </span>
        ),
        filter: { value: (r) => r.title, search: true },
      },
      { key: 'startedBy', header: 'Started by', cell: (r) => <span className="whitespace-nowrap">{r.startedBy}</span>, filter: { value: (r) => r.startedBy } },
      {
        key: 'severity',
        header: 'Severity',
        cell: (r) => <HuntSeverityBadge level={r.severity} />,
        filter: { value: (r) => huntSeverityLabel[r.severity], options: huntSeverityOrder.map((s) => ({ value: huntSeverityLabel[s], label: huntSeverityLabel[s] })) },
      },
      { key: 'org', header: 'Organization', cell: (r) => <span className="whitespace-nowrap">{r.org}</span>, filter: { value: (r) => r.org, search: true } },
      { key: 'type', header: 'Hunt type', cell: (r) => <span className="whitespace-nowrap">{r.huntType}</span>, filter: { value: (r) => r.huntType, options: huntTypes.map((t) => ({ value: t, label: t })) } },
      {
        key: 'status',
        header: 'Status',
        cell: (r) => <HuntStatusBadge r={r} />,
        filter: { value: (r) => r.status, options: huntStatusOrder.map((s) => ({ value: s, label: s })) },
      },
      {
        key: 'action',
        header: 'Action',
        width: '120px',
        cell: (r) => <RowActionButtons r={r} onView={() => onView(r)} onAction={(a) => onAction(a, r)} />,
      },
    ]
    return all.filter((c) => !hidden.includes(c.key))
  }, [hidden, onView, onAction])

  return (
    <TableBlock
      title="Hunt results list"
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      onRowClick={onView}
      rowClassName={(r) => cn('group/row', r.id === highlightId && 'bg-selected-wash')}
      searchPlaceholder="Search by hunt title"
      initialFilters={initialFilters}
      empty={{ title: 'No hunt results yet', body: 'Results show here once a hunt starts running. Start one from Hunting.' }}
      error={{ title: 'Couldn’t load hunt results', body: 'Something went wrong on our side. Try again in a moment.' }}
      toolbar={
        <>
          <ExportMenu
            disabled={status !== 'success' || !rows?.length}
            onExport={(f) => toast({ tone: 'info', title: `Exporting hunt results as ${f}…`, body: `${rows?.length ?? 0} results will download when the file is ready.` })}
          />
          <ColumnsMenu columns={columnDefs} hidden={hidden} onChange={setHidden} disabled={status !== 'success'} />
          <DateRangeMenu value={range} onChange={onRange} disabled={status === 'loading'} />
        </>
      }
    />
  )
}
