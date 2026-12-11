/**
 * Home › Dashboard (Figma 1:15488) and AI Custom Dashboards (1:15489) dummy data.
 * Every number comes from the Figma frames ([1] Dashboard · Default 226:234).
 */
import type { Severity } from '@/mocks/types'

export type WidgetId =
  | 'observed-threats'
  | 'threats-trend'
  | 'mitre'
  | 'cases-by-status'
  | 'cases-aging'
  | 'mttr'
  | 'monitored-assets'
  | 'assets-no-telemetry'
  | 'assets-by-type'
  | 'logs-ingested'
  | 'logs-trend'
  | 'analyzed-logs'
  | 'top-software'
  | 'top-vulns'
  | 'top-assets'
  // Widget library only (AI Custom Dashboards builder)
  | 'total-assets'
  | 'asset-list'
  | 'active-threats'
  | 'threats-by-severity'
  | 'open-cases'
  | 'failed-logins-country'
  | 'failed-logins-time'
  | 'risky-users'
  | 'suspicious-ip'

export type WidgetKind = 'severity-stat' | 'line' | 'bar-list' | 'donut' | 'stacked-column' | 'mttr' | 'stat' | 'meter'

export interface WidgetMeta {
  id: WidgetId
  title: string
  subtitle: string
  info: string
  kind: WidgetKind
  section: SectionId
  /** Widget library card (builder). */
  library?: { category: LibraryCategory; description: string }
  /** Visualization the widget opens with; the user can switch it in Widget settings. */
  defaultViz?: Viz
}

export type Viz = 'bar' | 'line' | 'donut' | 'table' | 'kpi'
export type LibraryCategory = 'Inventory' | 'Threats' | 'Activities' | 'Telemetry' | 'Identity'


export type SectionId = 'threats' | 'cases' | 'assets' | 'telemetry' | 'top'

export const sections: { id: SectionId; title: string; to: string }[] = [
  { id: 'threats', title: 'Threats overview', to: '/detect' },
  { id: 'cases', title: 'Cases overview', to: '/investigate' },
  { id: 'assets', title: 'Assets overview', to: '/discover' },
  { id: 'telemetry', title: 'Telemetry overview', to: '/discover' },
  { id: 'top', title: 'Top lists', to: '/discover' },
]

