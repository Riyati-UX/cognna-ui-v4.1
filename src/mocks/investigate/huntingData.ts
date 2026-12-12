import { currentRole } from '../session'

/**
 * Dummy data for Investigate › Hunting, Hunting details and Scheduled Hunting.
 * Pages read it only through `api.hunting` (./hunting.ts).
 *
 * Shared contract: `Hunt` + `insertHunt()` are imported by the hunt builder (`api.huntBuilder`)
 * to add a published / scheduled hunt to this list.
 */

export type HuntSeverity = 'critical' | 'high' | 'medium' | 'low' | 'custom'
export type HuntType = 'Custom Hunt' | 'Threat Intelligence Hunt'
export type RuleType = 'Hash' | 'File Name' | 'Domain' | 'IP' | 'SIGMA' | 'YARA'

export const ruleTypes: RuleType[] = ['Hash', 'File Name', 'Domain', 'IP', 'SIGMA', 'YARA']
export const mitreTactics = [
  'Reconnaissance',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
]

export interface HuntRule {
  id: string
  type: RuleType
  value: string
  severity: HuntSeverity
  mitre?: string[]
}

export interface HuntUser {
  name: string
  email: string
  org: string
}

export interface Hunt {
  /** HNT-101 … — used in URLs (/investigate/hunting/:id). */
  id: string
  /** Long id shown on cards and in the side panel. */
  uuid: string
  name: string
  description: string
  /** Query / rule text the builder produced (free text). */
  query: string
  status: 'Published' | 'Unpublished' | string
  /** Human readable recurrence ("Weekly, on Mon at 10:25 AM") — null when not scheduled. */
  schedule: string | null
  severity: HuntSeverity
  huntType: HuntType
  category: string
  observedCountries: string
  originCountry: string
  sector: string
  createdBy: HuntUser
  createdAt: string
  modifiedAt: string
  rules: HuntRule[]
}

export interface HuntHost {
  id: string
  /** Asset id so the device name links to /discover/assets/:id. */
  assetId: string
  name: string
  os: 'Windows' | 'Mac' | 'Linux'
  ip: string
  org: string
  status: 'Active' | 'Inactive'
}

export interface HuntNotification {
  id: string
  type: string
  recipients: string[]
  triggers: string[]
}

export interface HuntConfig {
  inactiveWait: { on: boolean; hours: number }
  cpu: { on: boolean; percent: number }
  timeout: { on: boolean; hours: number }
  urgent: boolean
  archives: boolean
  missed: boolean
}

export interface ScheduledHunt {
  id: string
  huntId: string
  title: string
  description: string
  startAt: string
  createdAt: string
  scheduledBy: string
  severity: HuntSeverity
  huntType: HuntType
  status: 'Open' | 'In progress' | 'Pending'
  organization: string
  /** null = runs once. */
  repeat: string | null
  rules: HuntRule[]
  hosts: HuntHost[]
  notifications: HuntNotification[]
  config: HuntConfig
}

/* ---------- people & orgs (fictional) ---------- */

export const me: HuntUser = { name: 'Ahmed Sami', email: 'ahmed.sami@cognna.example', org: 'Cognna' }
export const huntUsers: HuntUser[] = [
  me,
  { name: 'Sara Aymen', email: 'sara.aymen@cognna.example', org: 'Cognna' },
  { name: 'Khalil Hashem', email: 'khalil.hashem@najd-energy.example', org: 'Najd Energy' },
  { name: 'Lina Haddad', email: 'lina.haddad@falcon-logistics.example', org: 'Falcon Logistics' },
  { name: 'Omar Nasser', email: 'omar.nasser@gulfbank.example', org: 'Gulf Coast Bank' },
  { name: 'Rana Saleh', email: 'rana.saleh@nexus-financial.example', org: 'Nexus Financial' },
]
export const huntOrgs = ['Cognna', 'Najd Energy', 'Falcon Logistics', 'Gulf Coast Bank', 'Nexus Financial']

/* ---------- deterministic helpers ---------- */

let seed = 7
const rnd = () => {
  seed = (seed * 9301 + 49297) % 233280
  return seed / 233280
}
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]
const hex = (n: number) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join('')
const uuid = () => `${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(8)}`

const severities: HuntSeverity[] = ['low', 'medium', 'high', 'critical', 'custom']
const domains = ['update-check.example', 'cdn-sync.test', 'login-verify.example', 'files-share.test', 'telemetry-hub.example']
const fileNames = ['invoice_2026.pdf.exe', 'svchost32.exe', 'update.ps1', 'payload.dll', 'mimi.bat', 'rclone.exe']

