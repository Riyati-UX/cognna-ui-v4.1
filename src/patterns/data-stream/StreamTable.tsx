import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DatabaseSync01Icon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { streamColumns, type SavedView, type StreamRow, type StreamStatus } from '@/mocks/discover/dataStream'
import { DataGrid, ToolbarDivider, type GridColumn } from './DataGrid'
import { DateRangeFilter, inDateRange, type DateRangeValue } from './DateRangeFilter'
import { Sparkline } from './Sparkline'
import { TagsCell } from './TagsCell'
import { longStamp, stamp, timeAgo } from './time'
import { ExportMenu, ViewsMenu, downloadCsv } from './ToolbarMenus'

const statusTone: Record<StreamStatus, Tone> = {
  Connected: 'green',
  Warning: 'orange',
  Initializing: 'yellow',
  Disconnected: 'red',
  Waiting: 'yellow',
}

const issueCopy = {
  configuration: {
    title: 'Issue Type: Configuration Error',
    body: 'Something went wrong with COGNNA’s ability to reach the data due to a permissions/authentication issue.',
    tone: 'red',
  },
  internal: {
    title: 'Issue Type: Internal issue',
    body: 'Something went wrong. We are aware and on the case. Reach out to COGNNA support to learn more.',
    tone: 'yellow',
  },
} as const

/**
 * Figma: "Pattern / Data Stream / Stream table" + "Stream row" (expanded issue row).
 * Columns: Data Source · Type · Source · Integration · Category · Raw Data · Last Inserted ·
 * Activity (sparkline, hover tooltip = last event) · Status · Tags. Column filters on Data Source,
 * Type and Status; search; Export (PDF / CSV); saved views + columns; date range.
 * A Disconnected / Waiting row expands to its issue with Check Connection
 * (toasts: Checking connection → Connection restored | Connection still failing).
 */