export const widgetCatalog: Record<WidgetId, WidgetMeta> = {
  'observed-threats': { id: 'observed-threats', section: 'threats', kind: 'severity-stat', title: 'Observed threats', subtitle: 'Last 7 days', info: 'Threats detected across all data sources, grouped by severity. Click a severity to see the threats.' },
  'threats-trend': { id: 'threats-trend', section: 'threats', kind: 'line', title: 'Threats trend', subtitle: 'Threats per day vs previous 7 days', info: 'New threats per day. The dashed line is the same day in the previous period.' },
  mitre: { id: 'mitre', section: 'threats', kind: 'bar-list', title: 'MITRE ATT&CK', subtitle: 'Top tactics by detections', info: 'Detections mapped to MITRE ATT&CK tactics, most frequent first.' },
  'cases-by-status': { id: 'cases-by-status', section: 'cases', kind: 'donut', title: 'Cases by status', subtitle: '124 cases', info: 'All cases in the period by their current status.' },
  'cases-aging': { id: 'cases-aging', section: 'cases', kind: 'stacked-column', title: 'Cases aging by severity', subtitle: 'Open cases by age', info: 'Open cases grouped by how long they have been open, split by severity.' },
  mttr: { id: 'mttr', section: 'cases', kind: 'mttr', title: 'MTTR by severity', subtitle: 'Mean time to resolve', info: 'Average time from case creation to resolution.' },
  'monitored-assets': { id: 'monitored-assets', section: 'assets', kind: 'stat', title: 'Monitored assets', subtitle: 'Last 7 days', info: 'Assets that sent telemetry at least once in the period.' },
  'assets-no-telemetry': { id: 'assets-no-telemetry', section: 'assets', kind: 'meter', title: 'Assets not sending telemetry', subtitle: '21 assets · last 24 h', info: 'Monitored assets that stopped sending telemetry in the last 24 hours.' },
  'assets-by-type': { id: 'assets-by-type', section: 'assets', kind: 'donut', title: 'Monitored assets by type', subtitle: '7,525 assets by type', info: 'Monitored assets grouped by asset type.' },
  'logs-ingested': { id: 'logs-ingested', section: 'telemetry', kind: 'stat', title: 'Logs ingested', subtitle: 'Last 7 days', info: 'Total volume of logs ingested in the period.' },
  'logs-trend': { id: 'logs-trend', section: 'telemetry', kind: 'stacked-column', title: 'Logs trend by source type', subtitle: 'Daily volume', info: 'Daily log volume split by source type.' },
  'analyzed-logs': { id: 'analyzed-logs', section: 'telemetry', kind: 'donut', title: 'Analyzed logs by source type', subtitle: '1.5 TB analyzed', info: 'Logs analyzed by the detection engine, by source type.' },
  'top-software': { id: 'top-software', section: 'top', kind: 'bar-list', title: 'Top software', subtitle: '124 software', info: 'Most installed software across monitored assets.' },
  'top-vulns': { id: 'top-vulns', section: 'top', kind: 'bar-list', title: 'Top observed vulnerabilities', subtitle: '124 assets affected', info: 'CVEs observed on the most assets.' },
  'top-assets': { id: 'top-assets', section: 'top', kind: 'bar-list', title: 'Top assets at risk', subtitle: '124 vulnerabilities', info: 'Assets with the most open vulnerabilities.' },
  'total-assets': { id: 'total-assets', section: 'assets', kind: 'stat', title: 'Total assets', subtitle: 'Last 7 days', info: 'Number of monitored devices.', library: { category: 'Inventory', description: 'Number of monitored devices.' } },
  'asset-list': { id: 'asset-list', section: 'assets', kind: 'bar-list', defaultViz: 'table', title: 'Asset list', subtitle: 'Assets by open vulnerabilities', info: 'A table of your assets, most vulnerable first.', library: { category: 'Inventory', description: 'A table of your assets.' } },
  'active-threats': { id: 'active-threats', section: 'threats', kind: 'stat', title: 'Active threats', subtitle: 'Right now', info: 'Threats that are open and not yet resolved.', library: { category: 'Threats', description: 'Current count of active threats.' } },
  'threats-by-severity': { id: 'threats-by-severity', section: 'threats', kind: 'severity-stat', title: 'Threats by severity', subtitle: 'Last 24 h', info: 'Threats broken down by severity.', library: { category: 'Threats', description: 'Threats broken down by severity.' } },
  'open-cases': { id: 'open-cases', section: 'cases', kind: 'stat', title: 'Open cases', subtitle: 'Right now', info: 'Cases that are Open or In progress.', library: { category: 'Activities', description: 'Number of open cases.' } },
  'failed-logins-country': { id: 'failed-logins-country', section: 'top', kind: 'bar-list', title: 'Failed logins by country', subtitle: 'Last 24 h', info: 'Failed sign-ins grouped by the source IP country.', library: { category: 'Identity', description: 'Failed sign-ins by source country.' } },
  'failed-logins-time': { id: 'failed-logins-time', section: 'threats', kind: 'line', title: 'Failed logins over time', subtitle: 'Per hour vs previous day', info: 'Failed sign-ins per hour. The dashed line is the previous day.', library: { category: 'Identity', description: 'Failed sign-ins per hour.' } },
  'risky-users': { id: 'risky-users', section: 'top', kind: 'bar-list', title: 'Top risky users', subtitle: 'Today', info: 'Users with the highest identity risk score today.', library: { category: 'Identity', description: 'Users with the highest risk score.' } },
  'suspicious-ip': { id: 'suspicious-ip', section: 'threats', kind: 'stacked-column', title: 'Suspicious IP activity', subtitle: 'Blocked vs allowed', info: 'Connections from suspicious IPs by severity, blocked vs allowed.', library: { category: 'Identity', description: 'Blocked vs allowed suspicious IPs.' } },
}

