/** Dummy data for Settings › API Access. Fictional people and orgs only. */

export type ApiPlan = 'starter' | 'advanced' | 'business' | 'enterprise'
export type KeyStatus = 'active' | 'expiring' | 'expired' | 'revoked' | 'deleted'

export interface ApiPermissionDef {
  id: string
  label: string
  description: string
  endpoints: string
  /** Permissions this one includes (checked + locked while this is on). */
  requires?: string[]
}
export interface ApiPermissionGroup {
  id: string
  label: string
  permissions: ApiPermissionDef[]
}

export const permissionGroups: ApiPermissionGroup[] = [
  {
    id: 'alerts',
    label: 'Alerts',
    permissions: [
      { id: 'alerts:read', label: 'Read alerts', description: 'List alerts and get alert details.', endpoints: 'GET /alerts · GET /alerts/{id}' },
    ],
  },
  {
    id: 'cases',
    label: 'Cases',
    permissions: [
      { id: 'cases:read', label: 'Read cases', description: 'List cases, get case details, comments and the AI case summary.', endpoints: 'GET /cases · GET /cases/{id} · GET /cases/{id}/comments · GET /cases/{id}/summary' },
      { id: 'cases:write', label: 'Add case comments', description: 'Post analyst comments back to a case. Includes Read cases.', endpoints: 'POST /cases/{id}/comments', requires: ['cases:read'] },
    ],
  },
  {
    id: 'organizations',
    label: 'Organizations',
    permissions: [
      { id: 'organizations:read', label: 'Read organizations', description: 'List the organizations available to the authenticated MSSP organization.', endpoints: 'GET /organizations' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    permissions: [
      { id: 'reports:read', label: 'Read reports', description: 'List and download generated reports.', endpoints: 'GET /reports' },
    ],
  },
]

export interface ApiKey {
  id: string
  name: string
  description: string
  permissions: string[]
  /** ISO date */
  createdAt: string
  expiresAt: string
  lastUsed: string
  status: KeyStatus
  createdBy: string
  /** Key prefix shown in details (the secret itself is shown once). */
  prefix: string
  /** Calls in the last 7 days (per-key breakdown). */
  calls7d: number
  errors7d: number
  /** While rotating: the previous key keeps working until this date. */
  overlapUntil?: string
  /** This key is the "(previous)" key of a rotation. */
  previousOf?: string
  revokedAt?: string
  revokedBy?: string
}

const desc = {
  splunk: 'Pulls new alerts and case updates into Splunk every 5 minutes.',
  snow: 'Creates ServiceNow incidents from new cases and syncs status.',
  pbi: 'Daily export of case metrics for the SOC dashboard in Power BI.',
  xsoar: 'Runs XSOAR playbooks on new high-severity alerts.',
  sentinel: 'Forwards COGNNA alerts to the Microsoft Sentinel workspace.',
  jira: 'Opens Jira tickets for vulnerability cases.',
  qradar: 'Correlates COGNNA alerts in QRadar offenses.',
}

export const apiKeys: ApiKey[] = [
  { id: 'k1', name: 'Splunk SIEM sync', description: desc.splunk, permissions: ['alerts:read', 'cases:read'], createdAt: '2026-09-20', expiresAt: '2026-12-19', lastUsed: '2 min ago', status: 'expiring', createdBy: 'Ahmed Sami', prefix: 'cg_live_7Hk2', calls7d: 148_220, errors7d: 412 },
  { id: 'k2', name: 'ServiceNow case bridge', description: desc.snow, permissions: ['alerts:read', 'cases:write'], createdAt: '2026-12-01', expiresAt: '2027-03-01', lastUsed: '5 min ago', status: 'active', createdBy: 'Lina Haddad', prefix: 'cg_live_Q9pa', calls7d: 96_410, errors7d: 1_020 },
  { id: 'k3', name: 'Power BI daily metrics', description: desc.pbi, permissions: ['alerts:read', 'cases:read', 'reports:read'], createdAt: '2026-12-05', expiresAt: '2027-03-05', lastUsed: '9 h ago', status: 'active', createdBy: 'Ahmed Sami', prefix: 'cg_live_m3Vt', calls7d: 2_140, errors7d: 3 },
  { id: 'k4', name: 'Cortex XSOAR playbooks', description: desc.xsoar, permissions: ['cases:read', 'cases:write'], createdAt: '2026-12-10', expiresAt: '2027-03-10', lastUsed: '1 min ago', status: 'active', createdBy: 'Omar Khalil', prefix: 'cg_live_Zr8w', calls7d: 71_900, errors7d: 640 },
  { id: 'k5', name: 'Cortex XSOAR playbooks (previous)', description: desc.xsoar, permissions: ['cases:read', 'cases:write'], createdAt: '2026-09-11', expiresAt: '2026-12-13', lastUsed: '3 h ago', status: 'expiring', createdBy: 'Omar Khalil', prefix: 'cg_live_bE1c', calls7d: 21_300, errors7d: 88, previousOf: 'k4', overlapUntil: '2026-12-13' },
  { id: 'k6', name: 'Microsoft Sentinel connector', description: desc.sentinel, permissions: ['alerts:read'], createdAt: '2026-12-10', expiresAt: '2027-03-10', lastUsed: 'Never', status: 'active', createdBy: 'Lina Haddad', prefix: 'cg_live_Ws4n', calls7d: 0, errors7d: 0 },
  { id: 'k7', name: 'QRadar offense enrichment', description: desc.qradar, permissions: ['alerts:read', 'cases:read'], createdAt: '2026-08-02', expiresAt: '2026-10-31', lastUsed: '41 days ago', status: 'expired', createdBy: 'Ahmed Sami', prefix: 'cg_live_Pp0d', calls7d: 0, errors7d: 0 },
  { id: 'k8', name: 'Splunk SIEM sync (old)', description: desc.splunk, permissions: ['alerts:read'], createdAt: '2026-07-14', expiresAt: '2026-10-12', lastUsed: '62 days ago', status: 'revoked', createdBy: 'Ahmed Sami', prefix: 'cg_live_Ty6k', calls7d: 0, errors7d: 0, revokedAt: '2026-10-01', revokedBy: 'Lina Haddad' },
  { id: 'k9', name: 'Jira vulnerability tickets', description: desc.jira, permissions: ['cases:read', 'cases:write'], createdAt: '2026-06-01', expiresAt: '2026-08-30', lastUsed: '104 days ago', status: 'expired', createdBy: 'Omar Khalil', prefix: 'cg_live_Jr2u', calls7d: 0, errors7d: 0 },
  { id: 'k10', name: 'Staging test key', description: 'Temporary key for the integration staging tenant.', permissions: ['alerts:read', 'cases:read', 'cases:write'], createdAt: '2026-11-02', expiresAt: '2027-01-31', lastUsed: '20 days ago', status: 'revoked', createdBy: 'Sara Nasser', prefix: 'cg_live_Ks5e', calls7d: 0, errors7d: 0, revokedAt: '2026-11-21', revokedBy: 'Ahmed Sami' },
  { id: 'k11', name: 'Power BI test', description: desc.pbi, permissions: ['reports:read'], createdAt: '2026-05-10', expiresAt: '2026-08-08', lastUsed: '125 days ago', status: 'expired', createdBy: 'Sara Nasser', prefix: 'cg_live_Gh7y', calls7d: 0, errors7d: 0 },
  { id: 'k12', name: 'Legacy SOAR bridge', description: 'Old SOAR connector, replaced by XSOAR playbooks.', permissions: ['alerts:read', 'cases:write'], createdAt: '2026-03-02', expiresAt: '2026-05-31', lastUsed: '194 days ago', status: 'deleted', createdBy: 'Omar Khalil', prefix: 'cg_live_Lx1a', calls7d: 0, errors7d: 0 },
  { id: 'k13', name: 'Pilot SIEM export', description: 'Pilot export for the SIEM evaluation.', permissions: ['alerts:read'], createdAt: '2026-02-11', expiresAt: '2026-05-12', lastUsed: '213 days ago', status: 'deleted', createdBy: 'Ahmed Sami', prefix: 'cg_live_Pv3s', calls7d: 0, errors7d: 0 },
  { id: 'k14', name: 'Ticketing sandbox', description: 'Sandbox key for ticketing tests.', permissions: ['cases:read'], createdAt: '2026-01-20', expiresAt: '2026-04-20', lastUsed: '235 days ago', status: 'deleted', createdBy: 'Sara Nasser', prefix: 'cg_live_Ts9b', calls7d: 0, errors7d: 0 },
  { id: 'k15', name: 'BI warehouse loader', description: 'Nightly load into the data warehouse.', permissions: ['reports:read'], createdAt: '2025-12-15', expiresAt: '2026-03-15', lastUsed: '271 days ago', status: 'deleted', createdBy: 'Lina Haddad', prefix: 'cg_live_Bw4q', calls7d: 0, errors7d: 0 },
]

/** Extra active keys for the "over key limit (27 keys)" state. */
export function manyKeys(n: number): ApiKey[] {
  const tools = ['Splunk', 'QRadar', 'Sentinel', 'XSOAR', 'ServiceNow', 'Jira', 'Power BI', 'Tableau', 'Elastic']
  return Array.from({ length: n }, (_, i) => ({
    id: `m${i}`,
    name: `${tools[i % tools.length]} connector ${Math.floor(i / tools.length) + 1}`,
    description: 'Imported from the previous plan.',
    permissions: i % 2 ? ['alerts:read', 'cases:read'] : ['alerts:read'],
    createdAt: '2026-11-0' + ((i % 9) + 1),
    expiresAt: '2027-02-0' + ((i % 9) + 1),
    lastUsed: `${(i % 12) + 1} h ago`,
    status: 'active' as const,
    createdBy: 'Ahmed Sami',
    prefix: `cg_live_${(1000 + i * 37).toString(36)}`,
    calls7d: 1200 + i * 310,
    errors7d: i * 3,
  }))
}

export interface PlanInfo {
  id: ApiPlan
  label: string
  /** null = no limit shown */
  keyLimit: number
  monthlyQuota: number
  rateLimit: number
  mcp: boolean
}

export const plans: Record<ApiPlan, PlanInfo> = {
  starter: { id: 'starter', label: 'Starter', keyLimit: 0, monthlyQuota: 0, rateLimit: 0, mcp: false },
  advanced: { id: 'advanced', label: 'Advanced', keyLimit: 10, monthlyQuota: 250_000, rateLimit: 600, mcp: false },
  business: { id: 'business', label: 'Business', keyLimit: 3, monthlyQuota: 100_000, rateLimit: 300, mcp: false },
  enterprise: { id: 'enterprise', label: 'Enterprise', keyLimit: 50, monthlyQuota: 2_000_000, rateLimit: 3000, mcp: true },
}

export interface ApiActivity {
  id: string
  /** ISO datetime (AST) */
  at: string
  user: string
  action: 'Created' | 'Rotated' | 'Edited' | 'Revoked' | 'Expired' | 'Deleted'
  key: string
  details: string
}

export const activity: ApiActivity[] = [
  { id: 'a1', at: '2026-12-10T09:58:00', user: 'lina.haddad@northwind-sec.example', action: 'Created', key: 'Microsoft Sentinel connector', details: 'Permissions: alerts:read · expires 10 Mar 2027' },
  { id: 'a2', at: '2026-12-10T09:40:00', user: 'omar.khalil@northwind-sec.example', action: 'Rotated', key: 'Cortex XSOAR playbooks', details: 'Previous key works until 13 Dec 2026' },
  { id: 'a3', at: '2026-12-09T16:12:00', user: 'ahmed.sami@northwind-sec.example', action: 'Edited', key: 'ServiceNow case bridge', details: 'Permissions: alerts:read, cases:write' },
  { id: 'a4', at: '2026-12-09T11:03:00', user: 'ahmed.sami@northwind-sec.example', action: 'Revoked', key: 'Staging test key', details: 'Revoked manually' },
  { id: 'a5', at: '2026-12-08T08:00:00', user: 'System', action: 'Expired', key: 'QRadar offense enrichment', details: 'Expired after 90 days' },
  { id: 'a6', at: '2026-12-07T14:22:00', user: 'sara.nasser@northwind-sec.example', action: 'Deleted', key: 'Ticketing sandbox', details: 'Soft-deleted expired key' },
  { id: 'a7', at: '2026-12-05T10:15:00', user: 'ahmed.sami@northwind-sec.example', action: 'Created', key: 'Power BI daily metrics', details: 'Permissions: alerts:read, cases:read, reports:read' },
  { id: 'a8', at: '2026-12-01T13:30:00', user: 'lina.haddad@northwind-sec.example', action: 'Created', key: 'ServiceNow case bridge', details: 'Permissions: alerts:read, cases:write · expires 1 Mar 2027' },
  { id: 'a9', at: '2026-11-21T09:02:00', user: 'ahmed.sami@northwind-sec.example', action: 'Revoked', key: 'Staging test key', details: 'Revoked manually' },
  { id: 'a10', at: '2026-09-20T15:44:00', user: 'ahmed.sami@northwind-sec.example', action: 'Created', key: 'Splunk SIEM sync', details: 'Permissions: alerts:read, cases:read · expires 19 Dec 2026' },
  { id: 'a11', at: '2026-10-31T08:00:00', user: 'System', action: 'Expired', key: 'QRadar offense enrichment', details: 'Expired after 90 days' },
  { id: 'a12', at: '2026-10-01T12:10:00', user: 'lina.haddad@northwind-sec.example', action: 'Revoked', key: 'Splunk SIEM sync (old)', details: 'Revoked manually' },
]

export interface ApiLog {
  id: string
  at: string
  key: string
  request: string
  status: number
  latencyMs: number
  requestId: string
}

const endpoints = ['GET /v1/alerts', 'GET /v1/cases', 'POST /v1/cases/{id}/comments', 'GET /v1/alerts', 'GET /v1/cases', 'GET /v1/cases/{id}/summary', 'GET /v1/reports']
const statuses = [200, 401, 201, 429, 200, 200, 200, 403, 200, 500, 200, 200, 429, 200]
const logKeys = ['Splunk SIEM sync', 'Unknown key', 'Cortex XSOAR playbooks', 'Splunk SIEM sync', 'Power BI daily metrics', 'ServiceNow case bridge', 'Cortex XSOAR playbooks (previous)']
export const logs: ApiLog[] = Array.from({ length: 40 }, (_, i) => {
  const m = 59 - ((i * 7) % 60)
  const h = 23 - Math.floor(i / 2)
  return {
    id: `l${i}`,
    at: `2026-12-11T${String(Math.max(0, h)).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
    key: logKeys[i % logKeys.length],
    request: endpoints[i % endpoints.length],
    status: statuses[i % statuses.length],
    latencyMs: statuses[i % statuses.length] === 429 ? 4 : statuses[i % statuses.length] === 401 ? 12 : 80 + ((i * 53) % 160),
    requestId: `req_${(0x5f3a91 + i * 7919).toString(36)}${'kQmTpNwcJgZ'[i % 11]}`,
  }
})

export interface ApiUsage {
  requests: number
  requestsDelta: number
  errorRate: number
  p50: number
  rateLimited: number
  quotaUsed: number
  quotaTotal: number
  resetsOn: string
  /** Daily requests, last 7 days */
  days: string[]
  daily: { success: number; client: number; server: number }[]
  /** Calls by endpoint, last 7 days */
  endpoints: { label: string; value: number }[]
}

export const usage: ApiUsage = {
  requests: 357_000,
  requestsDelta: 12,
  errorRate: 0.69,
  p50: 142,
  rateLimited: 312,
  quotaUsed: 142_000,
  quotaTotal: 250_000,
  resetsOn: '1 Mar 2027',
  days: ['5 Dec', '6 Dec', '7 Dec', '8 Dec', '9 Dec', '10 Dec', '11 Dec'],
  daily: [
    { success: 44_100, client: 380, server: 40 },
    { success: 39_800, client: 290, server: 20 },
    { success: 31_200, client: 210, server: 10 },
    { success: 52_600, client: 510, server: 90 },
    { success: 58_900, client: 470, server: 60 },
    { success: 61_300, client: 520, server: 30 },
    { success: 66_400, client: 600, server: 70 },
  ],
  endpoints: [
    { label: 'GET /alerts', value: 214_000 },
    { label: 'GET /cases', value: 78_000 },
    { label: 'POST /cases/{id}/comments', value: 36_000 },
    { label: 'GET /cases/{id}/summary', value: 21_000 },
    { label: 'GET /organizations', value: 8_000 },
    { label: 'Other endpoints', value: 214 },
  ],
}
