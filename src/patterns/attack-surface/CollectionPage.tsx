import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Delete02Icon,
  Layers01Icon,
  MoreHorizontalIcon,
  PlusSignIcon,
  SearchRemoveIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { CollectionDetail, Entity, Issue, Scan, ScanStatus, Seed, Technology } from '@/mocks/discover/attackSurface'
import type { Severity } from '@/mocks/types'
import { DataGrid, ToolbarDivider, type GridColumn } from '@/patterns/data-stream/DataGrid'
import { DateRangeFilter, inDateRange, type DateRangeValue } from '@/patterns/data-stream/DateRangeFilter'
import { TagsCell } from '@/patterns/data-stream/TagsCell'
import { shortStamp } from '@/patterns/data-stream/time'
import { ColumnsMenu, ExportMenu, downloadCsv } from '@/patterns/data-stream/ToolbarMenus'

export type CollectionTab = 'seeds' | 'history' | 'findings'
export type FindingsTab = 'issues' | 'entities' | 'technologies'

const scanTone: Record<ScanStatus, Tone> = { Running: 'blue', Completed: 'green', Failed: 'red' }
const sevOrder: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1, info: 0 }
const sevLabel: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' }
const linkCls = 'text-link hover:underline text-left'

/**
 * Figma: "Pattern / Attack Surface / Collection page" — Seeds / History / Findings tabs (pill)
 * with New Seed; Findings has Issues / Entities / Technologies (line tabs with counts).
 * [2] Seeds · [2.1] Seeds empty · [2.2] History · [2.3] History empty · [2.4] Issues ·
 * [2.5] Entities · [2.6] Technologies · [2.7] Loading.
 */
export function CollectionTabsBar({
  tab,
  onTab,
  onNewSeed,
  disabled,
}: {
  tab: CollectionTab
  onTab: (t: CollectionTab) => void
  onNewSeed: () => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between">
      <Tabs
        label="Collection"
        value={tab}
        onChange={onTab}
        items={[
          { id: 'seeds', label: 'Seeds' },
          { id: 'history', label: 'History' },
          { id: 'findings', label: 'Findings' },
        ]}
      />
      <Button size="lg" leftIcon={<Icon icon={PlusSignIcon} size={20} />} onClick={onNewSeed} disabled={disabled}>
        New Seed
      </Button>
    </div>
  )
}

