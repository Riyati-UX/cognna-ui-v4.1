import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Add01Icon, AddCircleIcon, ArrowDown01Icon, FileExportIcon, GridTableIcon, InformationCircleIcon, MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Button } from '@/components/ui/Button'
import { DropListDivider, DropListGroupLabel, DropListItem, DropListPanel, DropListSearch } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tooltip } from '@/components/ui/Tooltip'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type { CaseRecord } from '@/mocks/respond/cases'
import { DateRangeFilter } from '@/patterns/home/DateRangeFilter'
import type { DateRange } from '@/mocks/data/home'
import { CaseStatusBadge, OptionRow, SlaBadge, fmtShort, severityLabel, severityOrder, slaBucket, slaBuckets, statusMeta, statusOrder, caseHref, downloadCasesCsv } from './caseMeta'
import { ActionsList, rowMenuItems, type MenuAction } from './CaseRecord'
import { FloatingMenu } from './FloatingMenu'
import { TagsPanel } from './Pickers'

/** Tags cell: first tag + count, or the "+" button that opens the Tags drop list [13]. */
function TagsCell({ c, onChanged }: { c: CaseRecord; onChanged: (c: CaseRecord) => void }) {
  const toast = useToast()
  const all = useMockQuery(api.cases.tags)
  return (
    <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      {c.tags[0] && <span className="inline-flex h-8 max-w-[88px] items-center rounded-md bg-control px-2 text-sm font-medium text-fg" title={c.tags[0]}><span className="truncate">{c.tags[0]}</span></span>}
      {c.tags.length > 1 && <span className="inline-flex h-8 items-center rounded-md bg-control px-2 text-xs font-medium">+{c.tags.length - 1}</span>}
      <FloatingMenu
        align="end"
        trigger={({ open, toggle, ref }) =>
          c.tags.length ? (
            <button ref={ref} type="button" aria-label={`Edit tags of ${c.id}`} aria-expanded={open} onClick={toggle} className="grid size-6 place-items-center rounded-md text-fg-muted opacity-0 group-hover/row:opacity-100 hover:bg-control-hover focus-visible:opacity-100">
              <Icon icon={AddCircleIcon} size={16} />
            </button>
          ) : (
            <button ref={ref} type="button" aria-label={`Add tags to ${c.id}`} aria-expanded={open} onClick={toggle} className="grid size-8 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover">
              <Icon icon={Add01Icon} size={18} />
            </button>
          )
        }
      >
        {() => (
          <TagsPanel
            tags={all.data ?? []}
            value={c.tags}
            onToggle={(t, on) =>
              api.cases
                .update(c.id, { tags: on ? [...c.tags, t] : c.tags.filter((x) => x !== t) })
                .then(onChanged)
                .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message }))
            }
            onCreate={(n) => api.cases.createTag(n).then(() => (all.refetch(), api.cases.update(c.id, { tags: [...c.tags, n] }).then(onChanged)))}
          />
        )}
      </FloatingMenu>
    </span>
  )
}

const columnDefs = [
  { key: 'id', label: 'CASE-ID', locked: true },
  { key: 'status', label: 'Status' },
  { key: 'title', label: 'Case title', locked: true },
  { key: 'sla', label: 'SLA' },
  { key: 'created', label: 'Created date' },
  { key: 'createdBy', label: 'Created by' },
  { key: 'severity', label: 'Severity' },
  { key: 'org', label: 'Organization' },
  { key: 'assignee', label: 'Assigned to' },
  { key: 'threats', label: 'Threats included' },
  { key: 'tags', label: 'Tags' },
]

/** Figma: "Drop list / Menu / Table columns" [5.7] — Manage table columns, search, checkboxes, n/10. */
function ColumnsMenu({ hidden, onChange, available }: { hidden: string[]; onChange: (h: string[]) => void; available: typeof columnDefs }) {
  const [q, setQ] = useState('')
  const shown = available.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <DropListPanel width={240} label="Manage table columns" role="dialog">
      <DropListGroupLabel count={undefined}>
        <span className="flex w-full justify-between">
          Manage table columns
          <span>
            {available.length - hidden.length}/{available.length}
          </span>
        </span>
      </DropListGroupLabel>
      <DropListSearch value={q} onChange={setQ} placeholder="Search columns" />
      <DropListDivider />
      <div className="max-h-72 overflow-y-auto">
        {shown.map((c) => (
          <DropListItem
            key={c.key}
            label={c.label}
            selection="checkbox"
            checked={!hidden.includes(c.key)}
            disabled={c.locked}
            onSelect={() => onChange(hidden.includes(c.key) ? hidden.filter((h) => h !== c.key) : [...hidden, c.key])}
          />
        ))}
      </div>
    </DropListPanel>
  )
}

