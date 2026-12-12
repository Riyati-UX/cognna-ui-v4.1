import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Badge } from '@/components/ui/Badge'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tooltip } from '@/components/ui/Tooltip'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { dateRanges, type DateRange } from '@/mocks/data/home'
import type { CveDetection } from '@/mocks/detect/vulnDetections'
import { DateRangeFilter } from '@/patterns/home/DateRangeFilter'
import { fmtDay, fmtTime } from '@/patterns/custom-detections/format'
import { ExportMenu, type ExportFormat } from './ExportMenu'

const days: Record<DateRange, number> = { '7d': 7, '30d': 30, '60d': 60, '90d': 90 }
const sevOrder = ['critical', 'high', 'medium', 'low'] as const
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

const Clip = ({ text, width }: { text: string; width: number }) => (
  <span title={text} className="block truncate" style={{ maxWidth: width }}>
    {text}
  </span>
)

/** Figma: "[3.3]. Severity tooltip (CVSS)" (335:19263) — Tooltip / Label on the severity badge. */
export function CvssSeverity({ cve }: { cve: Pick<CveDetection, 'severity' | 'cvss'> }) {
  return (
    <Tooltip content={`Based on NVD Common Vulnerability Scoring System (CVSS) V3.0 ratings · score ${cve.cvss.toFixed(1)}`}>
      {(p) => (
        <span tabIndex={0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-line-focus" {...p}>
          <SeverityBadge level={cve.severity} />
        </span>
      )}
    </Tooltip>
  )
}

export function PatchBadge({ status }: { status: CveDetection['status'] }) {
  return (
    <Badge tone={status === 'Patched' ? 'green' : 'red'} size={28} dot>
      <span className="text-sm">{status}</span>
    </Badge>
  )
}

/**
 * Figma: "Pattern / Detect / CVE list" (335:2341) — title "CVE list", search by CVE ID or description,
 * Export ▾ (PDF / CSV), Date: Last 7 days; Severity + Software column filters ([3] 335:9976, [3.1] 335:10829).
 * CVE ID opens the details page, Asset Name opens the asset. States [1.1]–[1.6] via TableBlock.
 */
export function CveList({ initialFilters, initialRange = '7d' }: { initialFilters?: Record<string, string[]>; initialRange?: DateRange }) {
  const fetchList = useCallback(() => api.vulnDetections.list(), [])
  const q = useMockQuery(fetchList)
  const toast = useToast()
  const [range, setRange] = useState<DateRange>(initialRange)
  const [exporting, setExporting] = useState(false)

  const rows = useMemo(
    () => q.data?.filter((c) => Date.now() - new Date(c.timestamp).getTime() <= days[range] * 86_400_000),
    [q.data, range],
  )

  const onExport = async (f: ExportFormat) => {
    setExporting(true)
    try {
      await api.vulnDetections.exportAs(f, rows?.length ?? 0)
      toast({ tone: 'success', title: 'Export started', body: `We’ll download the CVE list as ${f} when it’s ready.` })
    } catch {
      toast({ tone: 'error', title: 'Couldn’t export the CVE list', body: 'Something went wrong. Try again in a moment.' })
    } finally {
      setExporting(false)
    }
  }

  const columns: Column<CveDetection>[] = [
    {
      key: 'cve',
      header: 'CVE ID',
      width: '150px',
      cell: (c) => (
        <Link to={withFlags(`/detect/vulnerability-detections/${c.id}`)} className="whitespace-nowrap text-link hover:underline">
          {c.cve}
        </Link>
      ),
      searchValue: (c) => c.cve,
      filter: { value: (c) => c.cve, search: true },
    },
    { key: 'summary', header: 'CVE Summary', width: '150px', cell: (c) => <Clip text={c.summary} width={130} />, searchValue: (c) => c.summary, filter: { value: (c) => c.summary, search: true } },
    {
      key: 'timestamp',
      header: 'Timestamp',
      width: '230px',
      cell: (c) => (
        <span className="whitespace-nowrap">
          {fmtDay(c.timestamp)}&nbsp;&nbsp;{fmtTime(c.timestamp)}
        </span>
      ),
      filter: { value: (c) => fmtDay(c.timestamp) },
    },
    { key: 'description', header: 'Description', width: '150px', cell: (c) => <Clip text={c.description} width={130} />, searchValue: (c) => c.description },
    {
      key: 'severity',
      header: 'Severity',
      width: '150px',
      cell: (c) => <CvssSeverity cve={c} />,
      filter: { value: (c) => c.severity, options: sevOrder.map((s) => ({ value: s, label: cap(s) })) },
    },
    { key: 'software', header: 'Software', width: '150px', cell: (c) => c.software, filter: { value: (c) => c.software, search: true } },
    {
      key: 'asset',
      header: 'Asset Name',
      width: '150px',
      cell: (c) => (
        <Link to={withFlags(`/discover/assets/${c.assetId}`)} className="whitespace-nowrap text-link hover:underline">
          {c.assetName}
        </Link>
      ),
      searchValue: (c) => c.assetName,
      filter: { value: (c) => c.assetName, search: true },
    },
    { key: 'status', header: 'Status', width: '150px', cell: (c) => <PatchBadge status={c.status} />, filter: { value: (c) => c.status, options: [{ value: 'Unpatched', label: 'Unpatched' }, { value: 'Patched', label: 'Patched' }] } },
    { key: 'lastSeen', header: 'Last seen', width: '150px', cell: (c) => <span className="whitespace-nowrap">{fmtDay(c.lastSeen)}</span>, filter: { value: (c) => fmtDay(c.lastSeen) } },
    {
      key: 'patchDate',
      header: 'Patch date',
      width: '140px',
      cell: (c) => (c.patchDate ? <span className="whitespace-nowrap">{fmtDay(c.patchDate)}</span> : <span className="text-fg-muted">—</span>),
      filter: { value: (c) => (c.patchDate ? fmtDay(c.patchDate) : 'Not patched') },
    },
  ]

  return (
    <TableBlock
      title="CVE list"
      columns={columns}
      rows={rows}
      rowKey={(c) => c.id}
      status={q.status}
      onRetry={q.refetch}
      searchPlaceholder="Search by CVE ID or description"
      initialFilters={initialFilters}
      toolbar={
        <>
          <ExportMenu onExport={onExport} busy={exporting} disabled={q.status !== 'success' || !rows?.length} />
          <span className="h-6 w-px bg-line" aria-hidden />
          <DateRangeFilter value={range} onChange={setRange} />
        </>
      }
      empty={{
        title: 'No vulnerabilities detected',
        body: `No CVEs were found on your assets in the ${dateRanges.find((r) => r.id === range)!.period}.`,
      }}
      error={{ title: 'We couldn’t load the CVE list', body: 'Something went wrong on our side. Try again.' }}
    />
  )
}