export function SeedsTable({
  detail,
  status,
  onRetry,
  onNewSeed,
  onScan,
  onDelete,
}: {
  detail?: CollectionDetail
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onNewSeed: () => void
  onScan: (s: Seed) => void
  onDelete: (s: Seed) => void
}) {
  const navigate = useNavigate()
  const columns = useMemo<GridColumn<Seed>[]>(
    () => [
      {
        key: 'name',
        header: 'Name',
        cell: (s) => (
          <button
            type="button"
            className={cn(linkCls, 'max-w-[260px] truncate')}
            title={`Findings for ${s.name}`}
            onClick={() => navigate(withFlags(`/discover/attack-surface/${detail!.id}/findings/entities?q=${encodeURIComponent(s.name.replace(/^https?:\/\//, '').split('/')[0])}`))}
          >
            {s.name}
          </button>
        ),
        sort: (s) => s.name,
        searchValue: (s) => s.name,
      },
      { key: 'type', header: 'Type', cell: (s) => s.type, sort: (s) => s.type, filter: { value: (s) => s.type } },
      { key: 'added', header: 'Added date', cell: (s) => shortStamp(s.addedAt), sort: (s) => s.addedAt },
      { key: 'updated', header: 'Last update', cell: (s) => shortStamp(s.updatedAt), sort: (s) => s.updatedAt },
      { key: 'port', header: 'Port', width: '80px', align: 'right', cell: (s) => s.port, sort: (s) => s.port },
      { key: 'network', header: 'Network', cell: (s) => s.network, sort: (s) => s.network, filter: { value: (s) => s.network } },
      {
        key: 'action',
        header: 'Action',
        width: '120px',
        cell: (s) => (
          <Popover
            align="end"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-label={`Actions for ${s.name}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
                className={cn('grid size-10 place-items-center rounded-md border border-line-focus hover:bg-control-hover', open && 'bg-control')}
              >
                <Icon icon={MoreHorizontalIcon} size={20} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={260} label={`Actions for ${s.name}`} className="animate-pop origin-top-right">
                <DropListItem
                  label="Start scanning"
                  icon={ViewIcon}
                  onSelect={() => {
                    close()
                    onScan(s)
                  }}
                />
                <DropListItem
                  label="Delete"
                  icon={Delete02Icon}
                  destructive
                  onSelect={() => {
                    close()
                    onDelete(s)
                  }}
                />
              </DropListPanel>
            )}
          </Popover>
        ),
      },
    ],
    [detail, navigate, onScan, onDelete],
  )
  return (
    <DataGrid
      title="Seeds list"
      columns={columns}
      rows={detail?.seeds}
      rowKey={(s) => s.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by scan domain name"
      empty={{
        icon: Layers01Icon,
        title: 'No seeds yet',
        body: 'Add a domain, IP address or netblock to start monitoring it.',
        action: (
          <Button leftIcon={<Icon icon={PlusSignIcon} size={20} />} onClick={onNewSeed}>
            New Seed
          </Button>
        ),
      }}
      error={{ title: 'Couldn’t load seeds', body: 'Check your connection and try again.' }}
    />
  )
}

export function HistoryTable({ detail, status, onRetry }: { detail?: CollectionDetail; status: 'loading' | 'error' | 'success'; onRetry: () => void }) {
  const navigate = useNavigate()
  const columns = useMemo<GridColumn<Scan>[]>(
    () => [
      { key: 'engine', header: 'Engine', cell: (s) => s.engine, sort: (s) => s.engine, filter: { value: (s) => s.engine } },
      {
        key: 'seed',
        header: 'Seed',
        cell: (s) => (
          <button
            type="button"
            className={linkCls}
            onClick={() => navigate(withFlags(`/discover/attack-surface/${detail!.id}/seeds?q=${encodeURIComponent(s.seed)}`))}
          >
            {s.seed}
          </button>
        ),
        sort: (s) => s.seed,
        searchValue: (s) => s.seed,
      },
      {
        key: 'status',
        header: 'Status',
        cell: (s) => (
          <Badge tone={scanTone[s.status]} size={28} dot>
            {s.status}
          </Badge>
        ),
        sort: (s) => s.status,
        filter: { value: (s) => s.status },
      },
      { key: 'entities', header: 'Entities', width: '110px', align: 'right', cell: (s) => s.entities, sort: (s) => s.entities, info: 'Entities discovered by this scan' },
      { key: 'started', header: 'Started at', cell: (s) => shortStamp(s.startedAt), sort: (s) => s.startedAt },
      { key: 'finished', header: 'Finished at', cell: (s) => (s.finishedAt ? shortStamp(s.finishedAt) : <span className="text-fg-muted">In progress</span>), sort: (s) => s.finishedAt ?? '9999' },
    ],
    [detail, navigate],
  )
  return (
    <DataGrid
      title={detail?.scans.length === 0 ? 'Scans list' : 'History list'}
      columns={columns}
      rows={detail?.scans}
      rowKey={(s) => s.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by seed name"
      empty={{ icon: SearchRemoveIcon, title: 'Result Not Found!', body: 'Scan results will be shown here once you start scanning domains.' }}
      error={{ title: 'Couldn’t load the scan history', body: 'Check your connection and try again.' }}
    />
  )
}

/** Findings › Issues / Entities / Technologies with search, Export, columns and date range. */
export function FindingsView({
  collectionId,
  counts,
  sub,
  onSub,
  initialQuery,
  onOpenIssue,
  onOpenEntity,
  reloadKey,
}: {
  collectionId: string
  counts?: CollectionDetail['counts']
  sub: FindingsTab
  onSub: (t: FindingsTab) => void
  initialQuery?: string
  onOpenIssue: (i: Issue) => void
  onOpenEntity: (e: Entity) => void
  reloadKey: number
}) {
  const badge = (n: number | undefined, on: boolean) => (
    <span className={cn('rounded-md px-1.5 py-0.5 text-xs font-medium', on ? 'bg-primary text-fg' : 'bg-[var(--tone-gray-bg)] text-fg')}>{n ?? '…'}</span>
  )
  const items: { id: FindingsTab; label: string }[] = [
    { id: 'issues', label: 'Issues' },
    { id: 'entities', label: 'Entities' },
    { id: 'technologies', label: 'Technologies' },
  ]
  return (
    <div className="flex flex-col gap-6">
      <Tabs
        variant="line"
        label="Findings"
        value={sub}
        onChange={onSub}
        items={items.map((t) => ({
          id: t.id,
          label: (
            <span className="flex items-center gap-2 text-base">
              {t.label}
              {badge(counts?.[t.id], sub === t.id)}
            </span>
          ),
        }))}
      />
      {sub === 'issues' && <IssuesTable key={`i${reloadKey}`} id={collectionId} initialQuery={initialQuery} onOpen={onOpenIssue} />}
      {sub === 'entities' && <EntitiesTable key="e" id={collectionId} initialQuery={initialQuery} onOpen={onOpenEntity} />}
      {sub === 'technologies' && <TechTable key="t" id={collectionId} initialQuery={initialQuery} />}
    </div>
  )
}

/** Shared toolbar for the three findings tables. */
function useFindingsToolbar<T>(opts: {
  name: string
  columns: { key: string; label: string }[]
  rows?: T[]
  csv: (r: T) => (string | number)[]
}) {
  const toast = useToast()
  const [range, setRange] = useState<DateRangeValue>({ kind: 'preset', id: '30d' })
  const [cols, setCols] = useState(opts.columns.map((c) => c.key))
  const [visible, setVisible] = useState<T[]>([])
  const toolbar = (status: string) => (
    <>
      <ToolbarDivider>
        <ExportMenu
          disabled={status !== 'success' || !opts.rows?.length}
          onExport={(f) => {
            if (f === 'csv') {
              downloadCsv(`attack-surface-${opts.name}`, opts.columns.map((c) => c.label), visible.map(opts.csv))
              toast({ tone: 'success', title: 'Export ready', body: `${visible.length} ${opts.name} downloaded as CSV.` })
            } else toast({ tone: 'info', title: 'Preparing PDF', body: `We’ll notify you when the PDF of ${visible.length} ${opts.name} is ready.` })
          }}
        />
      </ToolbarDivider>
      <ToolbarDivider>
        <ColumnsMenu columns={opts.columns} visible={cols} onChange={setCols} disabled={status !== 'success'} />
      </ToolbarDivider>
      <ToolbarDivider>
        <DateRangeFilter value={range} onChange={setRange} disabled={status !== 'success'} />
      </ToolbarDivider>
    </>
  )
  return { range, hidden: opts.columns.map((c) => c.key).filter((k) => !cols.includes(k)), setVisible, toolbar }
}

const seenCols = <T extends { firstSeen: string; lastSeen: string }>(): GridColumn<T>[] => [
  { key: 'first', header: 'First seen', cell: (r) => shortStamp(r.firstSeen), sort: (r) => r.firstSeen },
  { key: 'last', header: 'Last seen', cell: (r) => shortStamp(r.lastSeen), sort: (r) => r.lastSeen },
]

function IssuesTable({ id, initialQuery, onOpen }: { id: string; initialQuery?: string; onOpen: (i: Issue) => void }) {
  const fetch = useCallback(() => api.attackSurface.issues(id), [id])
  const q = useMockQuery(fetch)
  const columns = useMemo<GridColumn<Issue>[]>(
    () => [
      { key: 'name', header: 'Issue name', cell: (r) => r.name, sort: (r) => r.name, searchValue: (r) => r.name },
      { key: 'entity', header: 'Affected Entity', cell: (r) => r.entity, sort: (r) => r.entity, searchValue: (r) => r.entity },
      {
        key: 'severity',
        header: 'Severity',
        cell: (r) => <SeverityBadge level={r.severity} />,
        sort: (r) => sevOrder[r.severity],
        filter: { value: (r) => r.severity, options: (Object.keys(sevLabel) as Severity[]).map((s) => ({ value: s, label: sevLabel[s] })) },
      },
      ...seenCols<Issue>(),
    ],
    [],
  )
  const t = useFindingsToolbar({
    name: 'issues',
    rows: q.data,
    columns: columns.map((c) => ({ key: c.key, label: c.header })),
    csv: (r) => [r.name, r.entity, sevLabel[r.severity], r.firstSeen, r.lastSeen],
  })
  const rows = useMemo(() => q.data?.filter((r) => inDateRange(r.lastSeen, t.range)), [q.data, t.range])
  return (
    <DataGrid
      title="Findings results"
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      hidden={t.hidden}
      onVisibleRows={t.setVisible}
      initialQuery={initialQuery}
      initialSort={{ key: 'severity', dir: 'desc' }}
      searchPlaceholder="Search by issue or entity"
      onRowClick={onOpen}
      toolbar={t.toolbar(q.status)}
      empty={{ icon: SearchRemoveIcon, title: 'No issues found', body: 'Issues appear here after a scan finds a weakness on one of your entities.' }}
    />
  )
}

function EntitiesTable({ id, initialQuery, onOpen }: { id: string; initialQuery?: string; onOpen: (e: Entity) => void }) {
  const fetch = useCallback(() => api.attackSurface.entities(id), [id])
  const q = useMockQuery(fetch)
  const columns = useMemo<GridColumn<Entity>[]>(
    () => [
      {
        key: 'name',
        header: 'Entity name',
        cell: (r) => (
          <button type="button" className={linkCls} onClick={(e) => (e.stopPropagation(), onOpen(r))}>
            {r.name}
          </button>
        ),
        sort: (r) => r.name,
        searchValue: (r) => r.name,
      },
      { key: 'type', header: 'Type', cell: (r) => r.type, sort: (r) => r.type, filter: { value: (r) => r.type } },
      { key: 'country', header: 'Country', cell: (r) => r.country, sort: (r) => r.country, filter: { value: (r) => r.country, search: true } },
      ...seenCols<Entity>(),
    ],
    [onOpen],
  )
  const t = useFindingsToolbar({
    name: 'entities',
    rows: q.data,
    columns: columns.map((c) => ({ key: c.key, label: c.header })),
    csv: (r) => [r.name, r.type, r.country, r.firstSeen, r.lastSeen],
  })
  const rows = useMemo(() => q.data?.filter((r) => inDateRange(r.lastSeen, t.range)), [q.data, t.range])
  return (
    <DataGrid
      title="Findings results"
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      hidden={t.hidden}
      onVisibleRows={t.setVisible}
      initialQuery={initialQuery}
      searchPlaceholder="Search by entity name"
      onRowClick={onOpen}
      toolbar={t.toolbar(q.status)}
      empty={{ icon: SearchRemoveIcon, title: 'No entities found', body: 'Domains and IPs discovered from your seeds appear here.' }}
    />
  )
}

function TechTable({ id, initialQuery }: { id: string; initialQuery?: string }) {
  const toast = useToast()
  const fetch = useCallback(() => api.attackSurface.technologies(id), [id])
  const q = useMockQuery(fetch)
  const pool = api.attackSurface.labelPool()
  const columns = useMemo<GridColumn<Technology>[]>(
    () => [
      { key: 'name', header: 'Technology name', cell: (r) => r.name, sort: (r) => r.name, searchValue: (r) => r.name },
      { key: 'cpe', header: 'CPE Type', cell: (r) => r.cpeType, sort: (r) => r.cpeType, filter: { value: (r) => r.cpeType } },
      {
        key: 'labels',
        header: 'Labels',
        cell: (r) => (
          <TagsCell
            label="label"
            tags={r.labels}
            pool={pool}
            onChange={(labels) =>
              api.attackSurface
                .setLabels(id, r.id, labels)
                .then(() => toast({ tone: 'success', title: 'Labels updated', body: `${r.name} now has ${labels.length || 'no'} label${labels.length === 1 ? '' : 's'}.` }))
                .catch((e: Error) => {
                  toast({ tone: 'error', title: 'Couldn’t update labels', body: e.message })
                  throw e
                })
            }
          />
        ),
        sort: (r) => r.labels.length,
        filter: { value: (r) => r.labels },
        searchValue: (r) => r.labels.join(' '),
      },
      ...seenCols<Technology>(),
    ],
    [id, pool, toast],
  )
  const t = useFindingsToolbar({
    name: 'technologies',
    rows: q.data,
    columns: columns.map((c) => ({ key: c.key, label: c.header })),
    csv: (r) => [r.name, r.cpeType, r.labels.join('; '), r.firstSeen, r.lastSeen],
  })
  const rows = useMemo(() => q.data?.filter((r) => inDateRange(r.lastSeen, t.range)), [q.data, t.range])
  return (
    <DataGrid
      title="Findings results"
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      hidden={t.hidden}
      onVisibleRows={t.setVisible}
      initialQuery={initialQuery}
      searchPlaceholder="Search by technology name"
      toolbar={t.toolbar(q.status)}
      empty={{ icon: SearchRemoveIcon, title: 'No technologies found', body: 'Software and services fingerprinted on your entities appear here.' }}
    />
  )
}

/** Keep a local copy of the collection so mutations update the page without a reload. */
export function useCollection(id: string) {
  const fetch = useCallback(() => api.attackSurface.collection(id), [id])
  const q = useMockQuery(fetch)
  const [detail, setDetail] = useState<CollectionDetail | undefined>()
  useEffect(() => setDetail(q.data), [q.data])
  return { ...q, detail: q.status === 'success' ? (detail ?? q.data) : undefined, setDetail }
}
