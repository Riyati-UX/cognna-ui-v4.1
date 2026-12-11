/**
 * Dummy data for View Organization › tabs (Org. clients, Assets list, Integrations, Consumption,
 * MarketPlace) and Edit Organization › Sensors. Deterministic per organization id; one in-memory
 * store per org so mutations survive tab switches.
 */

export const today = () => {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

// ---------- Org. clients ----------
export interface OrgClient {
  id: string
  name: string
  sector: string
  addedBy: string
  agents: number
  expiry: string
}

const clientNames = [
  'Najd Logistics',
  'Gulf Retail Group',
  'Red Sea Hospitality',
  'Tihama Water Services',
  'Qassim Agritech',
  'Hijaz Medical Center',
]
const clientSectors = ['Finance, Academia', 'Retail', 'Hospitality, Tourism', 'Utilities', 'Agriculture', 'Healthcare']

// ---------- Assets ----------
export type AssetRisk = 'low' | 'medium' | 'high' | 'critical'
export type AssetStatus = 'Active' | 'Quarantined' | 'Inactive'
export interface OrgAsset {
  id: string
  hostName: string
  os: string
  osKind: 'windows' | 'mac' | 'linux'
  risk: AssetRisk
  privateIp: string
  publicIp?: string
  mac: string
  department: string
  tags: string[]
  type: string
  monitor: 'Protected' | 'Unprotected'
  status: AssetStatus
  coverage: number // of 4
  deleted: boolean
}

export const assetDepartments = ['Fintech', 'Marketing', 'Sales', 'IT', 'DEV', 'Growth', 'Finance', 'HR']
export const assetTypes = ['Workstation', 'Database', 'Switch', 'EDR', 'Server', 'Router']
export const assetTags = ['Tag 01', 'Critical', 'PCI', 'Remote', 'VIP', 'Lab']

const hosts = [
  ['WINSERVER91', 'Windows 11 Pro', 'windows'],
  ['PROD-DB-03', 'Mackentosh 3.2', 'mac'],
  ['DEV-TEST-12', 'Windows 11 Pro', 'windows'],
  ['NET-SW-07', 'Linux 2023', 'linux'],
  ['QUARANTINE-PC-01', 'Linux 2023', 'linux'],
  ['elastic-agent-nrspc', 'Windows 11 Pro', 'windows'],
  ['WINSERVER92', 'Ubuntu 22.04 LTS', 'linux'],
  ['PROD-DB-04', 'Windows 11 Pro', 'windows'],
  ['HR-LAPTOP-21', 'macOS 14 Sonoma', 'mac'],
  ['FIN-WS-118', 'Windows 10 Enterprise', 'windows'],
  ['K8S-NODE-02', 'Ubuntu 22.04 LTS', 'linux'],
  ['MKT-LAPTOP-07', 'macOS 13 Ventura', 'mac'],
] as const

// ---------- Integrations ----------
export type IntegrationStatus = 'Active' | 'Inactive' | 'Requested'
export interface OrgIntegration {
  id: string
  name: string
  requestedAt: string
  activatedAt?: string
  status: IntegrationStatus
}
const integrationNames = [
  'Microsoft Defender',
  'CrowdStrike Falcon',
  'Okta',
  'AWS CloudTrail',
  'Google Workspace',
  'Palo Alto Firewall',
  'Fortinet FortiGate',
  'Microsoft 365',
  'Azure AD',
  'Cisco Umbrella',
  'Jira Service Management',
  'Slack',
]

// ---------- Consumption ----------
export interface OrgAddOn {
  id: string
  feature: string
  value: number
  outOf: number
  lastUpdate: string
}
const addOnNames = ['Agents', 'Users', 'Log ingestion (GB/day)', 'Data retention (days)', 'Threat hunting hours', 'Vulnerability scans', 'Dashboards']

// ---------- MarketPlace ----------
export type OfferStatus = 'Active' | 'Requested' | 'Pending' | 'Inactive' | 'Completed' | 'New version'
export interface OfferVersion {
  id: string
  name: string
  activatedAt?: string
  status: Exclude<OfferStatus, 'New version'>
  file?: string
}
export interface OrgOffer {
  id: string
  name: string
  requestedBy: { name: string; email: string }
  requestedAt: string
  activatedAt?: string
  status: OfferStatus
  file?: string
  versions?: OfferVersion[]
}

// ---------- Sensors ----------
export type SensorKind = 'detect' | 'respond' | 'kubernetes' | 'windows' | 'linux'
export interface OrgSensor {
  kind: SensorKind
  enabled: boolean
  token?: string
  description?: string
  file?: string
  secret?: string
  configuration?: string
  nodeConfig?: string
  clusterConfig?: string
}

const people = [
  { name: 'Ahmed Sami', email: 'ahmed.sami@domain.com' },
  { name: 'Mohammed Rami', email: 'mohammed@domain.com' },
  { name: 'Sara Aymen', email: 'sara@domain.com' },
  { name: 'Lina Haddad', email: 'lina@domain.com' },
]

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const date = (i: number) => `${String(((i * 7) % 27) + 1).padStart(2, '0')}.${String((i % 12) + 1).padStart(2, '0')}.2025`

export interface OrgTabsStore {
  clients: OrgClient[]
  assets: OrgAsset[]
  integrations: OrgIntegration[]
  addOns: OrgAddOn[]
  offers: OrgOffer[]
  sensors: OrgSensor[]
}

export function seedOrg(orgId: string): OrgTabsStore {
  const h = hash(orgId)
  const clients = clientNames.slice(0, 4 + (h % 3)).map((name, i) => ({
    id: `${orgId}-c${i + 1}`,
    name,
    sector: clientSectors[i],
    addedBy: i % 2 ? 'Ahmed Sami' : 'Super user',
    agents: 8 + ((h + i * 5) % 40),
    expiry: date(i + 3),
  }))

  const risks: AssetRisk[] = ['low', 'medium', 'high', 'low', 'medium', 'high', 'medium', 'low']
  const statuses: AssetStatus[] = ['Active', 'Quarantined', 'Inactive', 'Quarantined', 'Active', 'Inactive', 'Active', 'Active']
  const coverage = [4, 1, 4, 1, 2, 3, 0, 4]
  const assets: OrgAsset[] = Array.from({ length: 22 }, (_, i) => {
    const [hostName, os, osKind] = hosts[i % hosts.length]
    return {
      id: `${orgId}-a${i + 1}`,
      hostName: i < hosts.length ? hostName : `${hostName}-${i}`,
      os,
      osKind,
      risk: risks[i % risks.length],
      privateIp: `192.168.${200 + (i % 3)}.${150 + i}`,
      publicIp: i % 3 === 1 ? undefined : `192.168.20.${150 + i}`,
      mac: `02:05:CC:52:${String(50 + i).padStart(2, '0')}`,
      department: i === 5 ? '' : assetDepartments[i % assetDepartments.length],
      tags: i % 4 === 3 ? ['Tag 01', 'Critical'] : ['Tag 01'],
      type: assetTypes[(i * 3) % assetTypes.length],
      monitor: i % 3 === 1 ? 'Unprotected' : 'Protected',
      status: statuses[i % statuses.length],
      coverage: coverage[i % coverage.length],
      deleted: i >= 19,
    }
  })

  const istat: IntegrationStatus[] = ['Active', 'Inactive', 'Active', 'Requested', 'Active', 'Active', 'Inactive', 'Inactive', 'Inactive', 'Requested', 'Active', 'Inactive']
  const integrations = integrationNames.map((name, i) => ({
    id: String(i + 1),
    name,
    requestedAt: date(i),
    activatedAt: istat[i] === 'Requested' ? undefined : date(i + 1),
    status: istat[i],
  }))

  const addOns = addOnNames.map((feature, i) => {
    const outOf = [16, 12, 20, 25, 32, 40, 10][i]
    return { id: String(i + 1), feature, value: Math.max(1, outOf - ((h + i * 3) % 8)), outOf, lastUpdate: date(i + 2) }
  })

  const offers: OrgOffer[] = [
    { id: '1', name: 'Audit Support', requestedBy: people[1], requestedAt: date(1), activatedAt: date(2), status: 'Active', file: 'audit-support-scope.pdf' },
    { id: '2', name: 'VAPT', requestedBy: people[1], requestedAt: date(2), status: 'Requested' },
    {
      id: '3',
      name: 'VAPT',
      requestedBy: people[1],
      requestedAt: date(3),
      status: 'New version',
      versions: [
        { id: '3.1', name: 'VAPT 1', activatedAt: date(4), status: 'Inactive', file: 'vapt-1-report.pdf' },
        { id: '3.2', name: 'VAPT 1.1', activatedAt: date(5), status: 'Pending' },
        { id: '3.3', name: 'VAPT 1.2', activatedAt: date(6), status: 'Active', file: 'vapt-1.2-report.pdf' },
      ],
    },
    { id: '4', name: 'Risk Management', requestedBy: people[1], requestedAt: date(4), activatedAt: date(5), status: 'Completed', file: 'risk-register.xlsx' },
    { id: '5', name: 'Log ingestion', requestedBy: people[0], requestedAt: date(5), status: 'Requested' },
    { id: '6', name: 'Incident Response Retainer', requestedBy: people[2], requestedAt: date(6), activatedAt: date(7), status: 'Active', file: 'ir-retainer.pdf' },
    { id: '7', name: 'Compliance Readiness', requestedBy: people[3], requestedAt: date(7), activatedAt: date(8), status: 'Inactive', file: 'compliance-gap.docx' },
  ]

  const sensors: OrgSensor[] = [
    { kind: 'detect', enabled: true, token: 'cg-detect-7f3a9c2e41b8', description: 'Production detect sensor for the HQ network.' },
    { kind: 'respond', enabled: true, file: 'cognna-respond-config.zip' },
    {
      kind: 'kubernetes',
      enabled: true,
      secret: 'k8s-5d1e9a77c0',
      nodeConfig: 'configuration=client_name-.kubernetes_node,container-platform=kubernetes-daemonset,client=client_name',
      clusterConfig: 'configuration=client_name-.kubernetes_cluster,container-platform=kubernetes-deployment,client=client_name',
    },
    { kind: 'windows', enabled: false },
    { kind: 'linux', enabled: false },
  ]

  return { clients, assets, integrations, addOns, offers, sensors }
}
