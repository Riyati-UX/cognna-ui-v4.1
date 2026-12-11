import type { ReactNode } from 'react'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Badge, type Tone } from '@/components/ui/Badge'
import type { ApiActivity } from '@/mocks/settings/apiAccessData'

const actionTone: Record<ApiActivity['action'], Tone> = {
  Created: 'green',
  Rotated: 'blue',
  Edited: 'gray',
  Revoked: 'red',
  Expired: 'gray',
  Deleted: 'red',
}

const fmt = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
}

/** Figma: "API Access · Activity" (140:20963), filtered by Action (202:26668). Column filters on User + Action. */
export function ActivityTable({
  rows,
  status,
  onRetry,
  initialFilters,
}: {
  rows: ApiActivity[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  initialFilters?: Record<string, string[]>
}) {
  const columns: Column<ApiActivity>[] = [
    { key: 'at', header: 'Time (AST)', width: '20%', cell: (r) => <span className="text-fg">{fmt(r.at)}</span> },
    { key: 'user', header: 'User', width: '20%', searchValue: (r) => r.user, filter: { value: (r) => r.user, search: true }, cell: (r) => r.user },
    {
      key: 'action',
      header: 'Action',
      width: '20%',
      filter: { value: (r) => r.action, options: Object.keys(actionTone).map((v) => ({ value: v, label: v })) },
      cell: (r) => <Badge tone={actionTone[r.action]}>{r.action}</Badge>,
    },
    { key: 'key', header: 'Key', width: '20%', searchValue: (r) => r.key, cell: (r) => r.key },
    {
      key: 'details',
      header: 'Details',
      width: '20%',
      searchValue: (r) => r.details,
      cell: (r) => (
        <span className="block max-w-[240px] truncate" title={r.details}>
          {r.details}
        </span>
      ),
    },
  ]
  const title: ReactNode = (
    <span className="flex items-baseline gap-2">
      Recent API key events <span className="text-xs font-normal text-fg-secondary">Kept for at least 1 year in the organization audit log.</span>
    </span>
  )
  return (
    <TableBlock
      title={title}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by user, key or details"
      initialFilters={initialFilters}
      empty={{ title: 'No key events yet', body: 'Creating, editing, rotating, revoking and deleting keys shows up here.' }}
      error={{ title: 'We couldn’t load key events', body: 'The audit service didn’t respond. Try again in a moment.' }}
    />
  )
}
