import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Add01Icon, FileSyncIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Switch } from '@/components/forms/Fields'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import type { HuntHost } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { TableAddButton } from './RulesTable'

function Box({ checked, mixed, label, onChange, disabled }: { checked: boolean; mixed?: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="inline-flex cursor-pointer items-center" onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        className="peer sr-only"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        ref={(el) => {
          if (el) el.indeterminate = !!mixed
        }}
        onChange={(e) => onChange(e.target.checked)}
      />
      <Checkbox checked={checked || !!mixed} className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus" />
    </label>
  )
}

/**
 * Figma: "Pattern / Investigate / Hosts table" (349:109857) — Active / In-active hosts of the Start hunt
 * Hosts step: select-all + row checkboxes, ID, Device name (links to the asset), OS, IP, Organization, Status.
 * With "Include all ( n )" switch above it. Empty: "No Host Added" with Add New Host.
 */
export function HostsTable({
  title,
  hosts,
  selected,
  onChange,
  status = 'success',
  onRetry,
  onAddHost,
  readOnly,
}: {
  title: string
  hosts: HuntHost[] | undefined
  selected: string[]
  onChange: (ids: string[]) => void
  status?: 'loading' | 'error' | 'success'
  onRetry?: () => void
  onAddHost?: () => void
  readOnly?: boolean
}) {
  const ids = (hosts ?? []).map((h) => h.id)
  const picked = ids.filter((id) => selected.includes(id))
  const all = ids.length > 0 && picked.length === ids.length
  const toggle = (id: string, on: boolean) => onChange(on ? [...selected, id] : selected.filter((x) => x !== id))
  const setAll = (on: boolean) => onChange(on ? [...new Set([...selected, ...ids])] : selected.filter((x) => !ids.includes(x)))

  const columns = useMemo<Column<HuntHost>[]>(
    () => [
      {
        key: 'pick',
        header: <Box checked={all} mixed={!all && picked.length > 0} label={`Select all ${title}`} onChange={setAll} disabled={readOnly || !ids.length} />,
        label: 'Select',
        width: '48px',
        cell: (h) => <Box checked={selected.includes(h.id)} label={`Select ${h.name}`} onChange={(v) => toggle(h.id, v)} disabled={readOnly} />,
      },
      { key: 'no', header: 'ID', width: '90px', cell: (h) => h.no, searchValue: (h) => h.no },
      {
        key: 'name',
        header: 'Device name',
        cell: (h) => (
          <Link to={withFlags(`/discover/assets/${h.id}`)} className="text-link hover:underline" onClick={(e) => e.stopPropagation()}>
            {h.name}
          </Link>
        ),
        searchValue: (h) => h.name,
      },
      { key: 'os', header: 'OS', cell: (h) => h.os, filter: { value: (h) => h.os } },
      { key: 'ip', header: 'IP', cell: (h) => h.ip, searchValue: (h) => h.ip },
      { key: 'org', header: 'Organization', cell: (h) => h.org, filter: { value: (h) => h.org, search: true } },
      {
        key: 'status',
        header: 'Status',
        width: '120px',
        cell: (h) => (
          <Badge tone={h.status === 'Active' ? 'green' : 'gray'} size={28} dot>
            {h.status}
          </Badge>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, hosts, readOnly, title],
  )

  return (
    <TableBlock
      title={title}
      count={hosts?.length}
      columns={columns}
      rows={hosts}
      rowKey={(h) => h.id}
      status={status}
      onRetry={onRetry}
      noSearch
      onRowClick={readOnly ? undefined : (h) => toggle(h.id, !selected.includes(h.id))}
      rowClassName={(h) => (selected.includes(h.id) ? 'bg-selected-wash' : undefined)}
      toolbar={onAddHost ? <TableAddButton label="Add New Host" onClick={onAddHost} /> : undefined}
      empty={{
        title: 'No Host Added',
        body: 'No Data Added Yet',
        icon: FileSyncIcon,
        action: onAddHost ? (
          <Button leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={onAddHost}>
            Add New Host
          </Button>
        ) : undefined,
      }}
      error={{ title: 'Couldn’t load the hosts', body: 'Something went wrong. Try again.' }}
    />
  )
}

/** "Include all ( n )" switch above a hosts table. */
export function IncludeAll({ count, checked, onChange, disabled }: { count: number; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex justify-end">
      <Switch checked={checked} onChange={onChange} disabled={disabled || !count} label={`Include all ( ${count} )`} />
    </div>
  )
}
