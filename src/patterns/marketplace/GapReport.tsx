import { useState } from 'react'
import { Download04Icon, FilterHorizontalIcon, MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { ChartCard } from '@/components/charts/ChartCard'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { DonutChart } from '@/components/charts/DonutChart'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { complianceLabel, type Compliance, type Framework, type GapControl, type GapReport } from '@/mocks/settings/marketplace'
import { ComplianceBadge } from './ComplianceBadge'
import { complianceTone } from './offerMeta'
import { ReportKpi, ReportKpiSkeleton } from './ReportKpi'

const statuses: Compliance[] = ['compliant', 'partial', 'non', 'na', 'not-assessed']
/** Donut series follow the chart palette (Figma 246:13522), not the status tones. */
const seriesColor: Record<Compliance, string> = {
  compliant: 'var(--chart-1)',
  partial: 'var(--chart-2)',
  non: 'var(--chart-3)',
  na: 'var(--chart-4)',
  'not-assessed': 'var(--chart-8)',
}
const total = (fw: Framework) => statuses.reduce((s, k) => s + fw.counts[k], 0)

/** Card ⋯ menu: jump to the framework's controls in the Gap Assessment tab. */
function CardMenu({ label, onViewControls }: { label: string; onViewControls: () => void }) {
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-label={`${label} options`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
          className={cn('grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg', open && 'bg-control-hover')}
        >
          <Icon icon={MoreHorizontalIcon} size={20} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={200} label={label} className="animate-pop origin-top-right">
          <DropListItem
            label="View controls"
            icon={FilterHorizontalIcon}
            onSelect={() => {
              close()
              onViewControls()
            }}
          />
        </DropListPanel>
      )}
    </Popover>
  )
}

/**
 * Figma: "Pattern / Marketplace / Offer report" — GRC Dashboard tab (246:13792 in 246:13522).
 * KPI row (Total controls + one per framework) · Overall compliance band (5 status totals)
 * · one Chart / Donut card per framework with a vertical legend.
 * `onViewControls(framework?, status?)` opens the Gap Assessment tab pre-filtered.
 */
