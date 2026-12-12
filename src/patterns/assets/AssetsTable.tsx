import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown01Icon,
  Cancel01Icon,
  ComputerIcon,
  Delete02Icon,
  FileExportIcon,
  LayoutTwoColumnIcon,
  MinusSignIcon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Switch } from '@/components/forms/Fields'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { coverageOf, type Asset } from '@/mocks/discover/assets'
import { DepartmentEdit, TagsAdd, TypeEdit, type UpdateFn } from './editors'
import { ChoiceMenu, ManageColumnsMenu } from './menus'
import { Anchored, AssetStatusBadge, CoverageBars, criticalityLabel, MonitorBadge, OsLabel, TagChip } from './parts'

export const columnChoices = [
  { key: 'host', label: 'Host name', locked: true },
  { key: 'ip', label: 'Private IP' },
  { key: 'mac', label: 'Mac address' },
  { key: 'department', label: 'Department' },
  { key: 'tag', label: 'Tag' },
  { key: 'type', label: 'Type' },
  { key: 'monitor', label: 'Monitor' },
  { key: 'status', label: 'Status' },
  { key: 'coverage', label: 'Coverage' },
  { key: 'organization', label: 'Organization' },
]

/** Figma: "Pattern / Assets / Asset row" — host cell (criticality + link + OS). */
export function HostCell({ asset }: { asset: Asset }) {
  return (
    <span className="flex items-center gap-2">
      <span title={`Criticality: ${criticalityLabel[asset.criticality]}`}>
        <SeverityIcon level={asset.criticality} />
        <span className="sr-only">Criticality {criticalityLabel[asset.criticality]}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <Link
          to={withFlags(`/discover/assets/${asset.id}`)}
          onClick={(e) => e.stopPropagation()}
          className="max-w-[160px] truncate text-sm font-medium text-link underline underline-offset-2 hover:text-fg"
        >
          {asset.hostname}
        </Link>
        <OsLabel asset={asset} />
      </span>
    </span>
  )
}

function IpCell({ asset }: { asset: Asset }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="text-sm text-fg">{asset.privateIps[0]}</span>
      {asset.publicIp && (
        <span className="flex items-center gap-2 text-xs text-fg-secondary">
          <span className="rounded-sm bg-control px-1.5 py-0.5 text-2xs font-medium text-fg">PUB</span>
          {asset.publicIp}
        </span>
      )}
    </span>
  )
}

/**
 * Figma: "Pattern / Assets / Assets table" (instance 265:50868) — "Assets list" with search (name, IP, MAC,
 * username), Show Deleted Only ([2.4]), Export ([3.7]), Manage columns ([3.6]), column filters
 * ([3]–[3.5]: Host name · Criticality, Department, Tag, Type, Monitor, Status), bulk bar ([2.5]),
 * inline edits ([4]–[4.6]). States: loading [1.1], empty [1.2], error [1.3], search [2]/[2.1], filtered [2.2]/[2.3].
 */