/** Widget library order on the builder (Figma [2] 232:16220). */
export const libraryOrder: WidgetId[] = [
  'total-assets', 'asset-list', 'assets-by-type', 'monitored-assets',
  'active-threats', 'threats-by-severity', 'threats-trend', 'mitre',
  'open-cases', 'cases-by-status', 'cases-aging', 'mttr',
  'logs-ingested', 'logs-trend', 'analyzed-logs',
  'failed-logins-country', 'failed-logins-time', 'risky-users', 'suspicious-ip',
]
export const libraryCategory = (id: WidgetId): LibraryCategory =>
  widgetCatalog[id].library?.category ??
  ({ threats: 'Threats', cases: 'Activities', assets: 'Inventory', telemetry: 'Telemetry', top: 'Inventory' } as const)[widgetCatalog[id].section]
export const libraryDescription = (id: WidgetId) => widgetCatalog[id].library?.description ?? widgetCatalog[id].subtitle

export const defaultLayout: WidgetId[][] = [
  ['observed-threats', 'threats-trend', 'mitre'],
  ['cases-by-status', 'cases-aging', 'mttr'],
  ['monitored-assets', 'assets-no-telemetry', 'assets-by-type'],
  ['logs-ingested', 'logs-trend', 'analyzed-logs'],
  ['top-software', 'top-vulns', 'top-assets'],
]

/* ---------- widget data ---------- */

export interface Segment {
  key: string
  label: string
  value: number
  color: string
  display?: string
}

export type WidgetData =
  | { kind: 'severity-stat'; total: number; unit: string; delta: number; rows: { level: Severity; value: number }[] }
  | { kind: 'line'; labels: string[]; series: number[]; previous: number[]; max: number }
  | { kind: 'bar-list'; rows: { label: string; value: number; to?: string }[] }
  | { kind: 'donut'; total: string; unit: string; segments: Segment[] }
  | { kind: 'stacked-column'; labels: string[]; keys: Segment[]; values: number[][]; max: number; unit?: string }
  | { kind: 'mttr'; overall: string; delta: number; rows: { level: Severity; value: string }[] }
  | { kind: 'stat'; value: number; unit: string; delta: number }
  | { kind: 'meter'; segments: Segment[] }

const sev = (k: string) => `var(--severity-${k}-solid)`