function ruleValue(type: RuleType) {
  switch (type) {
    case 'Hash':
      return hex(64)
    case 'File Name':
      return pick(fileNames)
    case 'Domain':
      return pick(domains)
    case 'IP':
      return `${pick(['203.0.113', '198.51.100', '192.0.2'])}.${Math.floor(rnd() * 250) + 2}`
    case 'SIGMA':
      return `title: Suspicious ${pick(['PowerShell', 'LSASS', 'WMI', 'Scheduled Task'])} activity\nlogsource:\n  product: windows\ndetection:\n  condition: selection`
    case 'YARA':
      return `rule ${pick(['APT35_Loader', 'Kerberoast_Tool', 'Ransom_Note', 'Webshell_Generic'])} { strings: $a = "${hex(12)}" condition: $a }`
  }
}

let ruleSeq = 1
export function makeRule(type: RuleType, value: string, severity: HuntSeverity, mitre?: string[]): HuntRule {
  return { id: `RL-${ruleSeq++}`, type, value, severity, mitre }
}
function makeRules(n: number): HuntRule[] {
  return Array.from({ length: n }, (_, i) => {
    const type = i < 3 ? (['Hash', 'Domain', 'SIGMA'] as RuleType[])[i] : pick(ruleTypes)
    return makeRule(
      type,
      ruleValue(type),
      pick(severities),
      type === 'SIGMA' || type === 'YARA' ? [pick(mitreTactics)] : undefined,
    )
  })
}

const huntNames = [
  'Operation WizardOpium',
  'Threat IOC sweep',
  'APT35 credential phishing',
  'Kerberoasting activity',
  'Custom hunt to detect LOLBins',
  'APT30 lateral movement',
  'New testing hunt',
  'Hunt test',
  'Ransomware precursors',
  'Suspicious PowerShell downloads',
  'Cobalt Strike beacons',
  'DNS tunnelling',
  'Webshell on IIS hosts',
  'LSASS memory access',
  'Rclone exfiltration',
  'Golden ticket indicators',
  'Unsigned drivers loaded',
  'Office macro child processes',
  'RDP brute force sources',
  'Persistence via scheduled tasks',
  'Living-off-the-land binaries',
  'Credential dumping tools',
  'Phishing domain lookalikes',
  'Shadow copy deletion',
]
const descriptions = [
  'Looks for indicators tied to a known campaign across endpoints and network logs, and flags hosts that match more than one rule.',
  'Sweeps the fleet for hashes, domains and IPs published in the latest threat intelligence feed.',
  'Finds processes and network connections that match the techniques the group used in recent incidents.',
  'Hunts for service ticket requests with weak encryption that point to offline password cracking.',
]
const categories = ['Credential theft', 'Malware', 'Lateral movement', 'Exfiltration', 'Persistence', 'Phishing']
export const countries = ['Albania', 'Bahrain', 'Egypt', 'Jordan', 'Kuwait', 'Oman', 'Qatar', 'Saudi Arabia', 'United Arab Emirates']
export const sectors = ['Other', 'Energy', 'Finance', 'Government', 'Healthcare', 'Logistics', 'Telecom']
/** Options for the hunt forms (Add new hunt · Hunting details): one list so values saved in one show in the other. */
const threatOrigins = ['China', 'Iran', 'North Korea', 'Russia', 'United States', 'Vietnam']
export const countryOptions = [...new Set([...countries, ...threatOrigins])].sort()
export const sectorOptions = [...new Set([...sectors.filter((s) => s !== 'Other'), 'Education', 'Retail', 'Manufacturing'])].sort().concat('Other')

function isoDaysAgo(days: number, hour = 15, min = 56) {
  const d = new Date(Date.UTC(2026, 11, 10, hour, min, 35))
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString()
}

/* ---------- hunts ---------- */

export const hunts: Hunt[] = huntNames.map((name, i) => {
  const createdBy = i % 4 === 0 ? me : i % 3 === 0 ? huntUsers[1] : pick(huntUsers.slice(1))
  const created = 4 + i * 9 + Math.floor(rnd() * 5)
  return {
    id: `HNT-${101 + i}`,
    uuid: uuid(),
    name,
    description: pick(descriptions),
    query: '',
    status: i % 2 === 0 ? 'Published' : 'Unpublished',
    schedule: i % 5 === 1 ? 'Weekly, on Mon, Tue, and Fri at 10:25 AM' : null,
    severity: i === 0 ? 'medium' : pick(severities),
    huntType: i % 3 === 1 ? 'Threat Intelligence Hunt' : 'Custom Hunt',
    category: pick(categories),
    observedCountries: pick(countries),
    originCountry: pick(countries),
    sector: pick(sectors),
    createdBy,
    createdAt: isoDaysAgo(created),
    modifiedAt: isoDaysAgo(Math.max(0, created - 3), 11, 12),
    rules: makeRules(i === 7 ? 0 : 12 + Math.floor(rnd() * 40)),
  }
})

let nextId = 101 + hunts.length

