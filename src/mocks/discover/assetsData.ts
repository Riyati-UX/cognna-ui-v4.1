/**
 * Dummy data for Discover › Assets Management (ids ast-001…). Fictional hosts, people and orgs.
 * Asset class decides which capabilities count towards security coverage:
 *   endpoint / cloud → EDR, SIEM, Threat Hunting, Vulnerability Management (x/4)
 *   legacy (legacy OS server) → SIEM, Vulnerability Management (x/2)
 *   network / kubernetes → SIEM (x/1)
 */
export type Criticality = 'critical' | 'high' | 'medium' | 'low'
export type AssetStatus = 'Active' | 'Inactive' | 'Quarantined'
export type AssetClass = 'endpoint' | 'cloud' | 'legacy' | 'network' | 'kubernetes'
export type OsFamily = 'windows' | 'macos' | 'linux' | 'network' | 'container' | 'cloud'
export type CapabilityId = 'edr' | 'siem' | 'hunting' | 'vm'

export interface AgentCoverage {
  capability: CapabilityId
  status: 'enabled' | 'not_installed'
  version: string | null
  lastSeen: string | null
}

export interface Asset {
  id: string
  hostname: string
  os: string
  osName: string
  osFamily: OsFamily
  assetClass: AssetClass
  type: string
  department: string | null
  tags: string[]
  criticality: Criticality
  privateIps: string[]
  publicIp: string | null
  mac: string
  status: AssetStatus
  organization: string
  users: string[]
  firstSeen: string
  lastSeen: string
  lastLogin: string | null
  lastLoginUser: string | null
  lastSeenUser: string | null
  lastVulnScan: string | null
  vulnerabilities: number
  threatIds: string[]
  agents: AgentCoverage[]
  deleted: boolean
  deletedAt: string | null
  /** Containment is blocked by tenant policy (domain controllers, core databases…). */
  protectedTarget: boolean
  addedAt: string
}

export const capabilityMeta: Record<
  CapabilityId,
  { label: string; panelLabel: string; purpose: string; source: string; description: string }
> = {
  edr: {
    label: 'EDR',
    panelLabel: 'EDR (Protect)',
    purpose: 'Respond',
    source: 'Elastic Defend',
    description:
      'Detects and acts on threats already present on an endpoint — e.g., isolating the device or killing a malicious process.',
  },
  siem: {
    label: 'SIEM',
    panelLabel: 'SIEM (Detect)',
    purpose: 'Detect',
    source: 'Bindplane',
    description: 'Correlates signals and logs across the environment to surface potential threats in real time.',
  },
  hunting: {
    label: 'Threat Hunting',
    panelLabel: 'Threat Hunting (Investigate)',
    purpose: 'Investigate / DFIR Artifacts',
    source: 'Velociraptor',
    description: 'Scans endpoints for hidden threat patterns and collects forensic artifacts for deep investigation.',
  },
  vm: {
    label: 'Vulnerability Management',
    panelLabel: 'Vuln. Management (Mitigate)',
    purpose: 'Mitigate',
    source: 'Tenable',
    description: 'Identifies and prioritizes software flaws and misconfigurations on endpoints for remediation.',
  },
}

export const capabilitiesFor: Record<AssetClass, CapabilityId[]> = {
  endpoint: ['edr', 'siem', 'hunting', 'vm'],
  cloud: ['edr', 'siem', 'hunting', 'vm'],
  legacy: ['siem', 'vm'],
  network: ['siem'],
  kubernetes: ['siem'],
}

export const departments = ['HR', 'Finance', 'Sales', 'Marketing', 'IT', 'DEV', 'Growth', 'Fintech', 'Operations', 'Legal']
export const assetTypes = [
  'Workstation',
  'Laptop',
  'Server',
  'Database',
  'Domain controller',
  'Switch',
  'Router',
  'Firewall',
  'Kubernetes node',
  'Cloud VM',
]
export const tagCatalog = [
  'Citrix - Analytics',
  'AWS - CloudTrail',
  'Cloudflare - WAF & DDoS',
  'GCP - CloudAudit',
  'Benign',
  'Duplicate',
  'True Positive',
  'False Positive',
  'Crown jewel',
  'PCI scope',
]

