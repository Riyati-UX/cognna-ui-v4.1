import { useState } from 'react'
import { ChartCard } from '@/components/charts/ChartCard'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { DonutChart } from '@/components/charts/DonutChart'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { formatNumber } from '@/lib/format'
import type { Sev, VaFinding, VaReport as VaReportData } from '@/mocks/settings/marketplace'
import { ReportKpi, ReportKpiSkeleton } from './ReportKpi'
import { SeverityCounts } from './SeverityCounts'

const sevLabel: Record<Sev, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }
const sevOptions = (['critical', 'high', 'medium', 'low'] as Sev[]).map((s) => ({ value: s, label: sevLabel[s] }))

const findingColumns: Column<VaFinding>[] = [
  { key: 'id', header: 'ID', width: '110px', cell: (r) => r.id, searchValue: (r) => r.id },
  {
    key: 'name',
    header: 'Vulnerability Name',
    width: '26%',
    cell: (r) => (
      <span className="block max-w-[400px] truncate" title={r.name}>
        {r.name}
      </span>
    ),
    searchValue: (r) => r.name,
  },
  {
    key: 'severity',
    header: 'Severity',
    width: '240px',
    cell: (r) => <SeverityBadge level={r.severity} />,
    filter: { value: (r) => r.severity, options: sevOptions },
  },
  {
    key: 'affected',
    header: 'Affected Items',
    width: '440px',
    cell: (r) => r.affected,
    searchValue: (r) => r.affected,
    filter: { value: (r) => r.affected, search: true },
  },
  {
    key: 'recommendation',
    header: 'Recommendation',
    cell: (r) => (
      <span className="block max-w-[420px] truncate" title={r.recommendation}>
        {r.recommendation}
      </span>
    ),
  },
]

const scopeColumns: Column<{ n: number; asset: string }>[] = [
  { key: 'n', header: 'S.No', width: '50%', cell: (r) => r.n },
  { key: 'asset', header: 'Asset', cell: (r) => r.asset, filter: { value: (r) => r.asset } },
]

/**
 * Figma: "Pattern / Marketplace / Offer report" — VAPT variant (246:11512 in frame 246:11242).
 * KPI row (Assessed Assets · Vulnerabilities · Affected Items) · Top 5 affected assets (Chart / Donut)
 * · Vulnerabilities by severity (Severity counts, click filters the table) · Scope of Work (table)
 * · Vulnerability Summary & Brief (Table Block, search by affected item, column filters).
 */
export function VaReport({ report }: { report: VaReportData }) {
  const [active, setActive] = useState<string | null>(null)
  const [sev, setSev] = useState<Sev | null>(null)
  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-6)']
  const donut = report.topAssets.map((a, i) => ({ key: a.asset, label: a.asset, value: a.count, color: colors[i] }))
  const total = donut.reduce((s, d) => s + d.value, 0)

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="grid grid-cols-3 gap-[30px]">
        <ReportKpi index={0} title="Assessed Assets" value={report.assessedAssets} unit="In-Scope Assets" />
        <ReportKpi index={1} title="Vulnerabilities" value={report.findings} unit="Total Findings Count" />
        <ReportKpi index={2} title="Number of Affected Items" value={report.affectedItems} unit="Total affected items" />
      </div>

      <div className="grid grid-cols-3 gap-[30px]">
        <ChartCard
          index={3}
          title="Top 5 affected assets"
          status={donut.length ? 'success' : 'empty'}
          empty={{ title: 'No affected assets', body: 'This version of the report has no findings.' }}
          bodyClassName="items-center justify-center gap-8"
        >
          <DonutChart
            data={donut}
            label="Top 5 affected assets"
            active={active}
            onActiveChange={setActive}
            animateKey={report.version}
            center={
              <>
                <span className="text-2xl font-bold">{formatNumber(active ? (donut.find((d) => d.key === active)?.value ?? total) : total)}</span>
                <span className="text-xs text-fg-muted">{active ? 'Findings' : 'Total'}</span>
              </>
            }
          />
          <ChartLegend items={donut} active={active} onActiveChange={setActive} className="justify-center" />
        </ChartCard>

        <ChartCard index={4} title="Vulnerabilities breaking by Severity" bodyClassName="py-4">
          <SeverityCounts counts={report.severity} onSelect={setSev} />
        </ChartCard>

        <TableBlock
          title="Scope of Work"
          noSearch
          columns={scopeColumns}
          rows={report.scope.map((asset, i) => ({ n: i + 1, asset }))}
          rowKey={(r) => String(r.n)}
          status="success"
          pageSize={5}
          pageSizes={[5, 10]}
          className="animate-enter stagger [--i:5]"
        />
      </div>

      <TableBlock
        key={sev ?? 'all'}
        title="Vulnerability Summary & Brief"
        searchPlaceholder="Search by Affected Items"
        columns={findingColumns}
        rows={report.rows}
        rowKey={(r) => r.id}
        status="success"
        initialFilters={sev ? { severity: [sev] } : {}}
        empty={{ title: 'No vulnerabilities found', body: 'This assessment didn’t find any vulnerabilities on the in-scope assets.' }}
      />
    </div>
  )
}

/** Loading layout of the VA report (same grid, skeleton cards + table). */
export function VaReportSkeleton() {
  return (
    <div className="flex flex-col gap-[30px]" role="status" aria-label="Loading report">
      <div className="grid grid-cols-3 gap-[30px]">
        <ReportKpiSkeleton title="Assessed Assets" />
        <ReportKpiSkeleton title="Vulnerabilities" />
        <ReportKpiSkeleton title="Number of Affected Items" />
      </div>
      <div className="grid grid-cols-3 gap-[30px]">
        <ChartCard title="Top 5 affected assets" status="loading" />
        <ChartCard title="Vulnerabilities breaking by Severity" status="loading" />
        <ChartCard title="Scope of Work" status="loading" />
      </div>
      <TableBlock title="Vulnerability Summary & Brief" columns={findingColumns} rows={undefined} rowKey={(r) => r.id} status="loading" searchPlaceholder="Search by Affected Items" />
    </div>
  )
}