export function GapDashboard({
  report,
  onViewControls,
}: {
  report: GapReport
  onViewControls: (f?: { framework?: string; status?: Compliance }) => void
}) {
  const sum = (k: Compliance) => report.frameworks.reduce((s, fw) => s + fw.counts[k], 0)
  const all = report.frameworks.reduce((s, fw) => s + total(fw), 0)
  const applicable = all - sum('na') - sum('not-assessed')
  const score = applicable ? Math.round(((sum('compliant') + sum('partial') / 2) / applicable) * 100) : 0

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="grid grid-cols-4 gap-[30px]">
        <ReportKpi
          index={0}
          title="Total controls"
          info="Controls assessed across all frameworks in this report."
          value={all}
          unit="Controls"
          menu={<CardMenu label="Total controls" onViewControls={() => onViewControls()} />}
        />
        {report.frameworks.map((fw, i) => (
          <ReportKpi
            key={fw.id}
            index={i + 1}
            title={fw.name}
            info={fw.info}
            value={total(fw)}
            unit="Controls"
            menu={<CardMenu label={fw.name} onViewControls={() => onViewControls({ framework: fw.name })} />}
          />
        ))}
      </div>

      <section
        aria-label="Overall compliance status"
        className="animate-enter stagger overflow-hidden rounded-2xl border border-[var(--tone-blue-border)] bg-alpha-50 bg-cover"
        style={{ backgroundImage: 'var(--surface-diamond-bar)', ['--i' as string]: 4 }}
      >
        <div className="flex flex-col items-center gap-2 border-b border-[var(--tone-blue-border)] py-6">
          <AnimatedNumber value={score} format={(v) => `${Math.round(v)}%`} className="text-4xl font-bold" />
          <p className="text-base font-medium">Overall compliance status</p>
        </div>
        <ul className="grid grid-cols-5 py-6">
          {statuses.map((k, i) => (
            <li key={k} className={cn('flex justify-center', i > 0 && 'border-l border-line')}>
              <button
                type="button"
                onClick={() => onViewControls({ status: k })}
                className="flex flex-col items-center gap-1 rounded-lg px-6 py-1 transition-colors hover:bg-hover-wash"
                aria-label={`${sum(k)} ${complianceLabel[k]} controls, view in table`}
              >
                <AnimatedNumber value={sum(k)} format={(v) => formatNumber(Math.round(v))} className="text-2xl font-bold" />
                <span className="text-base font-medium" style={{ color: k === 'na' ? 'var(--text-secondary)' : `var(--tone-${complianceTone[k]}-fg)` }}>
                  {complianceLabel[k]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-3 gap-[30px]">
        {report.frameworks.map((fw, i) => (
          <FrameworkDonut key={fw.id} fw={fw} index={i + 5} onViewControls={() => onViewControls({ framework: fw.name })} />
        ))}
      </div>
    </div>
  )
}

function FrameworkDonut({ fw, index, onViewControls }: { fw: Framework; index: number; onViewControls: () => void }) {
  const [active, setActive] = useState<string | null>(null)
  const data = statuses
    .filter((k) => k !== 'not-assessed' || fw.counts[k] > 0)
    .map((k) => ({ key: k, label: complianceLabel[k], value: fw.counts[k], color: seriesColor[k] }))
  const n = total(fw)
  const hovered = data.find((d) => d.key === active)
  return (
    <ChartCard
      index={index}
      title={`${fw.name} status`}
      subtitle={`${n} controls`}
      info={fw.info}
      menu={<CardMenu label={`${fw.name} status`} onViewControls={onViewControls} />}
      bodyClassName="flex-row! items-center justify-between gap-6 py-10"
    >
      <DonutChart
        data={data}
        label={`${fw.name} compliance status`}
        active={active}
        onActiveChange={setActive}
        center={
          <>
            <span className="text-2xl font-bold">{hovered ? hovered.value : n}</span>
            <span className="text-xs text-fg-muted">{hovered ? hovered.label : 'Controls'}</span>
          </>
        }
      />
      <ChartLegend layout="vertical" items={data} active={active} onActiveChange={setActive} />
    </ChartCard>
  )
}

export function GapDashboardSkeleton({ frameworks = ['SAMA MVC', 'CRFR', 'NCA CSF'] }: { frameworks?: string[] }) {
  return (
    <div className="flex flex-col gap-[30px]" role="status" aria-label="Loading report">
      <div className="grid grid-cols-4 gap-[30px]">
        {['Total controls', ...frameworks].map((t) => (
          <ReportKpiSkeleton key={t} title={t} />
        ))}
      </div>
      <div className="h-[248px] rounded-2xl border border-[var(--tone-blue-border)] bg-alpha-50 p-6">
        <span className="skeleton mx-auto block h-10 w-24" />
      </div>
      <div className="grid grid-cols-3 gap-[30px]">
        {frameworks.map((t) => (
          <ChartCard key={t} title={`${t} status`} status="loading" />
        ))}
      </div>
    </div>
  )
}

const statusOptions = statuses.map((s) => ({ value: s, label: complianceLabel[s] }))

const controlColumns: Column<GapControl>[] = [
  {
    key: 'id',
    header: 'Control ID',
    width: '110px',
    cell: (r) => (
      <span className="block max-w-[80px] truncate text-[var(--text-link)]" title={r.id}>
        {r.id}
      </span>
    ),
    searchValue: (r) => r.id,
  },
  { key: 'control', header: 'Control', width: '34%', cell: (r) => r.control, searchValue: (r) => r.control },
  { key: 'framework', header: 'Framework', width: '240px', cell: (r) => r.framework, filter: { value: (r) => r.framework } },
  {
    key: 'status',
    header: 'Compliance status',
    width: '200px',
    cell: (r) => <ComplianceBadge status={r.status} />,
    filter: { value: (r) => r.status, options: statusOptions },
  },
  { key: 'recommendation', header: 'Recommendation', cell: (r) => r.recommendation, searchValue: (r) => r.recommendation },
]

/**
 * Figma: "Pattern / Marketplace / Offer report" — Gap Assessment tab (246:14909 in 246:14639).
 * Table Block: title + count, search (ID, control, recommendation), column filters on Framework
 * and Compliance status, Export menu.
 */
export function GapControlsTable({
  status,
  controls,
  onRetry,
  initialFilters,
  onExport,
}: {
  status: 'loading' | 'error' | 'success'
  controls?: GapControl[]
  onRetry?: () => void
  initialFilters?: Record<string, string[]>
  onExport: (format: 'CSV' | 'PDF') => void
}) {
  return (
    <TableBlock
      title="Gap assessment"
      count={controls?.length}
      searchPlaceholder="Search by control ID, title or description"
      columns={controlColumns}
      rows={controls}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      initialFilters={initialFilters}
      empty={{ title: 'No controls in this report', body: 'Controls appear here once the consultant publishes the assessment.' }}
      error={{ title: 'Couldn’t load the controls', body: 'The report service didn’t respond. Try again.' }}
      toolbar={
        <Popover
          align="end"
          trigger={({ open, toggle }) => (
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
              disabled={status !== 'success'}
              className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-control-hover disabled:opacity-50"
            >
              <Icon icon={Download04Icon} size={20} /> Export
            </button>
          )}
        >
          {({ close }) => (
            <DropListPanel width={200} label="Export" className="animate-pop origin-top-right">
              {(['CSV', 'PDF'] as const).map((f) => (
                <DropListItem
                  key={f}
                  label={`Export as ${f}`}
                  onSelect={() => {
                    close()
                    onExport(f)
                  }}
                />
              ))}
            </DropListPanel>
          )}
        </Popover>
      }
    />
  )
}
