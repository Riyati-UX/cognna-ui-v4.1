import { useCallback, useMemo, useState } from 'react'
import {
  Add01Icon,
  AppleIcon,
  ArrowDown01Icon,
  ArrowDownDoubleIcon,
  ArrowUpDoubleIcon,
  ComputerIcon,
  EqualSignIcon,
  FileExportIcon,
  LayoutTwoColumnIcon,
  PencilEdit02Icon,
  SecurityBlockIcon,
  ServerStack01Icon,
  Shield01Icon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { SelectField, Switch } from '@/components/forms/Fields'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { assetDepartments, assetTags, assetTypes, type AssetRisk, type OrgAsset } from '@/mocks/settings/orgTabs'
import { StackedFooter, StatusDot } from './shared'
import { statusFilterFromUrl, useAction, useRows } from './hooks'

/**
 * Figma: View Organization › Assets list (67:71555) — DS "Table Block".
 * Toolbar: search (name, IP, MAC) · Show Deleted Only · Export ▾ · Columns ▾. Row: select, Host name (risk · OS),
 * Private IP (+PUB), MAC, Department (edit), Tag (+ add), Type (edit), Monitor, Status, Coverage (n/4).
 * States: filter hover 67:72726 · loading 67:84696 · empty 67:85675 · no results 67:86358 · error 67:87049 ·
 * filter Status 204:131421 · filtered 204:130429.
 * URL flags: ?tabState=loading|empty|error (or page-wide ?state=) · ?status=Quarantined (filtered) · ?deleted=1 (Show Deleted Only) · ?asset=error (edits fail).
 */
const riskIcon: Record<AssetRisk, { icon: IconSvgElement; color: string; label: string }> = {
  low: { icon: ArrowDownDoubleIcon, color: 'var(--tone-green-fg)', label: 'Low risk' },
  medium: { icon: EqualSignIcon, color: 'var(--tone-yellow-fg)', label: 'Medium risk' },
  high: { icon: ArrowUpDoubleIcon, color: 'var(--tone-orange-fg)', label: 'High risk' },
  critical: { icon: ArrowUpDoubleIcon, color: 'var(--tone-red-fg)', label: 'Critical risk' },
}
const osIcon = { windows: ComputerIcon, mac: AppleIcon, linux: ServerStack01Icon }
const coverageTone = ['gray', 'orange', 'yellow', 'blue', 'green'] as const

type Edit = { asset: OrgAsset; field: 'department' | 'type' | 'tags' }

const optionalCols = [
  { value: 'privateIp', label: 'Private IP' },
  { value: 'mac', label: 'Mac address' },
  { value: 'department', label: 'Department' },
  { value: 'tags', label: 'Tag' },
  { value: 'type', label: 'Type' },
  { value: 'monitor', label: 'Monitor' },
  { value: 'status', label: 'Status' },
  { value: 'coverage', label: 'Coverage' },
]

export function OrgAssetsTab({ orgId }: { orgId: string }) {
  const toast = useToast()
  const fn = useCallback(() => api.orgTabs.assets(orgId), [orgId])
  const { status, rows, setRows, refetch } = useRows(fn)
  const [deletedOnly, setDeletedOnly] = useState(() => new URLSearchParams(window.location.search).get('deleted') === '1')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [hidden, setHidden] = useState<string[]>([])
  const [edit, setEdit] = useState<Edit | null>(null)

  const visibleRows = useMemo(() => rows?.filter((a) => a.deleted === deletedOnly), [rows, deletedOnly])

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const editBtn = (a: OrgAsset, field: Edit['field'], label: string) => (
    <button
      type="button"
      aria-label={`Edit ${label} of ${a.hostName}`}
      onClick={() => setEdit({ asset: a, field })}
      className="grid size-7 shrink-0 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg"
    >
      <Icon icon={PencilEdit02Icon} size={16} />
    </button>
  )

  const all: Column<OrgAsset>[] = [
    {
      key: 'select',
      header: '',
      width: '56px',
      cell: (a) => (
        <label className="grid size-8 cursor-pointer place-items-center">
          <input type="checkbox" className="peer sr-only" checked={selected.has(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.hostName}`} />
          <Checkbox checked={selected.has(a.id)} className="peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus" />
        </label>
      ),
    },
    {
      key: 'hostName',
      header: 'Host name',
      width: '190px',
      searchValue: (a) => a.hostName,
      filter: { value: (a) => riskIcon[a.risk].label, options: (['low', 'medium', 'high', 'critical'] as const).map((r) => ({ value: riskIcon[r].label, label: riskIcon[r].label })) },
      cell: (a) => {
        const r = riskIcon[a.risk]
        return (
          <span className="flex items-center gap-3">
            <span style={{ color: r.color }} title={r.label} aria-label={r.label} role="img">
              <Icon icon={r.icon} size={16} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-link underline underline-offset-2">{a.hostName}</span>
              <span className="flex items-center gap-1 text-xs text-fg-muted">
                <Icon icon={osIcon[a.osKind]} size={14} /> {a.os}
              </span>
            </span>
          </span>
        )
      },
    },
    {
      key: 'privateIp',
      header: 'Private IP',
      width: '150px',
      searchValue: (a) => `${a.privateIp} ${a.publicIp ?? ''}`,
      cell: (a) => (
        <span className="flex flex-col gap-1">
          <span className="text-fg">{a.privateIp}</span>
          {a.publicIp && (
            <span className="flex items-center gap-2 text-xs text-fg-muted">
              <span className="rounded-sm bg-[var(--tone-gray-bg)] px-1.5 py-0.5 text-2xs font-medium text-fg">PUB</span>
              {a.publicIp}
            </span>
          )}
        </span>
      ),
    },
    { key: 'mac', header: 'Mac address', width: '130px', searchValue: (a) => a.mac, cell: (a) => a.mac },
    {
      key: 'department',
      header: 'Department',
      width: '130px',
      filter: { value: (a) => a.department || '—' },
      cell: (a) => (
        <span className="flex items-center justify-between gap-2">
          <span className="truncate">{a.department || '—'}</span>
          {editBtn(a, 'department', 'department')}
        </span>
      ),
    },
    {
      key: 'tags',
      header: 'Tag',
      width: '120px',
      filter: { value: (a) => a.tags },
      cell: (a) => (
        <span className="flex items-center gap-2">
          <span className="flex h-8 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-sm font-medium whitespace-nowrap text-fg" title={a.tags.join(', ')}>
            {a.tags[0]}
            {a.tags.length > 1 && <span className="ml-1 text-fg-muted">+{a.tags.length - 1}</span>}
          </span>
          <button
            type="button"
            aria-label={`Add tag to ${a.hostName}`}
            onClick={() => setEdit({ asset: a, field: 'tags' })}
            className="grid size-8 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover"
          >
            <Icon icon={Add01Icon} size={18} />
          </button>
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      width: '130px',
      filter: { value: (a) => a.type },
      cell: (a) => (
        <span className="flex items-center justify-between gap-2">
          <span className="truncate">{a.type}</span>
          {editBtn(a, 'type', 'type')}
        </span>
      ),
    },
    {
      key: 'monitor',
      header: 'Monitor',
      width: '140px',
      filter: { value: (a) => a.monitor },
      cell: (a) => (
        <Badge tone={a.monitor === 'Protected' ? 'green' : 'red'} size={28}>
          <Icon icon={a.monitor === 'Protected' ? Shield01Icon : SecurityBlockIcon} size={16} /> {a.monitor}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '130px',
      filter: { value: (a) => a.status, options: ['Active', 'Quarantined', 'Inactive'].map((v) => ({ value: v, label: v })) },
      cell: (a) => <StatusDot status={a.status} />,
    },
    {
      key: 'coverage',
      header: 'Coverage',
      width: '80px',
      filter: { value: (a) => `${a.coverage}/4` },
      cell: (a) => (
        <span className="flex items-center gap-2" aria-label={`Coverage ${a.coverage} of 4`}>
          <span className="flex gap-0.5" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="h-3.5 w-[3px] rounded-full"
                style={{ background: i < a.coverage ? `var(--tone-${coverageTone[a.coverage]}-solid)` : 'var(--tone-gray-bg)' }}
              />
            ))}
          </span>
          <span className="text-xs" style={{ color: `var(--tone-${coverageTone[a.coverage]}-fg)` }}>
            {a.coverage}/4
          </span>
        </span>
      ),
    },
  ]
  const columns = all.filter((c) => !hidden.includes(c.key))

  const save = (patch: Partial<Pick<OrgAsset, 'department' | 'type' | 'tags'>>, done: () => void, fail: () => void) => {
    if (!edit) return
    const a = edit.asset
    api.orgTabs.updateAsset(orgId, a.id, patch).then(
      (next) => {
        setRows((rs) => rs?.map((x) => (x.id === next.id ? next : x)))
        setEdit(null)
        toast({ tone: 'success', title: edit.field === 'tags' ? 'Tag added' : 'Asset updated', body: a.hostName })
        done()
      },
      (e: Error) => {
        toast({ tone: 'error', title: 'Couldn’t update the asset', body: e.message })
        fail()
      },
    )
  }

  const toolbar = (
    <>
      <Switch checked={deletedOnly} onChange={(v) => (setDeletedOnly(v), setSelected(new Set()))} label="Show Deleted Only" disabled={status !== 'success'} />
      <Popover
        align="end"
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            aria-haspopup="menu"
            aria-expanded={open}
            disabled={status !== 'success' || !visibleRows?.length}
            className={cn('flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50', open && 'bg-control-hover')}
          >
            <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
          </button>
        )}
      >
        {({ close }) => (
          <div className="animate-pop origin-top-right">
            <DropListPanel width={220} label="Export">
              {['CSV', 'PDF'].map((f) => (
                <DropListItem
                  key={f}
                  label={`Export ${f}`}
                  description={selected.size ? `${selected.size} selected assets` : `All ${visibleRows?.length ?? 0} assets`}
                  onSelect={() => {
                    close()
                    toast({ tone: 'success', title: `${f} export ready`, body: 'The file is downloading.' })
                  }}
                />
              ))}
            </DropListPanel>
          </div>
        )}
      </Popover>
      <Popover
        align="end"
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Show or hide columns"
            className={cn('flex h-10 items-center gap-1 rounded-md px-2 hover:bg-control-hover', open && 'bg-control-hover')}
          >
            <Icon icon={LayoutTwoColumnIcon} size={20} /> <Icon icon={ArrowDown01Icon} size={16} />
          </button>
        )}
      >
        {() => (
          <div className="animate-pop origin-top-right">
            <DropListPanel width={220} label="Columns">
              {optionalCols.map((c) => (
                <DropListItem
                  key={c.value}
                  label={c.label}
                  selection="checkbox"
                  checked={!hidden.includes(c.value)}
                  onSelect={() => setHidden((h) => (h.includes(c.value) ? h.filter((x) => x !== c.value) : [...h, c.value]))}
                />
              ))}
            </DropListPanel>
          </div>
        )}
      </Popover>
    </>
  )

  return (
    <>
      <TableBlock
        key={String(deletedOnly)}
        title="Assets list"
        count={visibleRows?.length}
        columns={columns}
        rows={visibleRows}
        rowKey={(a) => a.id}
        status={status}
        onRetry={refetch}
        searchPlaceholder="Search by (Name, IP, MAC)"
        toolbar={toolbar}
        initialFilters={statusFilterFromUrl()}
        rowClassName={(a) => (selected.has(a.id) ? 'bg-selected-wash' : undefined)}
        empty={
          deletedOnly
            ? { title: 'No deleted assets', body: 'Assets removed from this organization will show here.', icon: ComputerIcon }
            : { title: 'No assets yet', body: 'Assets show here once a sensor on this organization reports them.', icon: ComputerIcon }
        }
        error={{ title: 'Couldn’t load assets', body: 'The service did not respond. Check your connection and try again.' }}
      />
      {edit && <EditAssetModal edit={edit} onClose={() => setEdit(null)} onSave={save} />}
    </>
  )
}

function EditAssetModal({
  edit,
  onClose,
  onSave,
}: {
  edit: Edit
  onClose: () => void
  onSave: (patch: Partial<Pick<OrgAsset, 'department' | 'type' | 'tags'>>, done: () => void, fail: () => void) => void
}) {
  const { asset, field } = edit
  const [value, setValue] = useState(field === 'tags' ? '' : asset[field])
  const { busy, run } = useAction()
  const meta = {
    department: { title: 'Edit department', label: 'Department', options: assetDepartments },
    type: { title: 'Edit type', label: 'Type', options: assetTypes },
    tags: { title: 'Add tag', label: 'Tag', options: assetTags.filter((t) => !asset.tags.includes(t)) },
  }[field]
  const unchanged = !value || (field !== 'tags' && value === asset[field])

  const submit = () =>
    !unchanged &&
    run(
      () => new Promise<void>((res, rej) => onSave(field === 'tags' ? { tags: [...asset.tags, value] } : { [field]: value }, res, rej)),
      () => {},
      () => {},
    )

  return (
    <Modal
      title={meta.title}
      description={
        <>
          Asset: <span className="font-medium text-fg">{asset.hostName}</span>
        </>
      }
      busy={busy}
      onClose={onClose}
      footer={
        <StackedFooter>
          <Button size="lg" loading={busy} disabled={unchanged} onClick={submit}>
            {field === 'tags' ? 'Add tag' : 'Save changes'}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            No, Cancel
          </Button>
        </StackedFooter>
      }
    >
      <SelectField
        label={meta.label}
        required
        placeholder={`Select ${meta.label.toLowerCase()}`}
        options={meta.options.map((o) => ({ value: o, label: o }))}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        help={field === 'tags' ? `Current: ${asset.tags.join(', ')}` : undefined}
      />
    </Modal>
  )
}
