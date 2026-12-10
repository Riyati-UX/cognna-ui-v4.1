import { Plus } from 'lucide-react'
import { TableBlock, type Column } from '@/components/blocks'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, SeverityBadge, StatusBadge } from '@/components/ui'
import { useMockQuery } from '@/hooks/useMockQuery'
import { formatDateTime } from '@/lib/format'
import { api } from '@/mocks/api'
import type { Alert } from '@/mocks/types'

const columns: Column<Alert>[] = [
  { key: 'id', header: 'ID', width: '120px', cell: (r) => <span className="text-fg">{r.id}</span>, searchValue: (r) => r.id },
  { key: 'title', header: 'Alert', cell: (r) => r.title, searchValue: (r) => r.title },
  { key: 'severity', header: 'Severity', width: '140px', cell: (r) => <SeverityBadge level={r.severity} /> },
  { key: 'status', header: 'Status', width: '140px', cell: (r) => <StatusBadge status={r.status} /> },
  { key: 'source', header: 'Source', width: '140px', cell: (r) => r.source, searchValue: (r) => r.source },
  { key: 'asset', header: 'Asset', width: '140px', cell: (r) => r.asset, searchValue: (r) => r.asset },
  { key: 'assignee', header: 'Assignee', width: '180px', cell: (r) => r.assignee ?? <span className="text-fg-muted">Unassigned</span> },
  { key: 'created', header: 'Created', width: '150px', cell: (r) => formatDateTime(r.createdAt) },
]

export function AlertsPage() {
  const q = useMockQuery(api.getAlerts)
  return (
    <>
      <PageHeader
        title="Alerts"
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Alerts' }]}
        actions={<Button leftIcon={<Plus className="size-4" />}>New alert rule</Button>}
      />
      <TableBlock columns={columns} rows={q.data} rowKey={(r) => r.id} status={q.status} onRetry={q.refetch} />
    </>
  )
}