export function StreamTable({
  rows,
  status,
  onRetry,
  onRowsChange,
  initialExpanded,
  initialFilters,
  initialQuery,
}: {
  rows?: StreamRow[]
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onRowsChange: (fn: (rows: StreamRow[]) => StreamRow[]) => void
  initialExpanded?: string
  initialFilters?: Record<string, string[]>
  initialQuery?: string
}) {
  const toast = useToast()
  const [expandedId, setExpandedId] = useState<string | undefined>(initialExpanded)
  const [checking, setChecking] = useState<string | null>(null)
  const [range, setRange] = useState<DateRangeValue>({ kind: 'preset', id: '7d' })
  const [views, setViews] = useState<SavedView[]>(() => api.dataStream.views())
  const [viewId, setViewId] = useState('default')
  const [visibleRows, setVisibleRows] = useState<StreamRow[]>([])
  const view = views.find((v) => v.id === viewId) ?? views[0]
  const pool = api.dataStream.tagPool()

  const inRange = useMemo(() => rows?.filter((r) => inDateRange(r.lastInserted, range)), [rows, range])

  const check = useCallback(
    (row: StreamRow) => {
      setChecking(row.id)
      toast({ tone: 'info', title: 'Checking connection', body: `Testing ${row.dataSource} ${row.integration.replace(/^AWS |^GCP /, '')}. This takes a few seconds.` })
      api.dataStream
        .checkConnection(row.id)
        .then((next) => {
          onRowsChange((rs) => rs.map((r) => (r.id === row.id ? next : r)))
          setExpandedId(undefined)
          toast({ tone: 'success', title: 'Connection restored', body: `${row.integration} is sending data again.` })
        })
        .catch((e: Error) =>
          toast({
            tone: 'error',
            title: 'Connection still failing',
            body: e.message,
            action: { label: 'Fix connector', onClick: () => window.location.assign(withFlags('/settings/integrations')) },
          }),
        )
        .finally(() => setChecking(null))
    },
    [toast, onRowsChange],
  )

  const saveTags = useCallback(
    (row: StreamRow, tags: string[]) =>
      api.dataStream
        .setTags(row.id, tags)
        .then(() => onRowsChange((rs) => rs.map((r) => (r.id === row.id ? { ...r, tags } : r))))
        .catch((e: Error) => {
          toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message })
          throw e
        }),
    [toast, onRowsChange],
  )

  const columns = useMemo<GridColumn<StreamRow>[]>(
    () => [
      { key: 'dataSource', header: 'Data Source', width: '150px', cell: (r) => r.dataSource, sort: (r) => r.dataSource, searchValue: (r) => r.dataSource, filter: { value: (r) => r.dataSource, search: true } },
      { key: 'type', header: 'Type', width: '130px', cell: (r) => r.type, sort: (r) => r.type, searchValue: (r) => r.type, filter: { value: (r) => r.type, search: true } },
      { key: 'source', header: 'Source', width: '190px', cell: (r) => r.source, sort: (r) => r.source, searchValue: (r) => r.source },
      { key: 'integration', header: 'Integration', width: '200px', cell: (r) => r.integration, sort: (r) => r.integration, searchValue: (r) => r.integration },
      { key: 'category', header: 'Category', width: '140px', cell: (r) => r.category, sort: (r) => r.category },
      { key: 'raw', header: 'Raw Data', width: '110px', cell: (r) => `${r.rawDataGb.toFixed(2)} GB`, sort: (r) => r.rawDataGb },
      { key: 'lastInserted', header: 'Last Inserted', width: '150px', cell: (r) => <span title={stamp(r.lastInserted)}>{timeAgo(r.lastInserted)}</span>, sort: (r) => new Date(r.lastInserted).getTime() },
      {
        key: 'activity',
        header: 'Activity',
        width: '160px',
        cell: (r) => (
          <Tooltip content={longStamp(r.lastInserted)}>
            {(p) => (
              <span tabIndex={0} {...p} aria-label={`Activity, last event ${longStamp(r.lastInserted)}`} className="inline-flex rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-line-focus">
                <Sparkline values={r.activity} tone={r.status === 'Disconnected' || r.status === 'Waiting' ? 'red' : 'blue'} />
              </span>
            )}
          </Tooltip>
        ),
        sort: (r) => r.activity[r.activity.length - 1],
      },
      {
        key: 'status',
        header: 'Status',
        width: '170px',
        cell: (r) => (
          <Badge tone={statusTone[r.status]} size={28} dot>
            {r.status}
          </Badge>
        ),
        sort: (r) => r.status,
        filter: { value: (r) => r.status, search: true, options: (Object.keys(statusTone) as StreamStatus[]).map((s) => ({ value: s, label: s })) },
      },
      {
        key: 'tags',
        header: 'Tags',
        cell: (r) => (r.tags.length || r.status !== 'Disconnected' ? <TagsCell tags={r.tags} pool={pool} onChange={(t) => saveTags(r, t)} /> : null),
        sort: (r) => r.tags.length,
        searchValue: (r) => r.tags.join(' '),
      },
    ],
    [pool, saveTags],
  )

  const exportRows = (f: 'pdf' | 'csv') => {
    if (f === 'csv') {
      downloadCsv(
        'data-stream',
        ['Data Source', 'Type', 'Source', 'Integration', 'Category', 'Raw Data (GB)', 'Last Inserted', 'Status', 'Tags'],
        visibleRows.map((r) => [r.dataSource, r.type, r.source, r.integration, r.category, r.rawDataGb, r.lastInserted, r.status, r.tags.join('; ')]),
      )
      toast({ tone: 'success', title: 'Export ready', body: `${visibleRows.length} data streams downloaded as CSV.` })
    } else {
      toast({ tone: 'info', title: 'Preparing PDF', body: `We’ll notify you when the PDF of ${visibleRows.length} data streams is ready to download.` })
    }
  }

  const ready = status === 'success' && !!rows?.length
  return (
    <DataGrid
      title="Data Stream"
      count={inRange?.length}
      columns={columns}
      rows={inRange}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      initialFilters={initialFilters}
      initialQuery={initialQuery}
      focusKey={initialExpanded}
      hidden={streamColumns.map((c) => c.key).filter((k) => !view.columns.includes(k))}
      searchPlaceholder="Search by integration, source, or data type.."
      onVisibleRows={setVisibleRows}
      onRowClick={(r) => r.issue && setExpandedId((id) => (id === r.id ? undefined : r.id))}
      rowClassName={(r) => cn(r.issue && expandedId === r.id && '!bg-hover-wash')}
      expanded={(r) =>
        r.issue && expandedId === r.id ? (
          <div
            className="flex items-center gap-4 border-t border-[var(--table-border)] px-[var(--inset-cell-x)] py-3"
            style={{ background: `var(--tone-${issueCopy[r.issue].tone}-bg)` }}
          >
            <div className="flex flex-1 flex-col gap-1 text-sm">
              <p className="font-medium">{issueCopy[r.issue].title}</p>
              <p className="text-fg-secondary">
                {issueCopy[r.issue].body}{' '}
                {r.issue === 'configuration' && (
                  <Link to={withFlags(`/settings/integrations?q=${encodeURIComponent(r.dataSource)}`)} className="text-link underline underline-offset-2">
                    Review the {r.dataSource} connector
                  </Link>
                )}
              </p>
            </div>
            <Button onClick={() => check(r)} loading={checking === r.id} disabled={!!checking}>
              Check Connection
            </Button>
          </div>
        ) : null
      }
      toolbar={
        <>
          <ToolbarDivider>
            <ExportMenu onExport={exportRows} disabled={!ready} />
          </ToolbarDivider>
          <ToolbarDivider>
            <ViewsMenu
              views={views}
              activeId={viewId}
              columns={streamColumns}
              onSelect={setViewId}
              disabled={status !== 'success'}
              onSave={(v) =>
                api.dataStream
                  .saveView(v)
                  .then((all) => setViews(all))
                  .catch((e: Error) => {
                    toast({ tone: 'error', title: 'Couldn’t save the view', body: e.message })
                    throw e
                  })
              }
            />
          </ToolbarDivider>
          <ToolbarDivider>
            <DateRangeFilter value={range} onChange={setRange} disabled={status !== 'success'} />
          </ToolbarDivider>
        </>
      }
      empty={{
        icon: DatabaseSync01Icon,
        title: 'Results Not Found!',
        body: 'Data Stream results will be shown here once you connect with a new Data Source',
        action: <ConnectButton size="md" />,
      }}
      error={{ title: 'Couldn’t load the data stream', body: 'The ingestion service didn’t respond. Check your connection and try again.' }}
    />
  )
}

/** "Connect Data Source" → Settings › Integrations. */
export function ConnectButton({ size = 'lg' }: { size?: 'md' | 'lg' }) {
  return (
    <Link
      to={withFlags('/settings/integrations')}
      className={cn(
        'inline-flex items-center gap-2 rounded-md bg-primary font-medium text-fg transition-colors hover:bg-primary-hover',
        size === 'lg' ? 'h-12 px-6 text-sm' : 'h-10 px-4 text-sm',
      )}
    >
      <Icon icon={PlusSignIcon} size={20} />
      Connect Data Source
    </Link>
  )
}
