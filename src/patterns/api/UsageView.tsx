import { useMemo, useState } from 'react'
import { ArrowDown01Icon, ChartLineData02Icon, FilterVerticalIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { BarList } from '@/components/charts/BarList'
import { ChartCard } from '@/components/charts/ChartCard'
import { LineChart } from '@/components/charts/LineChart'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { cn } from '@/lib/cn'
import type { ApiKey, ApiLog, ApiUsage } from '@/mocks/settings/apiAccessData'
import { ApiKpiCard, KpiValue, Progress, fmtCompact } from './parts'

type Range = '24h' | '7d' | '30d'
const ranges: { id: Range; label: string; scale: number; sub: string }[] = [
  { id: '24h', label: 'Last 24 hrs', scale: 1 / 7, sub: 'last 24 hours' },
  { id: '7d', label: 'Last 7 days', scale: 1, sub: 'last 7 days' },
  { id: '30d', label: 'Last 30 days', scale: 30 / 7, sub: 'last 30 days' },
]

const statusTone = (s: number): Tone => (s >= 500 ? 'red' : s === 429 ? 'orange' : s >= 400 ? 'red' : 'green')
const statusGroup = (s: number) => (s >= 500 ? '5xx' : s === 429 ? '429' : s >= 400 ? '4xx' : '2xx')

interface KeyRow {
  id: string
  name: string
  requests: number | null
  errorRate: number | null
  p50: number | null
  throttled: number | null
  top: string | null
}

/**
 * Figma: "API Access · Usage (last 7 days)" (140:17540) and "API logs · Filtered by Status" (202:27695).
 * Range tabs + key filter, five KPI cards, preview banner, Requests & errors line chart, Requests by endpoint,
 * Per-key breakdown table and API logs table (Status column filter).
 */
export function UsageView({
  usage,
  keys,
  logs,
  logsStatus,
  onRetryLogs,
  logFilters,
}: {
  usage: ApiUsage
  keys: ApiKey[]
  logs: ApiLog[] | undefined
  logsStatus: 'loading' | 'error' | 'success'
  onRetryLogs: () => void
  logFilters?: Record<string, string[]>
}) {
  const [range, setRange] = useState<Range>('7d')
  const [keyId, setKeyId] = useState('all')
  const r = ranges.find((x) => x.id === range)!
  const total = keys.reduce((s, k) => s + k.calls7d, 0) || 1
  const share = keyId === 'all' ? 1 : (keys.find((k) => k.id === keyId)?.calls7d ?? 0) / total
  const f = r.scale * share
  const keyName = keys.find((k) => k.id === keyId)?.name

  const daily = usage.daily.map((d) => Math.round(((d.success + d.client + d.server) * share) / 1000))
  const errors = usage.daily.reduce((s, d) => s + d.client + d.server, 0) * f

  const keyRows: KeyRow[] = useMemo(
    () =>
      keys
        .filter((k) => k.status !== 'deleted')
        .map((k, i) =>
          k.calls7d
            ? {
                id: k.id,
                name: k.name,
                requests: Math.round(k.calls7d * r.scale),
                errorRate: (k.errors7d / k.calls7d) * 100,
                p50: 98 + ((i * 17) % 60),
                throttled: i === 0 ? Math.round(18 * r.scale) : 0,
                top: k.permissions.includes('cases:write') && i % 2 ? 'POST /cases/{id}/comments' : k.permissions.includes('cases:read') && i % 3 === 1 ? 'GET /cases' : 'GET /alerts',
              }
            : { id: k.id, name: k.name, requests: null, errorRate: null, p50: null, throttled: null, top: null },
        ),
    [keys, r.scale],
  )

  const dash = (v: number | null, fmt: (n: number) => string) => (v === null ? '—' : fmt(v))
  const keyCols: Column<KeyRow>[] = [
    { key: 'name', header: 'Key', searchValue: (k) => `${k.name} ${k.top ?? ''}`, cell: (k) => <span className="block max-w-[200px] truncate text-fg">{k.name}</span> },
    { key: 'requests', header: 'Requests', cell: (k) => dash(k.requests, fmtCompact) },
    { key: 'err', header: 'Error rate', cell: (k) => dash(k.errorRate, (n) => `${n.toFixed(n < 1 ? 2 : 1)}%`) },
    { key: 'p50', header: 'p50 latency', cell: (k) => dash(k.p50, (n) => `${n} ms`) },
    { key: '429', header: '429s', cell: (k) => dash(k.throttled, String) },
    { key: 'top', header: 'Top endpoint', filter: { value: (k) => k.top ?? '—' }, cell: (k) => k.top ?? '—' },
  ]

  const logCols: Column<ApiLog>[] = [
    {
      key: 'at',
      header: 'Time (AST)',
      cell: (l) => {
        const d = new Date(l.at)
        return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
      },
    },
    { key: 'key', header: 'Key', filter: { value: (l) => l.key }, searchValue: (l) => l.key, cell: (l) => l.key },
    { key: 'endpoint', header: 'Endpoint', searchValue: (l) => l.request, cell: (l) => l.request },
    {
      key: 'status',
      header: 'Status',
      filter: {
        value: (l) => statusGroup(l.status),
        options: [
          { value: '2xx', label: '2xx Success' },
          { value: '4xx', label: '4xx Client error' },
          { value: '429', label: '429 Rate-limited' },
          { value: '5xx', label: '5xx Server error' },
        ],
      },
      cell: (l) => <Badge tone={statusTone(l.status)}>{l.status}</Badge>,
    },
    { key: 'latency', header: 'Latency', cell: (l) => `${l.latencyMs} ms` },
    { key: 'req', header: 'Request ID', searchValue: (l) => l.requestId, cell: (l) => l.requestId },
  ]

  const quota = usage.quotaUsed / usage.quotaTotal

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <div role="tablist" aria-label="Time range" className="flex gap-1 rounded-lg border border-line-brand bg-alpha-50 p-1">
          {ranges.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={range === x.id}
              onClick={() => setRange(x.id)}
              className={cn(
                'h-9 rounded-md px-3 text-sm transition-colors',
                range === x.id ? 'bg-primary font-medium text-fg' : 'text-fg-muted hover:bg-control-hover hover:text-fg',
              )}
            >
              {x.label}
            </button>
          ))}
        </div>
        <label className="relative flex h-12 w-60 items-center gap-3 rounded-lg border border-line-brand bg-alpha-50 px-4">
          <Icon icon={FilterVerticalIcon} size={20} className="text-fg-secondary" />
          <select
            aria-label="Filter by key"
            value={keyId}
            onChange={(e) => setKeyId(e.target.value)}
            className="w-full appearance-none bg-transparent text-sm font-medium text-fg outline-none"
          >
            <option value="all" className="bg-raised">
              All keys
            </option>
            {keys
              .filter((k) => k.calls7d > 0)
              .map((k) => (
                <option key={k.id} value={k.id} className="bg-raised">
                  {k.name}
                </option>
              ))}
          </select>
          <Icon icon={ArrowDown01Icon} size={20} className="pointer-events-none text-fg-secondary" />
        </label>
      </div>

      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-5 gap-4">
          <ApiKpiCard label="Requests" index={0}>
            <KpiValue value={fmtCompact(Math.round(usage.requests * f))} />
            <p className="text-xs text-success">+{usage.requestsDelta}% vs previous period</p>
          </ApiKpiCard>
          <ApiKpiCard label="Error rate" index={1}>
            <KpiValue value={`${usage.errorRate}%`} />
            <p className="text-xs text-fg-muted">Target &lt; 0.1% (5xx)</p>
          </ApiKpiCard>
          <ApiKpiCard label="p50 latency" index={2}>
            <KpiValue value={`${usage.p50} ms`} />
            <p className="text-xs text-fg-muted">Cases, assets: target 200 ms</p>
          </ApiKpiCard>
          <ApiKpiCard label="Rate-limited (429)" tone="yellow" index={3}>
            <KpiValue value={Math.round(usage.rateLimited * f)} />
            <p className="text-xs text-[var(--tone-yellow-fg)]">Limit: 600 requests/min per organization</p>
          </ApiKpiCard>
          <ApiKpiCard label="Quota used this billing" index={4}>
            <KpiValue value={`${fmtCompact(usage.quotaUsed)} / ${fmtCompact(usage.quotaTotal)}`} />
            <Progress value={quota} label="Quota used" />
            <p className="text-xs text-fg-muted">
              {Math.round(quota * 100)}% used · resets {usage.resetsOn}
            </p>
          </ApiKpiCard>
        </div>
        <p className="text-sm text-fg-secondary">Rate limits and quotas apply to the whole organization, not per key.</p>
      </div>

      <NotificationBanner tone="info" title="Preview: usage analytics ship after GA">
        Shown here so we can validate the design. Data is up to 1 hour old (FR-OBS-04).
      </NotificationBanner>

      <div className="grid grid-cols-[2fr_1fr] gap-4">
        <ChartCard
          title="Requests and errors"
          subtitle={`Requests per day${keyName ? ` · ${keyName}` : ''} (thousands)`}
          info="All requests made with your organization’s keys, per day. Errors are 4xx and 5xx responses."
          index={0}
        >
          <LineChart labels={usage.days} series={daily} max={Math.max(80, Math.ceil(Math.max(...daily) / 20) * 20)} name={`Requests ${fmtCompact(Math.round(usage.requests * f))}`} animateKey={`${range}${keyId}`} />
          <p className="mt-2 text-xs text-fg-muted">
            Errors (4xx + 5xx): <span className="font-medium text-fg">{fmtCompact(Math.round(errors))}</span>
          </p>
        </ChartCard>
        <ChartCard title="Requests by endpoint" subtitle={`${fmtCompact(Math.round(usage.requests * f))} requests · ${r.sub}`} info="Top endpoints by number of requests." index={1}>
          <BarList label="Requests by endpoint" rows={usage.endpoints.map((e) => ({ label: e.label, value: Math.round(e.value * f) }))} animateKey={`${range}${keyId}`} />
        </ChartCard>
      </div>

      <TableBlock
        title={
          <span className="flex items-baseline gap-2">
            Per-key breakdown <span className="text-xs font-normal text-fg-secondary">{r.label}</span>
          </span>
        }
        columns={keyCols}
        rows={keyRows}
        rowKey={(k) => k.id}
        status="success"
        searchPlaceholder="Search by key or endpoint"
        empty={{ title: 'No usage yet', body: 'Requests made with your keys show up here.', icon: ChartLineData02Icon }}
      />

      <TableBlock
        title={
          <span className="flex items-baseline gap-2">
            API logs <span className="text-xs font-normal text-fg-secondary">Request-level logs for the last 24 hours</span>
          </span>
        }
        columns={logCols}
        rows={logs}
        rowKey={(l) => l.id}
        status={logsStatus}
        onRetry={onRetryLogs}
        initialFilters={logFilters}
        searchPlaceholder="Search by request ID"
        empty={{ title: 'No requests in the last 24 hours', body: 'Calls made with your keys show up here within a minute.' }}
        error={{ title: 'We couldn’t load API logs', body: 'The log service didn’t respond. Try again in a moment.' }}
      />
    </div>
  )
}