const people = [
  'Mohammed Rami',
  'Sami Khaled',
  'Ahmed Aymen',
  'Khaled Aymen',
  'Lina Haddad',
  'Omar Nasser',
  'Rania Saleh',
  'Yousef Darwish',
  'Nour Faris',
  'Ahmed Sami',
  'Hala Mansour',
  'Tariq Odeh',
]

const os: Record<string, { name: string; family: OsFamily }> = {
  w11: { name: 'Windows', family: 'windows' },
  w10: { name: 'Windows', family: 'windows' },
  ws22: { name: 'Windows Server', family: 'windows' },
  ws08: { name: 'Windows Server', family: 'windows' },
  mac: { name: 'macOS', family: 'macos' },
  ubu: { name: 'Linux', family: 'linux' },
  rhel: { name: 'Linux', family: 'linux' },
  cent6: { name: 'Linux', family: 'linux' },
  ios: { name: 'Cisco IOS', family: 'network' },
  panos: { name: 'PAN-OS', family: 'network' },
  k8s: { name: 'Kubernetes', family: 'container' },
  aws: { name: 'Amazon Linux', family: 'cloud' },
}
const osVariant: Record<keyof typeof os, string> = {
  w11: 'Windows 11 Pro',
  w10: 'Windows 10 Enterprise',
  ws22: 'Windows Server 2022',
  ws08: 'Windows Server 2008 R2',
  mac: 'macOS Sonoma 14.5',
  ubu: 'Ubuntu 22.04 LTS',
  rhel: 'RHEL 9.3',
  cent6: 'CentOS 6.10',
  ios: 'IOS XE 17.9',
  panos: 'PAN-OS 11.1',
  k8s: 'Kubernetes 1.29',
  aws: 'Amazon Linux 2023',
}

type Row = [
  hostname: string,
  osKey: keyof typeof os,
  cls: AssetClass,
  type: string,
  dept: string | null,
  tags: string[],
  crit: Criticality,
  status: AssetStatus,
  /** enabled capabilities (first n of the class list) */
  enabled: number,
  org: number,
  extra?: Partial<Pick<Asset, 'deleted' | 'protectedTarget' | 'publicIp'>> & { added?: number; vulns?: number; threats?: number },
]

const orgs = ['Northwind Logistics', 'Bluefin Health', 'Atlas Retail Group']

