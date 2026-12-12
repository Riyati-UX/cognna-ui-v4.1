import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { AddCircleIcon, ComputerIcon, Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { HuntHost } from '@/mocks/investigate/huntingData'
import { HuntStatusBadge } from './meta'
import { IconAction } from '@/patterns/hunt-builder/RulesTable'

const baseColumns = (): Column<HuntHost>[] => [
  { key: 'id', header: 'ID', width: '80px', cell: (h) => h.id },
  {
    key: 'name',
    header: 'Device name',
    cell: (h) => (
      <Link to={withFlags(`/discover/assets/${h.assetId}`)} onClick={(e) => e.stopPropagation()} className="text-link hover:underline">
        {h.name}
      </Link>
    ),
    searchValue: (h) => h.name,
  },
  { key: 'os', header: 'OS', cell: (h) => h.os, filter: { value: (h) => h.os } },
  { key: 'ip', header: 'IP', cell: (h) => h.ip, searchValue: (h) => h.ip },
  { key: 'org', header: 'Organization', cell: (h) => h.org, filter: { value: (h) => h.org } },
  { key: 'status', header: 'Status', cell: (h) => <HuntStatusBadge status={h.status} />, filter: { value: (h) => h.status } },
]

/**
 * Figma: "Pattern / Investigate / Hosts table" — "Selected Hosts ( n )" with Add New Host, ID · Device name
 * (links to the asset) · OS · IP · Organization · Status · Action (Remove). `readOnly` drops add / remove.
 */
export function HostsTable({ hosts, onAdd, onRemove, readOnly }: { hosts: HuntHost[]; onAdd: () => void; onRemove: (h: HuntHost) => void; readOnly?: boolean }) {
  const columns = baseColumns()
  if (!readOnly)
    columns.push({
      key: 'action',
      header: 'Action',
      width: '96px',
      cell: (h) => <IconAction icon={Delete02Icon} tone="outline" label={`Remove ${h.name}`} onClick={() => onRemove(h)} />,
    })
  return (
    <TableBlock
      title="Selected Hosts"
      count={hosts.length}
      columns={columns}
      rows={hosts}
      rowKey={(h) => h.id}
      status="success"
      noSearch
      toolbar={
        readOnly ? undefined : (
          <Button variant="secondary" size="lg" onClick={onAdd} leftIcon={<Icon icon={AddCircleIcon} size={24} />}>
            Add New Host
          </Button>
        )
      }
      empty={{
        title: 'No hosts selected',
        body: readOnly ? 'This hunt doesn’t run on any host yet.' : 'Add the hosts this hunt should run on.',
        icon: ComputerIcon,
        action: readOnly ? undefined : (
          <Button size="sm" onClick={onAdd} leftIcon={<Icon icon={PlusSignIcon} size={16} />}>
            Add New Host
          </Button>
        ),
      }}
    />
  )
}

/**
 * Figma: "Modal · Add host" (356:22302 Active hosts · 356:22898 Inactive hosts) — 800 wide, tabs,
 * selectable hosts table, No, Keep it / Yes, Confirm. Hosts already on the hunt aren't listed.
 */
export function AddHostModal({ exclude, onClose, onConfirm }: { exclude: string[]; onClose: () => void; onConfirm: (hosts: HuntHost[]) => void }) {
  const [tab, setTab] = useState<'Active' | 'Inactive'>('Active')
  const [sel, setSel] = useState<string[]>([])
  const q = useMockQuery(useCallback(() => api.hunting.listHosts(), []))
  const rows = q.data?.filter((h) => h.status === tab && !exclude.includes(h.id))
  const allOn = !!rows?.length && rows.every((r) => sel.includes(r.id))
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const columns: Column<HuntHost>[] = [
    {
      key: 'sel',
      label: 'Select',
      width: '48px',
      header: (
        <button type="button" aria-label="Select all" onClick={() => setSel((s) => (allOn ? s.filter((x) => !rows!.some((r) => r.id === x)) : [...new Set([...s, ...(rows ?? []).map((r) => r.id)])]))}>
          <Checkbox checked={allOn} />
        </button>
      ),
      cell: (h) => (
        <button type="button" role="checkbox" aria-checked={sel.includes(h.id)} aria-label={`Select ${h.name}`} onClick={(e) => (e.stopPropagation(), toggle(h.id))}>
          <Checkbox checked={sel.includes(h.id)} />
        </button>
      ),
    },
    ...baseColumns().map((c) => ({ ...c, filter: undefined })),
  ]
  return (
    <Modal
      title="Add host"
      width={800}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            No, Keep it
          </Button>
          <Button size="lg" disabled={!sel.length} onClick={() => onConfirm((q.data ?? []).filter((h) => sel.includes(h.id)))}>
            Yes, Confirm{sel.length ? ` (${sel.length})` : ''}
          </Button>
        </>
      }
    >
      <div className="-mx-6 -mt-6 mb-6 bg-alpha-50 px-6">
        <Tabs
          variant="line"
          label="Hosts"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'Active', label: 'Active hosts' },
            { id: 'Inactive', label: 'Inactive hosts' },
          ]}
          className="border-b-0"
        />
      </div>
      <TableBlock
        title={tab === 'Active' ? 'Active Hosts' : 'In-active Hosts'}
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(h) => h.id}
        status={q.status}
        onRetry={q.refetch}
        noSearch
        onRowClick={(h) => toggle(h.id)}
        empty={{ title: `No ${tab.toLowerCase()} hosts left`, body: 'Every host of this type is already on the hunt.', icon: ComputerIcon }}
      />
    </Modal>
  )
}