export const widgetData: Partial<Record<WidgetId, WidgetData>> = {
  'observed-threats': {
    kind: 'severity-stat',
    total: 124,
    unit: 'Threats',
    delta: 5.14,
    rows: [
      { level: 'critical', value: 14 },
      { level: 'high', value: 23 },
      { level: 'medium', value: 41 },
      { level: 'low', value: 50 },
    ],
  },
  'threats-trend': {
    kind: 'line',
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    series: [45, 38, 55, 50, 62, 58, 70, 52, 64, 75, 68, 80, 72],
    previous: [50, 53, 48, 50, 52, 48, 50, 53, 50, 47, 51, 49, 50],
    max: 100,
  },
  mitre: {
    kind: 'bar-list',
    rows: [
      { label: 'Credential Access', value: 1502 },
      { label: 'Initial Access', value: 1180 },
      { label: 'Execution', value: 921 },
      { label: 'Privilege Escalation', value: 640 },
      { label: 'Defense Evasion', value: 388 },
      { label: 'Command & Control', value: 214 },
    ],
  },
  'cases-by-status': {
    kind: 'donut',
    total: '124',
    unit: 'Cases',
    segments: [
      { key: 'open', label: 'Open', value: 50, color: 'var(--chart-1)' },
      { key: 'progress', label: 'In progress', value: 41, color: 'var(--chart-2)' },
      { key: 'hold', label: 'On hold', value: 23, color: 'var(--chart-3)' },
      { key: 'closed', label: 'Closed', value: 10, color: 'var(--chart-4)' },
    ],
  },
  'cases-aging': {
    kind: 'stacked-column',
    labels: ['0–12 h', '12–24 h', '1–2 d', '2–7 d', '8–30 d', '31–90 d', '90+ d'],
    keys: [
      { key: 'low', label: 'Low', value: 0, color: sev('low') },
      { key: 'medium', label: 'Medium', value: 0, color: sev('medium') },
      { key: 'high', label: 'High', value: 0, color: sev('high') },
      { key: 'critical', label: 'Critical', value: 0, color: sev('critical') },
    ],
    values: [
      [11, 9, 6, 4],
      [9, 7, 9, 5],
      [13, 9, 4, 2],
      [4, 7, 7, 8],
      [11, 11, 4, 4],
      [7, 5, 7, 9],
      [2, 4, 9, 13],
    ],
    max: 40,
  },
  mttr: {
    kind: 'mttr',
    overall: '1d 2h',
    delta: 5.14,
    rows: [
      { level: 'critical', value: '3h 10m' },
      { level: 'high', value: '9h 45m' },
      { level: 'medium', value: '1d 2h' },
      { level: 'low', value: '2d 6h' },
    ],
  },
  'monitored-assets': { kind: 'stat', value: 8124, unit: 'Assets', delta: 5.14 },
  'assets-no-telemetry': {
    kind: 'meter',
    segments: [
      { key: 'db', label: 'Database', value: 6, color: 'var(--chart-1)' },
      { key: 'web', label: 'Web server', value: 5, color: 'var(--chart-2)' },
      { key: 'win', label: 'Windows server', value: 7, color: 'var(--chart-3)' },
      { key: 'linux', label: 'Linux server', value: 3, color: 'var(--chart-4)' },
    ],
  },
  'assets-by-type': {
    kind: 'donut',
    total: '7,525',
    unit: 'Assets',
    segments: [
      { key: 'db', label: 'Database', value: 3140, color: 'var(--chart-1)' },
      { key: 'web', label: 'Web server', value: 2400, color: 'var(--chart-2)' },
      { key: 'linux', label: 'Linux server', value: 1200, color: 'var(--chart-3)' },
      { key: 'win', label: 'Windows server', value: 785, color: 'var(--chart-4)' },
    ],
  },
  'logs-ingested': { kind: 'stat', value: 8124, unit: 'TB', delta: 5.14 },
  'logs-trend': {
    kind: 'stacked-column',
    labels: ['01 Oct', '02 Oct', '03 Oct', '04 Oct', '05 Oct', '06 Oct', '07 Oct'],
    keys: [
      { key: 'identity', label: 'Identity logs', value: 0, color: 'var(--chart-4)' },
      { key: 'cloud', label: 'Cloud logs', value: 0, color: 'var(--chart-3)' },
      { key: 'endpoint', label: 'Endpoint logs', value: 0, color: 'var(--chart-2)' },
      { key: 'network', label: 'Network logs', value: 0, color: 'var(--chart-1)' },
    ],
    values: [
      [11, 9, 6, 4],
      [9, 7, 9, 5],
      [13, 9, 4, 2],
      [4, 7, 7, 8],
      [11, 11, 4, 4],
      [7, 5, 7, 9],
      [2, 4, 9, 13],
    ],
    max: 40,
    unit: 'GB',
  },
  'analyzed-logs': {
    kind: 'donut',
    total: '1.5 TB',
    unit: 'Network logs',
    segments: [
      { key: 'network', label: 'Network logs', value: 0.6, color: 'var(--chart-1)', display: '0.6 TB' },
      { key: 'endpoint', label: 'Endpoint logs', value: 0.4, color: 'var(--chart-2)', display: '0.4 TB' },
      { key: 'cloud', label: 'Cloud logs', value: 0.3, color: 'var(--chart-3)', display: '0.3 TB' },
      { key: 'identity', label: 'Identity logs', value: 0.2, color: 'var(--chart-4)', display: '0.2 TB' },
    ],
  },
  'top-software': {
    kind: 'bar-list',
    rows: [
      { label: 'Google Chrome', value: 50 },
      { label: 'Microsoft Office', value: 48 },
      { label: 'Adobe Acrobat', value: 41 },
      { label: 'Zoom', value: 33 },
      { label: 'Slack', value: 27 },
      { label: 'WhatsApp', value: 19 },
    ],
  },
  'top-vulns': {
    kind: 'bar-list',
    rows: [
      { label: 'CVE-2024-3400', value: 57 },
      { label: 'CVE-2024-21762', value: 44 },
      { label: 'CVE-2023-46805', value: 38 },
      { label: 'CVE-2023-4966', value: 29 },
      { label: 'CVE-2024-1709', value: 21 },
      { label: 'CVE-2022-41040', value: 15 },
    ],
  },
  'top-assets': {
    kind: 'bar-list',
    rows: [
      { label: 'SRV-DC-01', value: 24 },
      { label: 'FIN-WS-042', value: 19 },
      { label: 'DB-PROD-03', value: 17 },
      { label: 'FW-EDGE-02', value: 14 },
      { label: 'WEB-APP-07', value: 11 },
      { label: 'HR-LT-118', value: 8 },
    ],
  },
}