/**
 * Figma: "Respond / Cases table" — Cases list ( n ) with search (Case ID, title, description), Export [5.5],
 * Columns [5.7], Date range [5.6], Create case; column filters incl. Status [5.8] and SLA [5.9];
 * row → case drawer, CASE-ID → case page, ⋯ → Case actions [5] / [5.1]. Organization column for
 * MSSP / Super users only.
 */
export function CasesTable({
  rows,
  status,
  onRetry,
  range,
  onRange,
  onRowClick,
  onAction,
  onChanged,
  onCreate,
  selectedId,
  initialFilters,
}: {
  rows?: CaseRecord[]
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  range: DateRange
  onRange: (r: DateRange) => void
  onRowClick: (c: CaseRecord) => void
  onAction: (a: MenuAction, c: CaseRecord) => void
  onChanged: (c: CaseRecord) => void
  onCreate: () => void
  selectedId?: string
  initialFilters?: Record<string, string[]>
}) {
  const toast = useToast()
  const showOrg = currentRole() !== 'client'
  const available = columnDefs.filter((c) => showOrg || c.key !== 'org')
  const [hidden, setHidden] = useState<string[]>([])

  const columns = useMemo<Column<CaseRecord>[]>(() => {
    const all: Column<CaseRecord>[] = [
      {
        key: 'id',
        header: 'CASE-ID',
        width: '110px',
        cell: (r) => (
          <Link to={caseHref(`/respond/cases/${r.id}`)} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-link hover:underline">
            {r.id}
          </Link>
        ),
        searchValue: (r) => `${r.id} ${r.title} ${r.description}`,
      },
      {
        key: 'status',
        header: 'Status',
        cell: (r) => <CaseStatusBadge status={r.status} />,
        filter: { value: (r) => statusMeta[r.status].label, options: statusOrder.map((s) => ({ value: statusMeta[s].label, label: statusMeta[s].label })) },
      },
      { key: 'title', header: 'Case title', width: '116px', cell: (r) => <span className="block w-[116px] truncate text-fg" title={r.title}>{r.title}</span> },
      {
        key: 'sla',
        label: 'SLA',
        header: (
          <span className="flex items-center gap-2">
            SLA
            <Tooltip content="Time left before the SLA target for the case severity. On hold and closed cases show the locked MTTR.">
              {(t) => (
                <span {...t} tabIndex={0} aria-label="About SLA" className="text-fg-secondary">
                  <Icon icon={InformationCircleIcon} size={16} />
                </span>
              )}
            </Tooltip>
          </span>
        ),
        cell: (r) => <SlaBadge c={r} />,
        filter: { value: slaBucket, options: slaBuckets.map((b) => ({ value: b, label: b })) },
      },
      { key: 'created', header: 'Created date', cell: (r) => <span className="whitespace-nowrap" title={`${fmtShort(r.createdAt)} UTC`}>{fmtShort(r.createdAt).slice(0, 10)}</span>, sort: (r) => r.createdAt },
      { key: 'createdBy', header: 'Created by', cell: (r) => <span className="block max-w-[104px] truncate whitespace-nowrap" title={r.createdBy}>{r.createdBy}</span>, filter: { value: (r) => r.createdBy } },
      {
        key: 'severity',
        header: 'Severity',
        cell: (r) => <SeverityBadge level={r.severity} label={severityLabel[r.severity]} />,
        filter: { value: (r) => severityLabel[r.severity], options: [...severityOrder].reverse().map((s) => ({ value: severityLabel[s], label: severityLabel[s] })) },
      },
      { key: 'org', header: 'Organization', cell: (r) => <span className="block max-w-[104px] truncate whitespace-nowrap" title={r.org}>{r.org}</span>, filter: { value: (r) => r.org, search: true } },
      { key: 'assignee', header: 'Assigned to', cell: (r) => <span className={cn('block max-w-[104px] truncate whitespace-nowrap', !r.assignee && 'text-fg-muted')} title={r.assignee ?? 'Unassigned'}>{r.assignee ?? 'Unassigned'}</span>, filter: { value: (r) => r.assignee ?? 'Unassigned', search: true } },
      {
        key: 'threats',
        header: 'Threats included',
        cell: (r) =>
          r.threats.length ? (
            <span className="flex items-center gap-1 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
              <Link to={caseHref(`/detect/threats/${r.threats[0]}`)} className="hover:text-link hover:underline">
                {r.threats[0]}
              </Link>
              {r.threats.length > 1 && <span className="text-xs text-fg-muted">+{r.threats.length - 1}</span>}
            </span>
          ) : (
            <span className="text-fg-muted">Manual</span>
          ),
      },
      { key: 'tags', header: 'Tags', cell: (r) => <TagsCell c={r} onChanged={onChanged} />, filter: { value: (r) => (r.tags.length ? r.tags : ['No tags']) } },
      {
        key: 'action',
        header: 'Action',
        align: 'center',
        width: '80px',
        cell: (r) => (
          <span onClick={(e) => e.stopPropagation()} className="inline-flex">
            <FloatingMenu
              trigger={({ open, toggle, ref }) => (
                <button ref={ref} type="button" aria-label={`Actions for ${r.id}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('grid size-10 place-items-center rounded-md border border-line-focus transition-colors hover:bg-control-hover', open && 'bg-control')}>
                  <Icon icon={MoreHorizontalIcon} size={18} />
                </button>
              )}
            >
              {({ close }) => <ActionsList items={rowMenuItems(r)} onPick={(a) => onAction(a, r)} close={close} />}
            </FloatingMenu>
          </span>
        ),
      },
    ]
    return all.filter((c) => !hidden.includes(c.key) && (showOrg || c.key !== 'org'))
  }, [hidden, showOrg, onAction, onChanged])

  return (
    <TableBlock
      title="Cases list"
      count={rows?.length}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      onRowClick={onRowClick}
      rowClassName={(r) => cn('group/row', r.id === selectedId && 'bg-selected-wash')}
      searchPlaceholder="Search by ID, title or description"
      initialFilters={initialFilters}
      empty={{
        title: 'No cases yet',
        body: 'Create a case from a threat or start one here.',
        action: (
          <Button leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={onCreate}>
            Create case
          </Button>
        ),
      }}
      error={{ title: 'Couldn’t load cases', body: 'Something went wrong on our side. Try again in a moment.' }}
      toolbar={
        <>
          <FloatingMenu
            estimatedHeight={90}
            trigger={({ open, toggle, ref }) => (
              <button ref={ref} type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={status !== 'success'} className={cn('flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50', open && 'bg-control')}>
                <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={260} label="Export as">
                {['PDF', 'CSV'].map((f) => (
                  <OptionRow
                    key={f}
                    label={f}
                    onSelect={() => {
                      close()
                      if (f === 'CSV') {
                        downloadCasesCsv('cases.csv', rows ?? [])
                        return toast({ tone: 'success', title: 'CSV exported', body: `${rows?.length ?? 0} cases are in cases.csv in your downloads.` })
                      }
                      toast({ tone: 'info', title: 'Preparing PDF…', body: `${rows?.length ?? 0} cases will download when the file is ready.` })
                      setTimeout(() => toast({ tone: 'success', title: 'PDF exported', body: 'cases.pdf is in your downloads.' }), 1600)
                    }}
                  />
                ))}
              </DropListPanel>
            )}
          </FloatingMenu>
          <FloatingMenu
            estimatedHeight={400}
            trigger={({ open, toggle, ref }) => (
              <button ref={ref} type="button" aria-label="Manage table columns" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} className={cn('flex h-10 items-center gap-1 rounded-md px-2 hover:bg-control-hover', open && 'bg-control')}>
                <Icon icon={GridTableIcon} size={20} /> <Icon icon={ArrowDown01Icon} size={16} />
              </button>
            )}
          >
            {() => <ColumnsMenu hidden={hidden} onChange={setHidden} available={available} />}
          </FloatingMenu>
          <DateRangeFilter value={range} onChange={onRange} />
          <Button size="lg" leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={onCreate}>
            Create case
          </Button>
        </>
      }
    />
  )
}
