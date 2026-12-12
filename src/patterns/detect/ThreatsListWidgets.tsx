import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert02Icon, ArrowDown01Icon, ArrowDown02Icon, ChartLineData02Icon, CheckmarkCircle02Icon, InformationCircleIcon, PauseIcon, SparklesIcon, Target02Icon } from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { ChartCard } from '@/components/charts/ChartCard'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { DonutChart } from '@/components/charts/DonutChart'
import { Switch } from '@/components/forms/Fields'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { currentUser, currentRole } from '@/mocks/session'
import { AiVerdictLine } from './TriageReport'
import { ThreatStatusBadge, fmtTime, threatLink } from './meta'

const sevColor: Record<string, string> = { low: 'var(--chart-1)', medium: 'var(--chart-2)', high: 'var(--chart-3)', critical: 'var(--chart-4)' }
type Summary = Awaited<ReturnType<typeof api.threats.summary>>

/** Figma: "Severity level" donut — a segment filters the Threats list ([1.2] Severity filtered). */
export function SeverityLevelCard({ q, selected, onSelect }: { q: { status: 'loading' | 'error' | 'success'; data?: Summary; refetch: () => void }; selected: string[]; onSelect: (label: string) => void }) {
  const [active, setActive] = useState<string | null>(null)
  const data = (q.data?.bySev ?? []).map((s) => ({ ...s, color: sevColor[s.key] }))
  const total = data.reduce((s, d) => s + d.value, 0)
  const sel = data.find((d) => selected.length === 1 && d.label === selected[0])
  const shown = data.find((d) => d.key === active) ?? sel
  return (
    <ChartCard title="Severity level" status={q.status === 'success' ? (total ? 'success' : 'empty') : q.status} onRetry={q.refetch} empty={{ title: 'No threats', body: 'Nothing was detected in this period.' }}>
      <div className="flex flex-1 items-center gap-8">
        <DonutChart
          data={data}
          label="Threats by severity — select a segment to filter the list"
          active={active ?? sel?.key ?? null}
          onActiveChange={setActive}
          onSelect={(k) => onSelect(data.find((d) => d.key === k)!.label)}
          center={
            <span className="flex flex-col items-center">
              <span className="text-2xl font-bold">{formatNumber(shown?.value ?? total)}</span>
              <span className="text-xs text-fg-secondary">{shown?.label ?? 'Threats'}</span>
            </span>
          }
        />
        <ChartLegend layout="vertical" className="flex-1" items={data} active={active} onActiveChange={setActive} />
      </div>
    </ChartCard>
  )
}