const rows: Row[] = [
  ['PROD-WEB-01', 'w11', 'endpoint', 'Workstation', 'Marketing', ['Duplicate', 'True Positive'], 'medium', 'Active', 1, 0, { vulns: 2, threats: 3 }],
  ['WINSERVER91', 'w11', 'endpoint', 'Workstation', 'Fintech', ['Citrix - Analytics'], 'low', 'Active', 4, 0, { vulns: 0, threats: 0 }],
  ['PROD-DB-03', 'mac', 'endpoint', 'Database', 'Marketing', ['AWS - CloudTrail', 'Crown jewel'], 'medium', 'Quarantined', 1, 0, { protectedTarget: true, publicIp: null, vulns: 6, threats: 2 }],
  ['DEV-TEST-12', 'w11', 'endpoint', 'Switch', 'Sales', ['Benign'], 'critical', 'Inactive', 4, 0, { vulns: 1 }],
  ['NET-SW-07', 'ios', 'network', 'Switch', 'IT', ['Cloudflare - WAF & DDoS'], 'low', 'Quarantined', 1, 0, { publicIp: null, vulns: 3 }],
  ['QUARANTINE-PC-01', 'ubu', 'endpoint', 'Database', 'DEV', ['False Positive'], 'high', 'Active', 2, 0, { vulns: 4, threats: 1 }],
  ['elastic-agent-nrspc', 'w11', 'endpoint', 'Workstation', null, ['GCP - CloudAudit'], 'critical', 'Inactive', 3, 0, { vulns: 2 }],
  ['FIN-LT-204', 'ubu', 'endpoint', 'Laptop', 'Growth', ['Citrix - Analytics'], 'medium', 'Active', 0, 0, { publicIp: null, vulns: 9, threats: 2 }],
  ['HR-LT-018', 'w11', 'endpoint', 'Laptop', 'HR', ['PCI scope'], 'low', 'Active', 4, 0, { added: 1 }],
  ['DC-01', 'ws22', 'endpoint', 'Domain controller', 'IT', ['Crown jewel'], 'critical', 'Active', 4, 0, { protectedTarget: true, publicIp: null, vulns: 1, threats: 1 }],
  ['DC-02', 'ws22', 'endpoint', 'Domain controller', 'IT', ['Crown jewel'], 'critical', 'Active', 3, 0, { protectedTarget: true, publicIp: null }],
  ['LEGACY-ERP-01', 'ws08', 'legacy', 'Server', 'Finance', ['PCI scope'], 'high', 'Active', 1, 0, { publicIp: null, vulns: 23, threats: 2 }],
  ['LEGACY-FILE-02', 'cent6', 'legacy', 'Server', 'Operations', [], 'medium', 'Active', 2, 0, { publicIp: null, vulns: 11 }],
  ['LEGACY-PAY-03', 'ws08', 'legacy', 'Server', 'Finance', ['PCI scope', 'Crown jewel'], 'critical', 'Inactive', 0, 0, { publicIp: null, vulns: 31, threats: 4 }],
  ['CORE-RTR-01', 'ios', 'network', 'Router', 'IT', ['Crown jewel'], 'high', 'Active', 1, 0, { protectedTarget: true }],
  ['EDGE-FW-01', 'panos', 'network', 'Firewall', 'IT', ['Cloudflare - WAF & DDoS'], 'critical', 'Active', 1, 0, {}],
  ['BR-SW-12', 'ios', 'network', 'Switch', 'Operations', [], 'low', 'Inactive', 0, 0, { publicIp: null }],
  ['k8s-prod-node-1', 'k8s', 'kubernetes', 'Kubernetes node', 'DEV', ['AWS - CloudTrail'], 'high', 'Active', 1, 0, { publicIp: null, vulns: 5 }],
  ['k8s-prod-node-2', 'k8s', 'kubernetes', 'Kubernetes node', 'DEV', ['AWS - CloudTrail'], 'high', 'Active', 1, 0, { publicIp: null, vulns: 5 }],
  ['k8s-stg-node-1', 'k8s', 'kubernetes', 'Kubernetes node', 'DEV', [], 'medium', 'Active', 0, 0, { publicIp: null, added: 1, vulns: 2 }],
  ['aws-api-gw-03', 'aws', 'cloud', 'Cloud VM', 'DEV', ['AWS - CloudTrail'], 'high', 'Active', 3, 0, { vulns: 3, threats: 1 }],
  ['aws-batch-11', 'aws', 'cloud', 'Cloud VM', 'Growth', ['AWS - CloudTrail'], 'medium', 'Active', 2, 0, { added: 0 }],
  ['gcp-analytics-02', 'ubu', 'cloud', 'Cloud VM', 'Marketing', ['GCP - CloudAudit'], 'low', 'Active', 4, 0, { added: 2 }],
  ['SALES-WS-031', 'w10', 'endpoint', 'Workstation', 'Sales', [], 'low', 'Active', 4, 0, {}],
  ['SALES-WS-032', 'w10', 'endpoint', 'Workstation', 'Sales', ['Duplicate'], 'low', 'Inactive', 2, 0, { publicIp: null }],
  ['MKT-MAC-07', 'mac', 'endpoint', 'Laptop', 'Marketing', [], 'medium', 'Active', 3, 0, { added: 1 }],
  ['LEGAL-WS-02', 'w11', 'endpoint', 'Workstation', 'Legal', ['PCI scope'], 'high', 'Active', 4, 0, {}],
  ['OPS-JUMP-01', 'rhel', 'endpoint', 'Server', 'Operations', ['Crown jewel'], 'critical', 'Active', 2, 0, { vulns: 7, threats: 3 }],
  ['BUILD-AGENT-04', 'ubu', 'endpoint', 'Server', 'DEV', [], 'medium', 'Active', 1, 0, { added: 0, vulns: 4 }],
  ['PRINT-SRV-01', 'ws08', 'legacy', 'Server', 'Operations', ['Benign'], 'low', 'Active', 1, 0, { publicIp: null, vulns: 14 }],
  // Other tenants (visible to Super User / MSSP)
  ['BFH-EHR-DB-01', 'rhel', 'endpoint', 'Database', 'IT', ['Crown jewel', 'PCI scope'], 'critical', 'Active', 4, 1, { protectedTarget: true, publicIp: null }],
  ['BFH-NURSE-WS-14', 'w11', 'endpoint', 'Workstation', 'Operations', [], 'medium', 'Active', 2, 1, { vulns: 3 }],
  ['BFH-CORE-SW-02', 'ios', 'network', 'Switch', 'IT', [], 'high', 'Active', 1, 1, { publicIp: null }],
  ['ATL-POS-118', 'w10', 'endpoint', 'Workstation', 'Sales', ['PCI scope'], 'high', 'Active', 3, 2, { vulns: 5, threats: 1 }],
  ['ATL-WEB-02', 'aws', 'cloud', 'Cloud VM', 'Growth', ['Cloudflare - WAF & DDoS'], 'medium', 'Active', 4, 2, { added: 1 }],
  ['ATL-K8S-NODE-5', 'k8s', 'kubernetes', 'Kubernetes node', 'DEV', [], 'low', 'Inactive', 0, 2, { publicIp: null }],
  // Deleted (Show Deleted Only)
  ['OLD-LT-0091', 'w10', 'endpoint', 'Laptop', 'Sales', ['Duplicate'], 'low', 'Inactive', 1, 0, { deleted: true, publicIp: null }],
  ['TEMP-VM-22', 'aws', 'cloud', 'Cloud VM', 'DEV', [], 'low', 'Inactive', 0, 0, { deleted: true }],
  ['LAB-SW-03', 'ios', 'network', 'Switch', 'IT', [], 'medium', 'Inactive', 0, 0, { deleted: true, publicIp: null }],
  ['KIOSK-PC-07', 'w10', 'endpoint', 'Workstation', 'Operations', ['False Positive'], 'low', 'Inactive', 2, 0, { deleted: true, publicIp: null }],
]

