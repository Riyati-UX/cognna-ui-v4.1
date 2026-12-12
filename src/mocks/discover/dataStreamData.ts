/** Dummy data for Discover › Data Stream (fictional tenants; vendor names are product integrations). */
export type StreamStatus = 'Connected' | 'Warning' | 'Initializing' | 'Disconnected' | 'Waiting'
export type StreamIssue = 'configuration' | 'internal'

export interface StreamRow {
  id: string
  dataSource: string
  type: string
  source: string
  integration: string
  category: string
  rawDataGb: number
  lastInserted: string
  /** Events per interval, oldest first (Activity sparkline). */
  activity: number[]
  status: StreamStatus
  issue?: StreamIssue
  tags: string[]
  /** Settings › Integrations connector to fix a failing source. */
  integrationId: string
}

export interface StreamKpi {
  id: 'total' | 'active' | 'errors' | 'ingested'
  label: string
  value: string
  delta: number
  trend: number[]
}

const now = Date.now()
const ago = (min: number) => new Date(now - min * 60_000).toISOString()
const wave = (seed: number, n = 14) => Array.from({ length: n }, (_, i) => 50 + Math.sin(i * 0.9 + seed) * 12 + i * 1.6 + ((i * seed) % 5))

type Base = Omit<StreamRow, 'id' | 'lastInserted' | 'activity' | 'rawDataGb'>
const base: Base[] = [
  { dataSource: 'AWS', type: 'SaaS', source: 'GCP Audit Logs', integration: 'Windows Event Logs', category: 'Security', status: 'Connected', tags: ['Production', 'Windows', 'EU', 'Tier 1'], integrationId: 'aws' },
  { dataSource: 'GCP', type: 'Logs', source: 'Windows Event Logs', integration: 'GCP Audit', category: 'Cloud Logs', status: 'Warning', tags: ['Critical', 'Cloud', 'Audit', 'Tier 1'], integrationId: 'gcp' },
  { dataSource: 'ZScaler', type: 'Events', source: 'AWS Config', integration: 'AWS Config', category: 'Network', status: 'Initializing', tags: ['Testing', 'Proxy', 'Web', 'EU'], integrationId: 'zscaler' },
  { dataSource: 'Okta', type: 'Metrics', source: 'VPC Flow Logs', integration: 'AWS VPC Flow Logs', category: 'Identity', status: 'Connected', tags: ['First logs', 'SSO', 'Identity', 'Tier 2'], integrationId: 'okta' },
  { dataSource: 'Azure', type: 'Logs', source: 'Web Logs', integration: 'ZScaler Internet Access', category: 'Cloud Logs', status: 'Initializing', tags: ['Dashboards', 'Web', 'Cloud', 'Tier 2'], integrationId: 'azure' },
  { dataSource: 'AWS', type: 'SaaS', source: 'CloudTrail Logs', integration: 'AWS CloudTrail', category: 'Network', status: 'Disconnected', issue: 'configuration', tags: [], integrationId: 'aws' },
  { dataSource: 'AWS', type: 'SaaS', source: 'GCP Audit Logs', integration: 'Windows Event Logs', category: 'Security', status: 'Connected', tags: ['Production', 'Windows', 'US', 'Tier 1'], integrationId: 'aws' },
  { dataSource: 'GCP', type: 'Logs', source: 'Windows Event Logs', integration: 'GCP Audit', category: 'Cloud Logs', status: 'Warning', tags: ['Critical', 'Cloud', 'Audit', 'Tier 3'], integrationId: 'gcp' },
  { dataSource: 'Azure', type: 'Events', source: 'Entra ID Sign-ins', integration: 'Microsoft Entra ID', category: 'Identity', status: 'Waiting', issue: 'internal', tags: ['Identity'], integrationId: 'azure' },
  { dataSource: 'Okta', type: 'Logs', source: 'System Log', integration: 'Okta System Log', category: 'Identity', status: 'Connected', tags: ['Production', 'SSO'], integrationId: 'okta' },
  { dataSource: 'ZScaler', type: 'Logs', source: 'Web Logs', integration: 'ZScaler Internet Access', category: 'Network', status: 'Connected', tags: ['Web'], integrationId: 'zscaler' },
  { dataSource: 'GCP', type: 'Metrics', source: 'VPC Flow Logs', integration: 'GCP VPC Flow Logs', category: 'Network', status: 'Disconnected', issue: 'configuration', tags: ['Testing'], integrationId: 'gcp' },
]

const minutes = [11, 120, 180, 300, 420, 430, 2880, 4320]

export const seedStreams: StreamRow[] = Array.from({ length: 20 }, (_, i) => {
  const b = base[i % base.length]
  const status: StreamStatus = i >= base.length && b.issue ? 'Connected' : b.status
  return {
    ...b,
    status,
    issue: status === 'Connected' ? undefined : b.issue,
    id: `ds-${String(i + 1).padStart(3, '0')}`,
    lastInserted: ago(minutes[i % 8] + Math.floor(i / 8) * 1500),
    activity: wave(i + 1),
    rawDataGb: Math.round((0.4 + ((i * 37) % 30) / 10) * 100) / 100,
  }
})

export const streamKpis: StreamKpi[] = [
  { id: 'total', label: 'Total Data Flows', value: '224', delta: 5.14, trend: wave(2, 18) },
  { id: 'active', label: 'Active Flows', value: '224', delta: 5.14, trend: wave(3, 18) },
  { id: 'errors', label: 'Error Flows', value: '208', delta: -5.14, trend: wave(4, 18) },
  { id: 'ingested', label: 'Total Ingested Data', value: '3.6 GB', delta: 5.14, trend: wave(5, 18) },
]

export const streamTagPool = ['Production', 'Critical', 'Testing', 'First logs', 'Dashboards', 'Identity', 'Cloud', 'Web']

export interface SavedView {
  id: string
  name: string
  /** Visible column keys. */
  columns: string[]
}

export const streamColumns = [
  { key: 'dataSource', label: 'Data Source' },
  { key: 'type', label: 'Data Type' },
  { key: 'source', label: 'Source' },
  { key: 'integration', label: 'Integration' },
  { key: 'category', label: 'Category' },
  { key: 'raw', label: 'Raw Data' },
  { key: 'lastInserted', label: 'Last Inserted' },
  { key: 'activity', label: 'Activity' },
  { key: 'status', label: 'Status' },
  { key: 'tags', label: 'Tags' },
]

export const seedViews: SavedView[] = [
  { id: 'default', name: 'Default view', columns: streamColumns.map((c) => c.key) },
  { id: 'view-1', name: 'Custom view 01', columns: ['dataSource', 'type', 'raw', 'lastInserted', 'status'] },
]
