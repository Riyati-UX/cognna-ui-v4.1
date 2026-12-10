import { UserAdd01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { TableBlock, type Column } from '@/components/blocks'
import { Badge, Button } from '@/components/ui'
import { useMockQuery } from '@/hooks/useMockQuery'
import { formatDateTime } from '@/lib/format'
import { api } from '@/mocks/api'
import type { User } from '@/mocks/types'

const columns: Column<User>[] = [
  {
    key: 'name',
    header: 'Name',
    cell: (r) => <span className="text-fg">{r.name}</span>,
    searchValue: (r) => r.name,
  },
  { key: 'email', header: 'Email', cell: (r) => r.email, searchValue: (r) => r.email },
  {
    key: 'role',
    header: 'Role',
    width: '140px',
    cell: (r) => <Badge tone="violet">{r.role}</Badge>,
  },
  {
    key: 'status',
    header: 'Status',
    width: '140px',
    cell: (r) => (
      <Badge tone={r.active ? 'green' : 'gray'} dot>
        {r.active ? 'Active' : 'Inactive'}
      </Badge>
    ),
  },
  { key: 'seen', header: 'Last seen', width: '160px', cell: (r) => formatDateTime(r.lastSeen) },
]

export function UsersPage() {
  const q = useMockQuery(api.getUsers)
  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Users & roles</h2>
        <Button leftIcon={<Icon icon={UserAdd01Icon} size={16} />}>Invite user</Button>
      </div>
      <TableBlock
        columns={columns}
        rows={q.data}
        rowKey={(r) => r.id}
        status={q.status}
        onRetry={q.refetch}
      />
    </>
  )
}
