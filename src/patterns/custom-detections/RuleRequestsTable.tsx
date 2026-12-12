import { useCallback, useEffect, useState } from 'react'
import { PlusSignIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { ruleRequestStatuses, type RuleRequest, type RuleRequestStatus } from '@/mocks/detect/customDetections'
import { fmtDay, fmtTime } from './format'
import { RuleStatusMenu } from './RuleStatusMenu'

const sevOrder = ['critical', 'high', 'medium', 'low']
const sevLabel = (s: string) => s[0].toUpperCase() + s.slice(1)

const Truncate = ({ text, width }: { text?: string; width: number }) =>
  text ? (
    <span title={text} className="block truncate" style={{ maxWidth: width }}>
      {text}
    </span>
  ) : (
    <span className="text-fg-muted">—</span>
  )

/**
 * Figma: "Pattern / Detect / Rule requests table" (333:2241) — "MITRE Request & Tracking ( n )",
 * search by rule title, Custom Requests (primary), every column filters; status opens the status
 * menu and saves immediately (optimistic, reverts on failure). States [1.1]–[1.5] via TableBlock.
 */
export function RuleRequestsTable({
  onRequest,
  added,
  initialFilters,
}: {
  onRequest: () => void
  /** Row just added by the request modal (prepended + highlighted). */
  added?: RuleRequest
  initialFilters?: Record<string, string[]>
}) {
  const fetchList = useCallback(() => api.customDetections.list(), [])
  const q = useMockQuery(fetchList)
  const toast = useToast()
  const [rows, setRows] = useState<RuleRequest[] | undefined>()
  useEffect(() => setRows(q.data), [q.data])
  useEffect(() => {
    if (added) setRows((rs) => (rs && !rs.some((r) => r.id === added.id) ? [added, ...rs] : rs))
  }, [added])

  const changeStatus = async (row: RuleRequest, status: RuleRequestStatus) => {
    const prev = row.status
    setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, status } : r)))
    try {
      await api.customDetections.setStatus(row.id, status)
      toast({ tone: 'success', title: 'Status updated', body: `${row.name} is now ${status}.` })
    } catch {
      setRows((rs) => rs?.map((r) => (r.id === row.id ? { ...r, status: prev } : r)))
      toast({ tone: 'error', title: 'Couldn’t update the status', body: `${row.name} is still ${prev}. Try again.` })
    }
  }

  const columns: Column<RuleRequest>[] = [
    { key: 'id', header: 'ID', width: '160px', cell: (r) => r.id, searchValue: (r) => r.id, filter: { value: (r) => r.id, search: true } },
    { key: 'name', header: 'Name', width: '160px', cell: (r) => <span className="block truncate text-fg" style={{ maxWidth: 140 }} title={r.name}>{r.name}</span>, searchValue: (r) => r.name, filter: { value: (r) => r.name, search: true } },
    { key: 'description', header: 'Description', cell: (r) => <Truncate text={r.description} width={210} />, filter: { value: (r) => r.description, search: true } },
    {
      key: 'severity',
      header: 'Severity',
      width: '160px',
      cell: (r) => <SeverityBadge level={r.severity} />,
      filter: { value: (r) => r.severity, options: sevOrder.map((s) => ({ value: s, label: sevLabel(s) })) },
    },
    {
      key: 'created',
      header: 'Created on',
      width: '160px',
      cell: (r) => (
        <span className="whitespace-nowrap">
          {fmtDay(r.createdOn)}&nbsp;&nbsp;{fmtTime(r.createdOn)}
        </span>
      ),
      filter: { value: (r) => fmtDay(r.createdOn) },
    },
    { key: 'requestedBy', header: 'Requested by', width: '160px', cell: (r) => r.requestedBy, filter: { value: (r) => r.requestedBy, search: true } },
    { key: 'organization', header: 'Organization', width: '160px', cell: (r) => <Truncate text={r.organization} width={150} />, filter: { value: (r) => r.organization, search: true } },
    {
      key: 'status',
      header: 'Status',
      width: '160px',
      cell: (r) => <RuleStatusMenu value={r.status} name={r.name} onChange={(s) => changeStatus(r, s)} />,
      filter: { value: (r) => r.status, options: ruleRequestStatuses.map((s) => ({ value: s, label: s })) },
    },
    { key: 'context', header: 'Additional Context', cell: (r) => <Truncate text={r.context} width={150} /> },
  ]

  const action = (
    <Button size="lg" leftIcon={<Icon icon={PlusSignIcon} size={20} />} onClick={onRequest}>
      Custom Requests
    </Button>
  )

  return (
    <TableBlock
      title="MITRE Request & Tracking"
      count={rows?.length}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={q.status === 'success' && !rows ? 'loading' : q.status}
      onRetry={q.refetch}
      searchPlaceholder="Search by rule title"
      toolbar={action}
      initialFilters={initialFilters}
      rowClassName={(r) => (r.id === added?.id ? 'bg-selected' : undefined)}
      empty={{
        title: 'No rule requests yet',
        body: 'Request a custom detection rule and track it here until it is active.',
        action: (
          <Button leftIcon={<Icon icon={PlusSignIcon} size={16} />} onClick={onRequest}>
            Custom Requests
          </Button>
        ),
      }}
      error={{ title: 'We couldn’t load rule requests', body: 'Something went wrong on our side. Try again.' }}
    />
  )
}