export function AssetsTable({
  rows,
  status,
  onRetry,
  onOpen,
  update,
  showDeleted,
  onShowDeleted,
  selected,
  onSelected,
  onBulkDelete,
  initialFilters,
  defaultColumns,
  activeId,
}: {
  rows?: Asset[]
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onOpen: (a: Asset) => void
  update: UpdateFn
  showDeleted: boolean
  onShowDeleted: (v: boolean) => void
  selected: string[]
  onSelected: (ids: string[]) => void
  onBulkDelete: () => void
  initialFilters?: Record<string, string[]>
  defaultColumns: string[]
  activeId?: string
}) {
  const toast = useToast()
  const [cols, setCols] = useState(defaultColumns)
  const shown = useMemo(() => (rows ?? []).filter((a) => a.deleted === showDeleted), [rows, showDeleted])
  const selectable = !showDeleted
  const allOn = shown.length > 0 && shown.every((a) => selected.includes(a.id))
  const someOn = selected.length > 0 && !allOn

  const toggle = (id: string) => onSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  const all: Column<Asset>[] = [
    {
      key: 'select',
      label: 'Select all assets',
      width: '64px',
      header: (
        <button
          type="button"
          role="checkbox"
          aria-checked={someOn ? 'mixed' : allOn}
          aria-label="Select all assets"
          onClick={() => onSelected(allOn ? [] : shown.map((a) => a.id))}
          className="grid place-items-center"
        >
          {someOn ? (
            <span className="grid size-5 place-items-center rounded-[var(--checkbox-radius)] bg-primary">
              <Icon icon={MinusSignIcon} size={14} strokeWidth={2} />
            </span>
          ) : (
            <Checkbox checked={allOn} />
          )}
        </button>
      ),
      cell: (a) => (
        <button
          type="button"
          role="checkbox"
          aria-checked={selected.includes(a.id)}
          aria-label={`Select ${a.hostname}`}
          onClick={(e) => {
            e.stopPropagation()
            toggle(a.id)
          }}
          className="grid place-items-center"
        >
          <Checkbox checked={selected.includes(a.id)} />
        </button>
      ),
    },
    {
      key: 'host',
      header: 'Host name',
      width: '200px',
      cell: (a) => <HostCell asset={a} />,
      searchValue: (a) => `${a.hostname} ${a.users.join(' ')} ${a.lastSeenUser ?? ''}`,
      filter: {
        value: (a) => criticalityLabel[a.criticality],
        options: ['Critical', 'High', 'Medium', 'Low'].map((v) => ({ value: v, label: v })),
      },
    },
    {
      key: 'ip',
      header: 'Private IP',
      width: '170px',
      cell: (a) => <IpCell asset={a} />,
      searchValue: (a) => `${a.privateIps.join(' ')} ${a.publicIp ?? ''}`,
    },
    {
      key: 'mac',
      header: 'Mac address',
      width: '170px',
      cell: (a) => <span className="text-xs text-fg">{a.mac}</span>,
      searchValue: (a) => `${a.mac} ${a.mac.replace(/:/g, '')}`,
    },
    {
      key: 'department',
      header: 'Department',
      width: '170px',
      cell: (a) => (
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-fg">{a.department ?? '-'}</span>
          {!a.deleted && <DepartmentEdit asset={a} update={update} />}
        </span>
      ),
      filter: { value: (a) => a.department ?? 'Not set', search: true },
    },
    {
      key: 'tag',
      header: 'Tag',
      width: '180px',
      cell: (a) => (
        <span className="flex items-center gap-2">
          {a.tags[0] ? <TagChip label={a.tags[0]} /> : <span className="text-xs text-fg-muted">No tags</span>}
          {a.tags.length > 1 && (
            <span className="text-xs text-fg-secondary" title={a.tags.slice(1).join(', ')}>
              +{a.tags.length - 1}
            </span>
          )}
          {!a.deleted && <TagsAdd asset={a} update={update} />}
        </span>
      ),
      filter: { value: (a) => (a.tags.length ? a.tags : ['No tags']), search: true },
    },
    {
      key: 'type',
      header: 'Type',
      width: '170px',
      cell: (a) => (
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-fg">{a.type}</span>
          {!a.deleted && <TypeEdit asset={a} update={update} />}
        </span>
      ),
      filter: { value: (a) => a.type, search: true },
    },
    {
      key: 'monitor',
      header: 'Monitor',
      width: '160px',
      cell: (a) => <MonitorBadge protected={coverageOf(a).protected} />,
      filter: { value: (a) => (coverageOf(a).protected ? 'Protected' : 'Unprotected') },
    },
    {
      key: 'status',
      header: 'Status',
      width: '150px',
      cell: (a) => <AssetStatusBadge status={a.status} />,
      filter: { value: (a) => a.status, options: ['Active', 'Inactive', 'Quarantined'].map((v) => ({ value: v, label: v })) },
    },
    {
      key: 'coverage',
      header: 'Coverage',
      width: '110px',
      cell: (a) => {
        const c = coverageOf(a)
        return <CoverageBars enabled={c.enabled} total={c.total} level={c.level} />
      },
    },
    {
      key: 'organization',
      header: 'Organization',
      width: '170px',
      cell: (a) => <span className="text-xs text-fg">{a.organization}</span>,
      filter: { value: (a) => a.organization, search: true },
      searchValue: (a) => a.organization,
    },
  ]
  const columns = all.filter((c) => (c.key === 'select' ? selectable : cols.includes(c.key)))

  const exportAs = (fmt: 'csv' | 'pdf') => {
    if (fmt === 'pdf') {
      toast({ tone: 'info', title: 'Preparing your PDF', body: `${shown.length} assets. We’ll notify you when the report is ready to download.` })
      return
    }
    const head = ['Host name', 'OS', 'Criticality', 'Private IP', 'Public IP', 'MAC', 'Department', 'Tags', 'Type', 'Monitor', 'Status', 'Coverage', 'Organization']
    const lines = shown.map((a) => {
      const c = coverageOf(a)
      return [a.hostname, a.os, a.criticality, a.privateIps.join(' '), a.publicIp ?? '', a.mac, a.department ?? '', a.tags.join('; '), a.type, c.protected ? 'Protected' : 'Unprotected', a.status, `${c.enabled}/${c.total}`, a.organization]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    })
    const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'assets.csv'
    link.click()
    URL.revokeObjectURL(url)
    toast({ tone: 'success', title: 'Export ready', body: `assets.csv · ${shown.length} assets` })
  }

  // Bulk bar sits between the header and the column headers (Figma [2.5]); we open a gap above the table.
  const wrap = useRef<HTMLDivElement>(null)
  const [barTop, setBarTop] = useState<number | null>(null)
  const bulk = selectable && selected.length > 0
  useLayoutEffect(() => {
    const table = wrap.current?.querySelector('table')
    if (!bulk || !table || !wrap.current) return setBarTop(null)
    setBarTop(table.getBoundingClientRect().top - wrap.current.getBoundingClientRect().top - 56)
  }, [bulk, selected, status, rows])

  return (
    <div ref={wrap} className={cn('relative', bulk && '[&_table]:mt-14')}>
      <TableBlock
        title="Assets list"
        columns={columns}
        rows={status === 'success' ? shown : undefined}
        rowKey={(a) => a.id}
        status={status}
        onRetry={onRetry}
        onRowClick={onOpen}
        initialFilters={initialFilters}
        searchPlaceholder="Search by (Name, IP, MAC, USERNAME)"
        rowClassName={(a) => (selected.includes(a.id) || a.id === activeId ? 'bg-selected' : undefined)}
        empty={
          showDeleted
            ? { title: 'No deleted assets', body: 'Assets you mark as deleted show up here until they become active again.', icon: Delete02Icon }
            : { title: 'No assets yet', body: 'Assets appear here once a sensor or integration reports them. Connect a data source to start discovering.', icon: ComputerIcon }
        }
        error={{ title: 'Couldn’t load assets', body: 'Something went wrong while fetching the assets list. Nothing was changed — try again.' }}
        toolbar={
          <>
            <Switch checked={showDeleted} onChange={onShowDeleted} label="Show Deleted Only" />
            <span className="h-6 w-px bg-line" aria-hidden />
            <Anchored
              align="end"
              trigger={({ open, toggle, ref }) => (
                <button
                  ref={ref}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  onClick={toggle}
                  disabled={status !== 'success' || shown.length === 0}
                  className="inline-flex h-9 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-control-hover disabled:opacity-50"
                >
                  <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {({ close }) => (
                <ChoiceMenu
                  label="Export as"
                  width={260}
                  items={[
                    { id: 'pdf' as const, label: 'PDF' },
                    { id: 'csv' as const, label: 'CSV' },
                  ]}
                  onSelect={(f) => {
                    close()
                    exportAs(f)
                  }}
                />
              )}
            </Anchored>
            <span className="h-6 w-px bg-line" aria-hidden />
            <Anchored
              align="end"
              estimatedHeight={400}
              trigger={({ open, toggle, ref }) => (
                <button
                  ref={ref}
                  type="button"
                  aria-label="Manage table columns"
                  aria-haspopup="dialog"
                  aria-expanded={open}
                  onClick={toggle}
                  className="inline-flex h-9 items-center gap-1 rounded-md px-2 hover:bg-control-hover"
                >
                  <Icon icon={LayoutTwoColumnIcon} size={20} /> <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {() => <ManageColumnsMenu columns={columnChoices} visible={cols} onChange={setCols} />}
            </Anchored>
          </>
        }
      />
      {bulk && barTop !== null && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="animate-fade absolute inset-x-0 z-10 flex h-14 items-center gap-6 rounded-lg border border-line-brand bg-inset px-5"
          style={{ top: barTop }}
        >
          <span className="flex items-center gap-3 text-sm font-medium">
            <span className="grid size-5 place-items-center rounded-[var(--checkbox-radius)] bg-primary">
              <Icon icon={MinusSignIcon} size={14} strokeWidth={2} />
            </span>
            Selected assets list ({selected.length})
          </span>
          <span className="h-6 w-px bg-line" aria-hidden />
          <button type="button" onClick={onBulkDelete} className="inline-flex items-center gap-2 text-sm font-medium text-destructive-fg hover:underline">
            <Icon icon={Delete02Icon} size={18} /> Mark as deleted
          </button>
          <span className="h-6 w-px bg-line" aria-hidden />
          <button type="button" onClick={() => onSelected([])} className="inline-flex items-center gap-2 text-sm font-medium hover:underline">
            <Icon icon={Cancel01Icon} size={18} /> Clear
          </button>
        </div>
      )}
    </div>
  )
}