Object.assign(widgetData, {
  'total-assets': { kind: 'stat', value: 8124, unit: 'Assets', delta: 5.14 },
  'asset-list': widgetData['top-assets'],
  'active-threats': { kind: 'stat', value: 124, unit: 'Threats', delta: 5.14 },
  'threats-by-severity': widgetData['observed-threats'],
  'open-cases': { kind: 'stat', value: 91, unit: 'Cases', delta: -3.2 },
  'failed-logins-country': {
    kind: 'bar-list',
    rows: [
      { label: 'Russia', value: 1502 },
      { label: 'China', value: 1180 },
      { label: 'Iran', value: 921 },
      { label: 'Brazil', value: 640 },
      { label: 'Nigeria', value: 388 },
      { label: 'Romania', value: 214 },
    ],
  },
  'failed-logins-time': {
    kind: 'line',
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
    series: [45, 38, 55, 50, 62, 58, 70, 52, 64, 75, 68, 80, 72],
    previous: [50, 53, 48, 50, 52, 48, 50, 53, 50, 47, 51, 49, 50],
    max: 100,
  },
  'risky-users': {
    kind: 'bar-list',
    rows: [
      { label: 'j.alharbi', value: 92 },
      { label: 'o.haddad', value: 81 },
      { label: 'svc-backup', value: 77 },
      { label: 'l.alamri', value: 64 },
      { label: 'm.kamal', value: 52 },
      { label: 'n.saleh', value: 41 },
    ],
  },
  'suspicious-ip': {
    kind: 'stacked-column',
    labels: ['Critical', 'High', 'Medium', 'Low'],
    keys: [
      { key: 'blocked', label: 'Blocked', value: 0, color: 'var(--chart-1)' },
      { key: 'allowed', label: 'Allowed', value: 0, color: 'var(--chart-3)' },
    ],
    values: [
      [2, 3],
      [5, 9],
      [12, 22],
      [36, 14],
    ],
    max: 60,
  },
} satisfies Partial<Record<WidgetId, WidgetData>>)
export const allWidgetData = widgetData as unknown as Record<WidgetId, WidgetData>

export const dashboardCounters = { newThreats: 25, newCases: 25 }

/* ---------- threats list (Observed threats › drill-in, 227:18258) ---------- */

export interface ThreatRow {
  id: string
  title: string
  detected: string
  severity: Severity
  ai: boolean
  host: string
}

const titles: [string, string, boolean][] = [
  ['Brute-force SSH logins on SRV-DC-01', 'SRV-DC-01', true],
  ['Suspicious PowerShell download cradle', 'FIN-WS-042', true],
  ['Malware beacon to 45.77.89.120', 'WEB-APP-07', false],
  ['LSASS memory access by rundll32', 'HR-LT-118', false],
  ['GlobalProtect exploit attempt (CVE-2024-3400)', 'FW-EDGE-02', true],
  ['Ransomware note dropped on FS-02', 'FS-02', false],
  ['Kerberoasting from 10.0.4.22', 'SRV-DC-01', true],
  ['Impossible travel · j.alharbi', 'j.alharbi', false],
  ['Mass file encryption on SHARE-01', 'SHARE-01', true],
  ['New admin added outside change window', 'AD-01', false],
  ['DNS tunnelling to rare domain', 'FIN-WS-042', true],
  ['Disabled EDR sensor on DB-PROD-03', 'DB-PROD-03', false],
]
const levels: Severity[] = ['critical', 'high', 'medium', 'low']
const counts: Record<string, number> = { critical: 14, high: 23, medium: 41, low: 18 }

