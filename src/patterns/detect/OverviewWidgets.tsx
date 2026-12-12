import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Comment01Icon,
  FavouriteIcon,
  MoreHorizontalIcon,
  RefreshIcon,
  RepeatIcon,
  Share08Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { BarList } from '@/components/charts/BarList'
import { ChartCard, type ChartStatus } from '@/components/charts/ChartCard'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { ColumnChart } from '@/components/charts/ColumnChart'
import { DeltaBadge } from '@/components/charts/DeltaBadge'
import { DonutChart } from '@/components/charts/DonutChart'
import { LineChart } from '@/components/charts/LineChart'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { DetectRange } from '@/mocks/detect/overviewData'
import type { Severity } from '@/mocks/types'
import { fmtTime, threatLink } from './meta'
import { WorldThreatMap } from './WorldThreatMap'

const sevColor: Record<string, string> = {
  low: 'var(--chart-1)',
  medium: 'var(--chart-2)',
  high: 'var(--chart-3)',
  critical: 'var(--chart-4)',
  custom: 'var(--chart-6)',
}

/** Query that refetches whenever the date range changes. */
function useRangeQuery<T>(fn: (r: DetectRange) => Promise<T>, range: DetectRange) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const q = useCallback(() => fn(range), [range])
  return useMockQuery(q)
}

const st = (status: 'loading' | 'error' | 'success', empty: boolean): ChartStatus => (status === 'success' ? (empty ? 'empty' : 'success') : status)
const emptyCopy = { title: 'No data for this period', body: 'Try a longer time range or clear the filters.' }

/** Threats-list URL that carries the overview's date range (`?range=`), so the list opens on the same period. */
export function threatsUrl(path: string, range: DetectRange) {
  if (range.id === 'custom') return withFlags(path)
  return withFlags(`${path}${path.includes('?') ? '&' : '?'}range=${range.id}`)
}

/** "More" (⋯) on every Detect overview card: View threats + Export as CSV. */
function CardMenu({ to, title, range }: { to: string; title: string; range: DetectRange }) {
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-label={`${title} actions`} aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg', open && 'bg-control-hover')}>
          <Icon icon={MoreHorizontalIcon} size={20} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={200} className="animate-pop origin-top-right">
          <DropListItem label="View threats" onSelect={() => (close(), navigate(threatsUrl(to, range)))} />
          <DropListItem
            label="Export as CSV"
            onSelect={() => {
              close()
              toast({ tone: 'success', title: 'Export started', body: `${title} will download as CSV in a moment.` })
            }}
          />
        </DropListPanel>
      )}
    </Popover>
  )
}

/** Figma: "Observed Threats" — total + delta vs previous period. */
export function ObservedThreatsCard({ range, index = 0 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.observed, range)
  return (
    <ChartCard title="Observed Threats" index={index} status={st(q.status, false)} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="Observed Threats" range={range} />}>
      <Link to={threatsUrl('/detect/threats', range)} className="group flex flex-1 flex-col items-center justify-center gap-4 rounded-lg py-10 hover:bg-hover-wash">
        <p className="flex items-baseline gap-2">
          <span className="text-4xl font-bold">{formatNumber(q.data?.total ?? 0)}</span>
          <span className="text-lg">Threats</span>
        </p>
        <DeltaBadge delta={q.data?.delta ?? 0} goodWhenDown period={range.id === 'custom' ? 'previous period' : range.label.toLowerCase()} />
      </Link>
    </ChartCard>
  )
}