/** Adds a hunt to the in-memory list (newest first) and returns its new id (HNT-1xx). */
export function insertHunt(h: {
  name: string
  query: string
  description?: string
  schedule?: string | null
  status?: string
}): string {
  while (hunts.some((x) => x.id === `HNT-${nextId}`)) nextId++
  const id = `HNT-${nextId++}`
  const now = new Date().toISOString()
  hunts.unshift({
    id,
    uuid: uuid(),
    name: h.name,
    description: h.description ?? '',
    query: h.query,
    status: h.status ?? 'Published',
    schedule: h.schedule ?? null,
    severity: 'medium',
    huntType: 'Custom Hunt',
    category: '',
    observedCountries: '',
    originCountry: '',
    sector: '',
    createdBy: me,
    createdAt: now,
    modifiedAt: now,
    rules: [],
  })
  if (h.schedule) {
    const start = new Date()
    start.setDate(start.getDate() + 1)
    start.setHours(10, 25, 0, 0)
    scheduledHunts.unshift(scheduledFrom(hunts[0], start.toISOString(), h.schedule))
  }
  return id
}

/* ---------- hosts ---------- */

export const allHosts: HuntHost[] = Array.from({ length: 14 }, (_, i) => ({
  id: String(i + 1).padStart(2, '0'),
  assetId: `ast-${String(i + 1).padStart(3, '0')}`,
  name: `${pick(['WINSERVER', 'WS-FIN-', 'MAC-DES-', 'SRV-DB-', 'LNX-WEB-'])}${String(10 + i * 7)}`,
  os: i % 5 === 2 ? 'Mac' : i % 4 === 3 ? 'Linux' : 'Windows',
  ip: `192.168.200.${100 + i * 3}`,
  org: huntOrgs[1 + (i % 4)],
  status: i % 3 === 1 ? 'Inactive' : 'Active',
}))

/* ---------- scheduled hunts ---------- */

const defaultConfig = (): HuntConfig => ({
  inactiveWait: { on: true, hours: 1 },
  cpu: { on: true, percent: 80 },
  timeout: { on: true, hours: 6 },
  urgent: false,
  archives: false,
  missed: false,
})

const defaultNotifications = (): HuntNotification[] =>
  ['Test Notification', 'Daily digest', 'Escalation to SOC'].map((type, i) => ({
    id: String(i + 1).padStart(2, '0'),
    type,
    recipients: ['soc-team@cognna.example', 'ahmed.sami@cognna.example', 'lina.haddad@falcon-logistics.example', 'omar.nasser@gulfbank.example'],
    triggers: ['Results are found', 'Hunt failed'],
  }))

let schedSeq = 1
function scheduledFrom(h: Hunt, startAt: string, repeat: string | null): ScheduledHunt {
  return {
    id: String(schedSeq++).padStart(2, '0'),
    huntId: h.id,
    title: h.name,
    description: h.description,
    startAt,
    createdAt: h.createdAt,
    scheduledBy: h.createdBy.name,
    severity: h.severity,
    huntType: h.huntType,
    status: pick(['Open', 'In progress', 'Pending'] as const),
    organization: pick(huntOrgs.slice(1)),
    repeat,
    rules: h.rules.slice(0, 20).map((r) => ({ ...r })),
    hosts: allHosts.slice(0, 3).map((x) => ({ ...x })),
    notifications: defaultNotifications(),
    config: defaultConfig(),
  }
}

/** Starting dates relative to today so every preset (Today, weeks, months) has rows. */
const offsets = [0, 0, 1, 2, -1, 4, 6, 8, 9, 12, 15, 19, 24, 33, 38, 45, -6, 3, 0, 11]
export const scheduledHunts: ScheduledHunt[] = offsets.map((off, i) => {
  const d = new Date()
  d.setDate(d.getDate() + off)
  d.setHours(9 + (i % 8), (i * 13) % 60, 0, 0)
  const h = hunts[i % hunts.length]
  return scheduledFrom(h, d.toISOString(), i % 3 === 0 ? 'Weekly, on Mon, Tue, and Fri at 10:25 AM' : null)
})
scheduledHunts[3].hosts = []
scheduledHunts[3].rules = []
scheduledHunts[3].notifications = []

/**
 * Puts a hunt on the Scheduled Hunting calendar (or takes it off with `startAt = null`).
 * A hunt has one schedule: earlier entries for the same hunt are replaced. Used by the hunt builder.
 */
export function setHuntSchedule(huntId: string, startAt: string | null, repeat: string | null, hostIds?: string[]) {
  for (let i = scheduledHunts.length - 1; i >= 0; i--) if (scheduledHunts[i].huntId === huntId) scheduledHunts.splice(i, 1)
  const h = hunts.find((x) => x.id === huntId)
  if (h) h.schedule = startAt ? repeat : null
  if (!h || !startAt) return
  const s = scheduledFrom(h, startAt, repeat)
  s.status = 'Open'
  s.organization = currentRole() === 'client' ? 'Nexus Financial' : me.org
  if (hostIds?.length) s.hosts = allHosts.filter((x) => hostIds.includes(x.assetId)).map((x) => ({ ...x }))
  scheduledHunts.unshift(s)
}