const NOW = Date.parse('2026-12-12T09:00:00Z')
const day = 86_400_000
const iso = (t: number) => new Date(t).toISOString()
const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase()

function build(r: Row, i: number): Asset {
  const [hostname, osKey, cls, type, dept, tags, crit, status, enabled, org, extra = {}] = r
  const n = i + 1
  const caps = capabilitiesFor[cls]
  const user = people[i % people.length]
  const userCount = cls === 'endpoint' || cls === 'cloud' ? 1 + ((i * 7) % 5) : 0
  const users = Array.from({ length: userCount }, (_, k) => people[(i + k * 3) % people.length])
  const addedDaysAgo = extra.added ?? 20 + ((i * 13) % 300)
  const deleted = !!extra.deleted
  return {
    id: `ast-${String(n).padStart(3, '0')}`,
    hostname,
    os: osVariant[osKey],
    osName: os[osKey].name,
    osFamily: os[osKey].family,
    assetClass: cls,
    type,
    department: dept,
    tags,
    criticality: crit,
    privateIps:
      i % 5 === 0 ? [`10.1.${n}.136`, `10.1.${n}.137`, `192.168.200.${100 + n}`] : [`192.168.${100 + (i % 3) * 50}.${100 + n}`],
    publicIp: extra.publicIp === null ? null : `203.0.113.${10 + n}`,
    mac: `00:23:AE:${hex(16 + n)}:${hex(115 - n)}:${hex(200 + (n % 50))}`,
    status,
    organization: orgs[org],
    users,
    firstSeen: iso(NOW - addedDaysAgo * day - 10 * 3_600_000),
    lastSeen: iso(NOW - (status === 'Inactive' ? 9 + (i % 20) : 0) * day - ((i * 17) % 60) * 60_000),
    lastLogin: users.length ? iso(NOW - (i % 4) * day - 3 * 3_600_000) : null,
    lastLoginUser: users[0] ?? null,
    lastSeenUser: users.length ? user : null,
    lastVulnScan: caps.includes('vm') ? iso(NOW - (1 + (i % 6)) * day) : null,
    vulnerabilities: extra.vulns ?? (i * 3) % 4,
    threatIds: Array.from({ length: extra.threats ?? 0 }, (_, k) => `THR-${1001 + ((i * 5 + k * 7) % 30)}`),
    agents: caps.map((c, k) => {
      const on = k < enabled
      return {
        capability: c,
        status: on ? 'enabled' : 'not_installed',
        version: on ? (c === 'edr' ? '8.14.1' : c === 'siem' ? '1.1.0' : c === 'hunting' ? '0.7.2' : '10.6') : null,
        lastSeen: on ? iso(NOW - (2 + ((i + k) % 9)) * 60_000) : null,
      }
    }),
    deleted,
    deletedAt: deleted ? iso(NOW - (3 + i % 10) * day) : null,
    protectedTarget: !!extra.protectedTarget,
    addedAt: iso(NOW - addedDaysAgo * day),
  }
}