/** Figma: "Threats by Severity" donut — a segment opens the threats list filtered by severity. */
export function SeverityCard({ range, index = 1 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.bySeverity, range)
  const navigate = useNavigate()
  const [active, setActive] = useState<string | null>(null)
  const data = (q.data ?? []).map((d) => ({ ...d, color: sevColor[d.key] }))
  const total = data.reduce((s, d) => s + d.value, 0)
  const shown = active ? data.find((d) => d.key === active) : null
  const go = (k: string) => k !== 'custom' && navigate(threatsUrl(`/detect/threats?severity=${k}`, range))
  return (
    <ChartCard title="Threats by Severity" index={index} status={st(q.status, total === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="Threats by Severity" range={range} />}>
      <div className="flex flex-1 items-center gap-8">
        <DonutChart
          data={data}
          size={180}
          label="Threats by severity"
          active={active}
          onActiveChange={setActive}
          onSelect={go}
          animateKey={range}
          center={
            <span className="flex flex-col items-center">
              <span className="text-2xl font-bold">{formatNumber(shown?.value ?? data.find((d) => d.key === 'low')?.value ?? 0)}</span>
              <span className="text-xs text-fg-secondary">{shown?.label ?? 'Threats'}</span>
            </span>
          }
        />
        <ChartLegend layout="vertical" className="flex-1" items={data} active={active} onActiveChange={setActive} />
      </div>
    </ChartCard>
  )
}

/** Figma: "Threats Trend" line chart. */
export function TrendCard({ range, index = 2 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.trend, range)
  const vals = q.data?.values ?? []
  const max = Math.max(30, Math.ceil(Math.max(...vals, 0) / 30) * 30)
  return (
    <ChartCard title="Threats Trend" index={index} status={st(q.status, vals.length === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="Threats Trend" range={range} />}>
      <LineChart labels={q.data?.labels ?? []} series={vals} max={max} name="Threats" animateKey={range} />
    </ChartCard>
  )
}

/** Figma: "Open v.s Closed" donut. */
export function OpenClosedCard({ range, index = 3 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.openClosed, range)
  const navigate = useNavigate()
  const [active, setActive] = useState<string | null>(null)
  const open = q.data?.open ?? 0
  const closed = q.data?.closed ?? 0
  const data = [
    { key: 'open', label: 'Open Threats', value: open, color: 'var(--chart-1)' },
    { key: 'closed', label: 'Closed Threats', value: closed, color: 'var(--chart-2)' },
  ]
  const pct = open + closed ? Math.round((open / (open + closed)) * 100) : 0
  return (
    <ChartCard title="Open v.s Closed" index={index} status={st(q.status, open + closed === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats?status=new,in_progress" title="Open v.s Closed" range={range} />}>
      <div className="flex flex-1 items-center gap-8">
        <DonutChart
          data={data}
          label="Open versus closed threats"
          active={active}
          onActiveChange={setActive}
          onSelect={(k) => navigate(threatsUrl(`/detect/threats?status=${k === 'open' ? 'new,in_progress' : 'closed,resolved'}`, range))}
          animateKey={range}
          center={
            <span className="flex flex-col items-center">
              <span className="text-2xl font-bold">{pct}%</span>
              <span className="text-xs text-fg-secondary">Open Threats</span>
            </span>
          }
        />
        <ChartLegend layout="vertical" className="flex-1" items={data} active={active} onActiveChange={setActive} />
      </div>
    </ChartCard>
  )
}

/** Figma: "Threats by Host type" stacked columns. */
export function HostTypeCard({ range, index = 4 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.hostTypes, range)
  const vals = q.data?.values ?? []
  const max = Math.max(50, Math.ceil(Math.max(0, ...vals.map((r) => r.reduce((s, v) => s + v, 0))) / 50) * 50)
  return (
    <ChartCard title="Threats by Host type" index={index} status={st(q.status, vals.length === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="Threats by Host type" range={range} />}>
      <ColumnChart label="Threats by host type" labels={q.data?.labels ?? []} keys={q.data?.keys ?? []} values={vals} max={max} animateKey={range} />
    </ChartCard>
  )
}

/** Figma: "MITRE ATT&CK" bar list — a tactic opens the threats list filtered by it. */
export function MitreCard({ range, index = 5 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.mitre, range)
  const navigate = useNavigate()
  return (
    <ChartCard title="MITRE ATT&CK" index={index} status={st(q.status, (q.data ?? []).length === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="MITRE ATT&CK" range={range} />}>
      <BarList label="Threats by MITRE tactic" rows={q.data ?? []} onSelect={(l) => navigate(threatsUrl(`/detect/threats?tactic=${encodeURIComponent(l)}`, range))} animateKey={range} />
    </ChartCard>
  )
}

/** Figma: "Pattern / Detect / Threat map card" — Threats Intelligence map. */
export function ThreatMapCard({ range, index = 6 }: { range: DetectRange; index?: number }) {
  const q = useRangeQuery(api.detectOverview.origins, range)
  return (
    <ChartCard title="Threats Intelligence map" index={index} status={st(q.status, (q.data ?? []).length === 0)} empty={emptyCopy} onRetry={q.refetch} menu={<CardMenu to="/detect/threats" title="Threats Intelligence map" range={range} />}>
      <WorldThreatMap origins={q.data ?? []} range={range} />
    </ChartCard>
  )
}

function Sparkline() {
  return (
    <svg viewBox="0 0 112 24" className="h-6 w-28 shrink-0" aria-hidden>
      <path d="M2 18 C 12 2, 20 2, 28 14 S 44 24, 54 10 S 70 0, 80 14 S 98 20, 110 6" fill="none" stroke="var(--chart-2)" strokeWidth="2" />
    </svg>
  )
}

/** Figma: "Pattern / Detect / Relevant threats list" — actors / reports + campaigns by severity. */
export function RelevantThreatsCard({ index = 7 }: { index?: number }) {
  const q = useMockQuery(api.detectOverview.relevant)
  const items = q.data?.items ?? []
  return (
    <ChartCard title="Relevant Threats" index={index} status={st(q.status, items.length === 0)} empty={{ title: 'No relevant threats', body: 'Campaigns that match your industry and region show up here.' }} onRetry={q.refetch} bodyClassName="p-6 pt-4">
      <div className="mb-4 grid grid-cols-2 gap-4">
        {[
          ['Threats actor', q.data?.actors ?? 0],
          ['Threats Report', q.data?.reports ?? 0],
        ].map(([l, v]) => (
          <Link key={l} to={withFlags('/detect/threat-intelligence')} className="flex items-center gap-3 rounded-lg p-1 hover:bg-hover-wash">
            <Sparkline />
            <span className="flex flex-col">
              <span className="text-sm font-medium">{l}</span>
              <span className="text-2xl font-bold">{formatNumber(v as number)}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="flex justify-between px-4 pb-2 text-xs text-fg-muted">
        <span>Threat</span>
        <span>Severity</span>
      </div>
      <ul className="flex flex-col">
        {items.map((t, i) => (
          <li key={t.id} className="animate-enter stagger border-b border-line last:border-0" style={{ ['--i' as string]: i }}>
            <Link to={withFlags('/detect/threat-intelligence')} title={`${t.title} · open Threat Intelligence`} className="flex min-h-[68px] items-center gap-3 rounded-md px-0 text-sm font-medium hover:bg-hover-wash">
              <span className="flex-1 truncate">{t.title}</span>
              {'custom' in t && t.custom ? <SeverityBadge level="info" label="Custom" /> : <SeverityBadge level={t.severity as Severity} />}
            </Link>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}

type CriticalRow = { id: string; timestamp: string; title: string; severity: Severity }

/** Figma: "Top critical threats" table — eye opens the threat, View all opens the filtered list. */
export function TopCriticalThreats({ range }: { range: DetectRange }) {
  const q = useRangeQuery(api.detectOverview.topCritical, range)
  const navigate = useNavigate()
  const cols: Column<CriticalRow>[] = [
    { key: 'ts', header: 'Timestamp', width: '130px', cell: (r) => <span className="block w-[96px] truncate">{fmtTime(r.timestamp)}</span> },
    { key: 'title', header: 'Threats title', cell: (r) => <span className="text-fg">{r.title}</span>, filter: { value: (r) => r.title, search: true } },
    { key: 'sev', header: 'Severity', width: '200px', cell: (r) => <SeverityBadge level={r.severity} />, filter: { value: (r) => r.severity, options: [{ value: 'critical', label: 'Critical' }, { value: 'high', label: 'High' }] } },
    {
      key: 'action',
      header: 'Action',
      width: '110px',
      cell: (r) => (
        <Link to={threatLink(r.id)} aria-label={`Open ${r.id}`} onClick={(e) => e.stopPropagation()} className="grid size-10 place-items-center rounded-md border border-primary text-fg hover:bg-control-hover">
          <Icon icon={ViewIcon} size={20} />
        </Link>
      ),
    },
  ]
  return (
    <TableBlock
      title="Top critical threats"
      noSearch
      toolbar={
        <Link to={threatsUrl('/detect/threats?severity=critical,high', range)} className="flex h-12 items-center gap-3 rounded-md border border-line-brand px-5 text-base font-medium hover:bg-control-hover">
          <Icon icon={RefreshIcon} size={22} /> View all
        </Link>
      }
      columns={cols}
      rows={q.data}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      onRowClick={(r) => navigate(threatLink(r.id))}
      pageSize={9}
      pageSizes={[9, 18]}
      empty={{ title: `No critical threats in the ${range.label.toLowerCase()}`, body: 'Critical threats detected across your organizations will appear here.' }}
      error={{ title: 'We couldn’t load critical threats', body: 'Something went wrong on our side. Try again.' }}
    />
  )
}

type FeedPost = { id: string; liked?: string; time: string; text: string; comments: number; reposts: number; likes: number }

/** Figma: "Pattern / Detect / Intel post" (311:69053) — one Cognna intel post: like (toggle), share (copies the text), comments / reposts counts. */
export function IntelPost({ post: p, index = 0 }: { post: FeedPost; index?: number }) {
  const toast = useToast()
  const [liked, setLiked] = useState(false)
  return (
    <li className="animate-enter stagger flex gap-3" style={{ ['--i' as string]: index }}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold" aria-hidden>
        C
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {p.liked && (
          <span className="flex items-center gap-1 text-xs text-fg-muted">
            <Icon icon={FavouriteIcon} size={14} /> {p.liked}
          </span>
        )}
        <span className="text-sm">
          <span className="font-medium">Cognna</span> <span className="text-xs text-fg-muted">@cognnasa · {p.time}</span>
        </span>
        <p className="text-base text-fg">{p.text}</p>
        <div className="mt-1 flex items-center gap-5 text-xs text-fg-muted">
          <button
            type="button"
            aria-label={`${p.comments} comments`}
            onClick={() => toast({ tone: 'info', title: 'Comments live on the Cognna intel feed', body: 'Replies to Cognna posts open in the Cognna community, outside this workspace.' })}
            className="flex items-center gap-1 hover:text-fg"
          >
            <Icon icon={Comment01Icon} size={16} /> {p.comments}
          </button>
          <span className="flex items-center gap-1" aria-label={`${p.reposts} reposts`}>
            <Icon icon={RepeatIcon} size={16} /> {p.reposts}
          </span>
          <button type="button" aria-pressed={liked} aria-label={liked ? 'Unlike post' : 'Like post'} onClick={() => setLiked((l) => !l)} className={cn('flex items-center gap-1 hover:text-fg', liked && 'text-[var(--tone-red-fg)]')}>
            <Icon icon={FavouriteIcon} size={16} /> {p.likes + (liked ? 1 : 0)}
          </button>
          <button
            type="button"
            aria-label="Share post"
            onClick={() => {
              navigator.clipboard?.writeText(`Cognna intel · ${p.text}`).catch(() => {})
              toast({ tone: 'success', title: 'Post copied', body: 'Paste it to share it with your team.' })
            }}
            className="hover:text-fg"
          >
            <Icon icon={Share08Icon} size={16} />
          </button>
        </div>
      </div>
    </li>
  )
}

/** Figma: "Pattern / Detect / Intel feed" (311:69097) — "Cognna Threats Intelligence Feed" card: a list of IntelPost. */
export function IntelFeedCard({ index = 9 }: { index?: number }) {
  const q = useMockQuery(api.detectOverview.feed)
  return (
    <ChartCard title="Cognna Threats Intelligence Feed" index={index} status={st(q.status, (q.data ?? []).length === 0)} empty={{ title: 'No posts yet', body: 'Cognna intel posts for your region appear here.' }} onRetry={q.refetch}>
      <ul className="flex flex-col gap-6">
        {(q.data ?? []).map((p, i) => (
          <IntelPost key={p.id} post={p} index={i} />
        ))}
      </ul>
    </ChartCard>
  )
}