/** Figma: "Alerts by name" — title, organization, count (desc). A row searches the list for that title. */
export function AlertsByNameCard({ q, onPick }: { q: { status: 'loading' | 'error' | 'success'; data?: Summary; refetch: () => void }; onPick: (title: string) => void }) {
  const rows = q.data?.byName ?? []
  const client = currentRole() === 'client'
  return (
    <ChartCard title="Alerts by name" status={q.status === 'success' ? (rows.length ? 'success' : 'empty') : q.status} onRetry={q.refetch} bodyClassName="p-0" empty={{ title: 'No alerts', body: 'Nothing was detected in this period.' }}>
      <div className="flex h-10 items-center border-b border-line-brand bg-[var(--table-head-bg)] px-4 text-xs">
        <span className="flex-1">Threat title</span>
        {!client && <span className="w-36">Organization</span>}
        <span className="flex w-14 items-center justify-end gap-1">
          Count <Icon icon={ArrowDown02Icon} size={14} />
        </span>
      </div>
      <ul className="max-h-[200px] overflow-y-auto px-2 py-2">
        {rows.map((r) => (
          <li key={r.title}>
            <button type="button" onClick={() => onPick(r.title)} className="flex h-8 w-full items-center rounded-md px-2 text-left text-xs hover:bg-hover-wash">
              <span className="flex-1 truncate pr-3">{r.title}</span>
              {!client && <span className="w-36 truncate">{r.org}</span>}
              <span className="w-14 text-right font-medium">{r.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

/** Figma: "Top alerts" with the field selector (destination.ip ▾) and share bars. */
export function TopAlertsCard({ q }: { q: { status: 'loading' | 'error' | 'success'; data?: Summary; refetch: () => void } }) {
  const [field, setField] = useState('destination.ip')
  const rows = q.data?.top[field] ?? []
  const fieldLabel = { 'destination.ip': 'Destination IP', 'source.ip': 'Source IP', 'host.name': 'Host name', 'user.name': 'User name' }[field]
  return (
    <ChartCard
      title="Top alerts"
      status={q.status === 'success' ? (rows.length ? 'success' : 'empty') : q.status}
      onRetry={q.refetch}
      bodyClassName="p-0"
      menu={
        <Popover align="end" trigger={({ open, toggle }) => (
          <button type="button" aria-expanded={open} onClick={toggle} className="flex h-10 items-center gap-2 rounded-md border border-line-focus px-4 text-sm font-medium">
            {field} <Icon icon={ArrowDown01Icon} size={16} />
          </button>
        )}>
          {({ close }) => (
            <DropListPanel width={200} className="animate-pop" label="Field">
              {Object.keys(q.data?.top ?? { 'destination.ip': 1 }).map((f) => (
                <DropListItem key={f} label={f} active={f === field} onSelect={() => (setField(f), close())} />
              ))}
            </DropListPanel>
          )}
        </Popover>
      }
    >
      <div className="flex h-10 items-center border-b border-line-brand bg-[var(--table-head-bg)] px-4 text-xs">
        <span className="flex-1">{fieldLabel}</span>
        <span className="flex items-center gap-1">
          % <Icon icon={ArrowDown02Icon} size={14} />
        </span>
      </div>
      <ul className="flex flex-col gap-1 px-6 py-3">
        {rows.map((r) => (
          <li key={r.value} className="flex h-8 items-center gap-3 text-xs">
            <span className="flex-1 truncate">{r.value}</span>
            <span className="h-0.5 w-20 rounded-full bg-control-wash">
              <span className="block h-full rounded-full bg-fg" style={{ width: `${Math.min(100, r.pct * 2)}%` }} />
            </span>
            <span className="w-10 text-right font-medium">{r.pct}%</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

/** Figma: "Pattern / Detect / Prioritized threat card" — opens the full threat page. */
export function PrioritizedThreatCard({ threat, index = 0 }: { threat: Threat; index?: number }) {
  const client = currentRole() === 'client'
  return (
    <Link to={threatLink(threat.id)} className="lift animate-enter stagger flex flex-col gap-4 rounded-2xl border border-line-brand bg-[linear-gradient(180deg,var(--tone-blue-bg),transparent)] p-5 hover:border-[var(--tone-blue-solid)]" style={{ ['--i' as string]: index }}>
      <div className="flex gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[var(--tone-red-bg)] text-[var(--tone-red-fg)]">
          <Icon icon={Alert02Icon} size={18} />
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h3 className="truncate text-sm font-bold">{threat.title}</h3>
          <div className="flex flex-wrap gap-2">
            <ThreatStatusBadge status={threat.status} size={28} />
            <SeverityBadge level={threat.severity} />
            <span className="inline-flex h-7 items-center rounded-md border border-line-strong px-2 text-sm">Risk score: {threat.riskScore}</span>
          </div>
        </div>
      </div>
      <dl className={cn('grid gap-4 text-sm', client ? 'grid-cols-3' : 'grid-cols-4')}>
        <KV label="ID">{threat.id}</KV>
        {!client && <KV label="Organization">{threat.org}</KV>}
        <KV label="Asset">{threat.host}</KV>
        <KV label="Time">{fmtTime(threat.timestamp)}</KV>
      </dl>
      {threat.ai ? <AiVerdictLine threat={threat} /> : <p className="text-xs text-fg-muted">AI Investigation: not started yet.</p>}
    </Link>
  )
}

function KV({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-fg-secondary">{label}</dt>
      <dd className="truncate">{children}</dd>
    </div>
  )
}

/** Figma: "Pattern / Detect / Prioritized threats" — 2 × 2 cards with pagination (Show 4). */
export function PrioritizedThreats() {
  const q = useMockQuery(api.threats.prioritized)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(4)
  const rows = q.data ?? []
  return (
    <section className="flex flex-col gap-4" aria-label="Prioritized Threats">
      <h2 className="flex items-center gap-3 text-xl font-bold">
        <span className="grid size-9 place-items-center rounded-md bg-[var(--tone-red-bg)] text-[var(--tone-red-fg)]">
          <Icon icon={Alert02Icon} size={20} />
        </span>
        Prioritized Threats {q.status === 'success' && `(${rows.length})`}
      </h2>
      {q.status === 'loading' ? (
        <div className="grid grid-cols-2 gap-[30px]" role="status" aria-label="Loading prioritized threats">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex h-[192px] flex-col gap-4 rounded-2xl border border-line-brand p-5">
              <span className="skeleton h-4 w-2/3" />
              <span className="skeleton h-7 w-1/2" />
              <span className="skeleton h-10 w-full" />
            </div>
          ))}
        </div>
      ) : q.status === 'error' ? (
        <ChartCard title="Prioritized Threats" status="error" onRetry={q.refetch} />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-line-brand bg-alpha-50 p-10 text-center text-sm text-fg-muted">
          <Icon icon={CheckmarkCircle02Icon} size={28} className="mx-auto mb-2 text-success" />
          No prioritized threats — nothing critical or high is waiting.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[30px]">
            {rows.slice((page - 1) * size, page * size).map((t, i) => (
              <PrioritizedThreatCard key={t.id} threat={t} index={i} />
            ))}
          </div>
          <Pagination page={page} pageSize={size} total={rows.length} onPage={setPage} onPageSize={(s) => (setSize(s), setPage(1))} pageSizes={[4, 8, 12]} />
        </>
      )}
    </section>
  )
}

const kpis = [
  { key: 'Awaiting review', review: 'awaiting', icon: ChartLineData02Icon, tone: 'blue' },
  { key: 'Held', review: 'held', icon: PauseIcon, tone: 'orange' },
  { key: 'Monitoring', review: 'monitoring', icon: Target02Icon, tone: 'yellow' },
  { key: 'Decided', review: 'decided', icon: CheckmarkCircle02Icon, tone: 'green' },
] as const

/** Figma: "Detect / AI verdict review" — KPI cards (Awaiting review / Held / Monitoring / Decided) + Monitors I own. A card filters the list. */
export function AiVerdictReview({ threats, status, selected, onSelect }: { threats: Threat[] | undefined; status: 'loading' | 'error' | 'success'; selected: string[]; onSelect: (label: string | null) => void }) {
  const [mine, setMine] = useState(false)
  const pool = (threats ?? []).filter((t) => t.ai && (!mine || t.ai.owner === currentUser.fullName))
  return (
    <section className="flex flex-col gap-4" aria-label="AI verdict review">
      <div className="flex items-center gap-3">
        <h2 className="flex flex-1 items-center gap-2 text-xl font-bold">
          <Icon icon={SparklesIcon} size={20} /> AI verdict review
        </h2>
        <Switch checked={mine} onChange={setMine} label="Monitors I own" />
        <Tooltip content="Only count verdicts on threats assigned to you.">
          {(p) => (
            <button type="button" aria-label="About Monitors I own" {...p} className="text-fg-secondary">
              <Icon icon={InformationCircleIcon} size={18} />
            </button>
          )}
        </Tooltip>
      </div>
      <div className="grid grid-cols-4 gap-5">
        {kpis.map((k, i) => {
          const n = pool.filter((t) => t.ai!.review === k.review).length
          const on = selected.length === 1 && selected[0] === k.key
          return (
            <button
              key={k.key}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(on ? null : k.key)}
              className={cn('lift animate-enter stagger relative flex h-[110px] flex-col justify-between overflow-hidden rounded-2xl border bg-alpha-50 p-4 text-left', on ? 'border-[var(--tone-blue-solid)] bg-selected-wash' : 'border-line-brand')}
              style={{ ['--i' as string]: i }}
            >
              <span className="flex w-full items-center justify-between text-xs text-fg-secondary">
                {k.key}
                <span className="grid size-7 place-items-center rounded-md" style={{ background: `var(--tone-${k.tone}-bg)`, color: `var(--tone-${k.tone}-fg)` }}>
                  <Icon icon={k.icon} size={16} />
                </span>
              </span>
              {status === 'loading' ? <span className="skeleton h-7 w-12" /> : <span className="text-3xl font-bold">{status === 'error' ? '—' : n}</span>}
              <span aria-hidden className="absolute inset-x-6 bottom-0 h-px" style={{ background: `linear-gradient(90deg, transparent, var(--tone-${k.tone}-solid), transparent)` }} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