export const threats: ThreatRow[] = (() => {
  const out: ThreatRow[] = []
  let n = 5202
  let minutes = 0
  for (const level of levels) {
    for (let i = 0; i < counts[level]; i++) {
      const [title, host, ai] = titles[(out.length * 5) % titles.length]
      const d = new Date(Date.UTC(2026, 10, 12, 9, 41) - minutes * 60000)
      out.push({
        id: `TH-${n}`,
        title,
        host,
        ai,
        severity: level,
        detected: `${d.getUTCDate()} Nov 2026  ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`,
      })
      n -= 3 + (out.length % 4)
      minutes += 89 + ((out.length * 37) % 240)
    }
  }
  return out
})()

/* ---------- AI Custom Dashboards (1:15489) ---------- */

export interface DashboardWidget {
  uid: string
  widget: WidgetId
  /** Overrides set in Widget settings. */
  title?: string
  viz?: Viz
  range?: '7d' | '30d' | '60d' | '90d'
}

export interface CustomDashboard {
  id: string
  name: string
  description: string
  /** 'you' or the owner's name (shared, read-only). */
  owner: string
  widgets: DashboardWidget[]
  isDefault: boolean
  archived: boolean
  updated: string
  createdByAi?: boolean
}

export const DASHBOARD_LIMIT = 10

const w = (widget: WidgetId, i: number): DashboardWidget => ({ uid: `${widget}-${i}`, widget })

export const seedDashboards: CustomDashboard[] = [
  {
    id: 'executive-threat-report',
    name: 'Executive threat report',
    description: 'Weekly view of threats, cases and exposure for leadership.',
    owner: 'you',
    widgets: (['observed-threats', 'threats-trend', 'mitre', 'mttr'] as WidgetId[]).map(w),
    isDefault: false,
    archived: false,
    updated: 'Updated 2 h ago',
  },
  {
    id: 'soc-daily-operations',
    name: 'SOC daily operations',
    description: 'Open cases, aging and active threats for the shift lead.',
    owner: 'you',
    widgets: (['open-cases', 'active-threats', 'cases-aging', 'cases-by-status', 'threats-trend'] as WidgetId[]).map(w),
    isDefault: false,
    archived: false,
    updated: 'Updated yesterday',
  },
  {
    id: 'identity-access-risk',
    name: 'Identity & access risk',
    description: 'Failed sign-ins, risky users and suspicious IPs.',
    owner: 'you',
    widgets: (['failed-logins-country', 'risky-users', 'failed-logins-time', 'suspicious-ip'] as WidgetId[]).map(w),
    isDefault: false,
    archived: false,
    updated: 'Updated 3 days ago',
    createdByAi: true,
  },
  {
    id: 'executive-summary',
    name: 'Executive summary',
    description: 'Shared by Mohammed K. — read-only.',
    owner: 'Mohammed K.',
    widgets: (['observed-threats', 'cases-by-status', 'assets-by-type', 'top-vulns'] as WidgetId[]).map(w),
    isDefault: false,
    archived: false,
    updated: 'Updated last week',
  },
]

/** Prompt → widgets Cognna AI picks (mock). Order = order on the canvas. */
export const aiDashboardRecipes: { match: RegExp; name: string; widgets: WidgetId[] }[] = [
  { match: /login|risky user|identity|sign-?in/i, name: 'Failed logins & risky users', widgets: ['failed-logins-country', 'failed-logins-time', 'threats-by-severity', 'suspicious-ip'] },
  { match: /suspicious ip|\bip\b|network/i, name: 'Suspicious IP activity', widgets: ['suspicious-ip', 'failed-logins-country', 'top-assets'] },
  { match: /executive|threat|mitre/i, name: 'Threat overview', widgets: ['observed-threats', 'threats-trend', 'mitre', 'mttr'] },
  { match: /case|soc|mttr|incident/i, name: 'Case operations', widgets: ['open-cases', 'cases-by-status', 'cases-aging', 'mttr'] },
  { match: /asset|inventory|software|vulnerab|cve/i, name: 'Asset exposure', widgets: ['total-assets', 'assets-by-type', 'top-vulns', 'asset-list'] },
  { match: /log|telemetry|ingest/i, name: 'Telemetry health', widgets: ['logs-ingested', 'logs-trend', 'analyzed-logs', 'assets-no-telemetry'] },
]

export const aiPromptSuggestions = ['Failed logins by country', 'Top risky users today', 'Suspicious IP activity']
