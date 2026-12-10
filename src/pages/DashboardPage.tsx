import { Download04Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import {
  KpiCard,
  KpiCardSkeleton,
  TableBlock,
  TableEmptyState,
  type Column,
} from '@/components/blocks'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, SeverityBadge, StatusBadge } from '@/components/ui'
import { useMockQuery } from '@/hooks/useMockQuery'
import { formatDateTime } from '@/lib/format'
import { api } from '@/mocks/api'
import type { Case } from '@/mocks/types'

const caseColumns: Column<Case>[] = [
  {
    key: 'id',
    header: 'ID',
    width: '120px',
    cell: (r) => <span className="text-fg">{r.id}</span>,
    searchValue: (r) => r.id,
  },
  { key: 'title', header: 'Case', cell: (r) => r.title, searchValue: (r) => r.title },
  {
    key: 'severity',
    header: 'Severity',
    width: '140px',
    cell: (r) => <SeverityBadge level={r.severity} />,
  },
  {
    key: 'status',
    header: 'Status',
    width: '140px',
    cell: (r) => <StatusBadge status={r.status} />,
  },
  { key: 'alerts', header: 'Alerts', width: '90px', cell: (r) => r.alerts },
  {
    key: 'owner',
    header: 'Owner',
    width: '180px',
    cell: (r) => r.owner,
    searchValue: (r) => r.owner,
  },
  { key: 'updated', header: 'Updated', width: '150px', cell: (r) => formatDateTime(r.updatedAt) },
]

export function DashboardPage() {
  const kpis = useMockQuery(api.getKpis)
  const cases = useMockQuery(api.getCases)

  return (
    <>
      <PageHeader
        title="Security overview"
        description="Today’s posture across alerts and cases."
        actions={
          <Button variant="secondary" leftIcon={<Icon icon={Download04Icon} size={16} />}>
            Export
          </Button>
        }
      />

      <section aria-label="Key figures" className="grid grid-cols-4 gap-6">
        {kpis.status === 'loading' &&
          Array.from({ length: 4 }, (_, i) => <KpiCardSkeleton key={i} />)}
        {kpis.status === 'success' &&
          kpis.data.map((k) => <KpiCard key={k.id} kpi={k} goodWhenDown={k.id !== 'cases'} />)}
        {kpis.status === 'error' && (
          <div className="col-span-4">
            <TableEmptyState type="error" onAction={kpis.refetch} />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Recent cases</h2>
        <TableBlock
          columns={caseColumns}
          rows={cases.data}
          rowKey={(r) => r.id}
          status={cases.status}
          onRetry={cases.refetch}
        />
      </section>
    </>
  )
}
