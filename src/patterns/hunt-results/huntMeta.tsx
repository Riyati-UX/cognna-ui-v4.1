import { Badge, type Tone } from '@/components/ui/Badge'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import type { HuntResult, HuntResultStatus, HuntSeverity, ScannedAsset } from '@/mocks/investigate/huntResults'

/** Status tones (DS rule): In progress blue · Finished green · with error(s) orange · Failed red · Cancelled gray. */
export const huntStatusTone: Record<HuntResultStatus, Tone> = {
  Cancelled: 'gray',
  'In progress': 'blue',
  Failed: 'red',
  'Finished with error(s)': 'orange',
  Finished: 'green',
}

export const huntStatusLabel = (r: Pick<HuntResult, 'status' | 'progress'>, paren = false) =>
  r.status === 'In progress' && r.progress
    ? paren
      ? `In progress (${r.progress.done}/${r.progress.total})`
      : `In progress ${r.progress.done}/${r.progress.total}`
    : r.status

/** Figma: "Badge" Outline + Dot — hunt status ("In progress 3/10"). */
export function HuntStatusBadge({ r, paren, size = 28 }: { r: Pick<HuntResult, 'status' | 'progress'>; paren?: boolean; size?: 24 | 28 | 32 }) {
  return (
    <Badge tone={huntStatusTone[r.status]} dot size={size}>
      {huntStatusLabel(r, paren)}
    </Badge>
  )
}

export const huntSeverityLabel: Record<HuntSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  custom: 'Custom',
}

/** Figma: "Badge / Severity" — "Custom" uses the Info style. */
export function HuntSeverityBadge({ level }: { level: HuntSeverity }) {
  return <SeverityBadge level={level === 'custom' ? 'info' : level} label={huntSeverityLabel[level]} />
}

const scanTone: Record<ScannedAsset['scan'], Tone> = {
  Match: 'orange',
  'Not match': 'gray',
  'In progress': 'blue',
  'N/A': 'gray',
  Error: 'red',
}

/** Scan results badge: Match · Not match · In progress · N/A · Error · <reason>. */
export function ScanResultBadge({ a }: { a: Pick<ScannedAsset, 'scan' | 'error'> }) {
  return (
    <Badge tone={scanTone[a.scan]} dot size={28}>
      {a.scan === 'Error' && a.error ? `Error · ${a.error}` : a.scan === 'In progress' ? 'In progress' : a.scan}
    </Badge>
  )
}

export function AssetStatusBadge({ status }: { status: ScannedAsset['status'] }) {
  return (
    <Badge tone={status === 'Active' ? 'green' : 'gray'} dot size={28}>
      {status}
    </Badge>
  )
}

const p = (n: number) => String(n).padStart(2, '0')

/** "2023-08-30, 12:04 PM" (hunt results list). */
export function fmtListDate(iso: string) {
  const d = new Date(iso)
  const h = d.getHours() % 12 || 12
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}, ${p(h)}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** "Aug 24, 2023 | 03:56:35 PM" (Hunt results section). */
export function fmtLong(iso: string) {
  const d = new Date(iso)
  const h = d.getHours() % 12 || 12
  return `${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()}, ${d.getFullYear()} | ${p(h)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** "19-11-2024 10:12" (short) / "19-11-2024 10:12:05:580 UTC+3" (timestamp). */
export function fmtDetection(iso: string, full = false) {
  const d = new Date(iso)
  const base = `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
  if (!full) return base
  const off = -d.getTimezoneOffset() / 60
  return `${base}:${p(d.getSeconds())}:${String(d.getMilliseconds()).padStart(3, '0')} UTC${off >= 0 ? '+' : ''}${off}`
}

/** "16:40:59" */
export function fmtDuration(from: string, to: string | null) {
  if (!to) return 'N/A'
  const s = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 1000))
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
}

export const infectedHosts = (r: HuntResult) => new Set(r.detections.map((d) => d.hostname)).size

/** Log Discovery deep link with the hunt's query. */
export const logDiscoveryHref = (q: string) => `/investigate/log-discovery?q=${encodeURIComponent(q)}`