export const assetsSeed: Asset[] = rows.map(build)
export const NOW_MS = NOW

/* ---------- Containment ---------- */
export type ContainActionId = 'quarantine' | 'block_domain' | 'shutdown'
export const containActions: { id: ContainActionId; label: string; description: string; verb: string }[] = [
  { id: 'quarantine', label: 'Quarantine', description: 'Isolate the host from the network. The agent stays connected.', verb: 'Quarantine' },
  { id: 'block_domain', label: 'Block domain', description: 'Stop the host from resolving or reaching a domain.', verb: 'Domain block' },
  { id: 'shutdown', label: 'Shutdown', description: 'Power the host off. Unsaved work on the host is lost.', verb: 'Shutdown' },
]

export interface ContainVendor {
  id: string
  name: string
  kind: 'EDR' | 'DFIR' | 'NGFW' | 'DNS'
  actions: ContainActionId[]
  /** Vendor manages this host when… */
  manages: (a: Asset) => boolean
}

/** Order = this tenant's routing policy. */
export const containVendors: ContainVendor[] = [
  {
    id: 'elastic',
    name: 'Elastic Defend',
    kind: 'EDR',
    actions: ['quarantine', 'block_domain', 'shutdown'],
    manages: (a) => a.agents.some((g) => g.capability === 'edr' && g.status === 'enabled'),
  },
  {
    id: 'velociraptor',
    name: 'Velociraptor',
    kind: 'DFIR',
    actions: ['quarantine', 'block_domain', 'shutdown'],
    manages: (a) => a.agents.some((g) => g.capability === 'hunting' && g.status === 'enabled'),
  },
  {
    id: 'paloalto',
    name: 'Palo Alto NGFW',
    kind: 'NGFW',
    actions: ['quarantine', 'block_domain'],
    manages: (a) => a.assetClass !== 'kubernetes',
  },
  {
    id: 'umbrella',
    name: 'Cisco Umbrella',
    kind: 'DNS',
    actions: ['block_domain'],
    manages: (a) => a.assetClass === 'endpoint' || a.assetClass === 'cloud',
  },
]
