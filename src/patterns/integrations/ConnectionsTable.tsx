import { Cancel01Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import type { Connection, ConnectionStatus } from '@/mocks/settings/integrations'

export const connectionTone: Record<ConnectionStatus, Tone> = {
  Connected: 'green',
  Initializing: 'yellow',
  Warning: 'orange',
  Disconnected: 'red',
}

/**
 * Figma: "Connections" (134:7008) — table under an expanded Connected app.
 * Columns filter by Owner / Source type / Status (Filtered 202:39745 · filter 202:40726).
 * Action: Edit (primary icon button) opens the Edit connection panel, ✕ opens Revoke.
 */
export function ConnectionsTable({
  rows,
  onEdit,
  onRevoke,
  highlight,
  initialFilters,
}: {
  rows: Connection[]
  onEdit: (c: Connection) => void
  onRevoke: (c: Connection) => void
  highlight?: string | null
  initialFilters?: Record<string, string[]>
}) {
  const columns: Column<Connection>[] = [
    {
      key: 'name',
      header: 'Connection name',
      cell: (c) => <span className="text-fg">{c.name}</span>,
      searchValue: (c) => c.name,
    },
    {
      key: 'owner',
      header: 'Owner',
      cell: (c) => (
        <span className="flex flex-col">
          <span className="text-fg">{c.owner.name}</span>
          <span className="text-xs text-fg-muted">{c.owner.email}</span>
        </span>
      ),
      filter: { value: (c) => c.owner.name },
    },
    {
      key: 'source',
      header: 'Source type',
      cell: (c) => c.sourceType,
      filter: { value: (c) => c.sourceType },
    },
    { key: 'connected', header: 'Connected on', cell: (c) => c.connectedOn },
    { key: 'updated', header: 'Last update', cell: (c) => c.lastUpdate },
    {
      key: 'status',
      header: 'Status',
      cell: (c) => (
        <Badge tone={connectionTone[c.status]} dot>
          {c.status}
        </Badge>
      ),
      filter: { value: (c) => c.status },
    },
    {
      key: 'action',
      header: 'Action',
      width: '120px',
      align: 'center',
      cell: (c) => (
        <span className="inline-flex gap-2">
          <button
            type="button"
            aria-label={`Edit ${c.name}`}
            onClick={() => onEdit(c)}
            className="grid size-10 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover"
          >
            <Icon icon={PencilEdit02Icon} size={18} />
          </button>
          <button
            type="button"
            aria-label={`Revoke ${c.name}`}
            onClick={() => onRevoke(c)}
            className="grid size-10 place-items-center rounded-md border border-line-overlay bg-control hover:bg-secondary-hover"
          >
            <Icon icon={Cancel01Icon} size={18} />
          </button>
        </span>
      ),
    },
  ]
  return (
    <TableBlock
      columns={columns}
      rows={rows}
      rowKey={(c) => c.id}
      status="success"
      noSearch
      initialFilters={initialFilters}
      rowClassName={(c) => (c.id === highlight ? 'bg-selected-wash' : undefined)}
      empty={{ title: 'No connections', body: 'Add a new connection to start receiving data.' }}
      className="!rounded-none !border-0 !bg-transparent"
    />
  )
}
