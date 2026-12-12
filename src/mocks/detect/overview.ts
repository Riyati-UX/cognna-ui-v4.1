/**
 * Detect › Overview fake API. Each widget loads (and retries) on its own; every method takes the
 * date range so the date filter refreshes every widget.
 *   ?state=loading|empty|error   all widgets · ?widget=<name>&state=…  is not needed: use the global flag
 */
import { respond } from '../respond'
import { visibleThreats } from './threats'
import { overviewBase as b, rangeEnd, rangeScale, rangeStart, type DetectRange } from './overviewData'

export type { DetectRange }

const sc = (v: number, r: DetectRange) => Math.max(0, Math.round(v * rangeScale(r)))

function labelsFor(r: DetectRange, n = 7) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  if (r.id === 'today' || r.id === '24h') return Array.from({ length: n }, (_, i) => `${String(i * 4).padStart(2, '0')}:00`)
  if (r.id === '30d') return Array.from({ length: n }, (_, i) => `W${i + 1}`)
  return days.slice(0, n)
}

export const detectOverviewApi = {
  observed: (r: DetectRange) => respond({ total: sc(b.observed.total, r), delta: b.observed.delta }, { total: 0, delta: 0 }),
  bySeverity: (r: DetectRange) =>
    respond(
      b.bySeverity.map((s) => ({ ...s, value: sc(s.value, r) })),
      b.bySeverity.map((s) => ({ ...s, value: 0 })),
    ),
  trend: (r: DetectRange) => {
    const n = r.id === '30d' ? 5 : 7
    return respond({ labels: labelsFor(r, n), values: b.trend.slice(0, n).map((v) => sc(v, r) || v % 7) }, { labels: [], values: [] })
  },
  openClosed: (r: DetectRange) =>
    respond({ open: sc(b.openClosed.open, r), closed: sc(b.openClosed.closed, r) }, { open: 0, closed: 0 }),
  hostTypes: (r: DetectRange) =>
    respond({ labels: labelsFor(r), keys: b.hostTypeKeys, values: b.hostTypes.map((row) => row.map((v) => sc(v, r))) }, { labels: [], keys: b.hostTypeKeys, values: [] }),
  mitre: (r: DetectRange) => respond(b.mitre.map((m) => ({ ...m, value: sc(m.value, r) })), []),
  origins: (r: DetectRange) => respond(b.origins.map((o) => ({ ...o, count: sc(o.count, r) })), []),
  relevant: () => respond(b.relevant, { actors: 0, reports: 0, items: [] }),
  topCritical: (r: DetectRange) => {
    const from = rangeStart(r)
    const to = rangeEnd(r)
    const rows = visibleThreats()
      .filter((t) => (t.severity === 'critical' || t.severity === 'high') && new Date(t.timestamp).getTime() >= from && new Date(t.timestamp).getTime() <= to)
      .sort((a, b2) => b2.timestamp.localeCompare(a.timestamp))
      .slice(0, 9)
      .map((t) => ({ id: t.id, timestamp: t.timestamp, title: t.title, severity: t.severity }))
    return respond(rows, [])
  },
  feed: () => respond(b.feed, []),
}
