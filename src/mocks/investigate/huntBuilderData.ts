/**
 * Dummy data for the hunt builder (Investigate › Hunting › Add new / Start / Schedule / Publish).
 * Hunt ids are shared with the hunting list (`HNT-101…`, see ./huntingData). Anything the list does not
 * store (severity, rules, hosts, notifications, schedule, published orgs) lives here, keyed by hunt id,
 * generated deterministically so every id resolves.
 */
import type { Severity } from '../types'
import { organizations } from '../data/organizations'

export type RuleType = 'Hash' | 'IP' | 'Domain' | 'File Name' | 'Yara' | 'Sigma' | 'URL'
export type RuleSeverity = Exclude<Severity, 'info'> | 'custom'

export interface HuntRule {
  id: string
  type: RuleType
  value: string
  severity: RuleSeverity
}

export interface HuntHost {
  /** Asset id (ast-001…) — device names link to /discover/assets/:id. */
  id: string
  no: string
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

export type Repeat = 'never' | 'daily' | 'weekly' | 'monthly' | 'custom'
export interface HuntSchedule {
  /** yyyy-mm-dd */
  startDate: string
  /** HH:mm (24h) */
  startTime: string
  repeat: Repeat
  /** Weekly / custom-week: 0 = Sun … 6 = Sat. */
  weekdays: number[]
  /** Monthly: days of the month 1…31. */
  monthDays: number[]
  /** Custom: every N units. */
  every: number
  unit: 'day' | 'week' | 'month'
  endDate: string | null
}

export interface HuntSettings {
  startAt: string | null
  cpuLimit: number | null
  timeoutHours: number | null
  urgent: boolean
  scanArchives: boolean
  catchUp: boolean
  includeInactive: boolean
  keepHours: number
}

export interface PublishedOrg {
  id: string
  no: string
  name: string
  hosts: number
}

export interface HuntRecord {
  id: string
  name: string
  description: string
  severity: Exclude<Severity, 'info'>
  type: 'Custom Hunt' | 'Threat Intelligence'
  status: string
  createdBy: string
  createdAt: string
  modifiedAt: string
  rules: HuntRule[]
  hostIds: string[]
  notifications: HuntNotification[]
  schedule: HuntSchedule | null
  settings: HuntSettings
  published: PublishedOrg[]
  /** Threat intelligence only. */
  intel?: { category: string; observed: string; origin: string; sectors: string }
}

// ---------------------------------------------------------------- options
export const severityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
]
export const ruleTypes: RuleType[] = ['Hash', 'IP', 'Domain', 'URL', 'File Name', 'Yara', 'Sigma']
export const countries = ['China', 'Iran', 'North Korea', 'Russia', 'Saudi Arabia', 'United Arab Emirates', 'United States', 'Vietnam']
export const sectorOptions = ['Energy', 'Finance', 'Government', 'Healthcare', 'Telecom', 'Education', 'Retail', 'Manufacturing']
export const cpuOptions = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

// ---------------------------------------------------------------- rule values
const hashes = [
  'ec89ec41f0e0a7e60fa3f6267d0197c7fa8568e11a2c564f6d598c1e0b2c7d41',
  '5f4dcc3b5aa765d61d8327deb882cf99a3b1f0c2d9e8a7b6c5d4e3f2a1b0c9d8',
  '9b74c9897bac770ffc029102a200c5de0f1e2d3c4b5a69788796a5b4c3d2e1f0',
  'd41d8cd98f00b204e9800998ecf8427e1a2b3c4d5e6f708192a3b4c5d6e7f809',
  'a87ff679a2f3e71d9181a67b7542122c0e1d2c3b4a59687766554433221100ff',
]
const valuesByType: Record<RuleType, string[]> = {
  Hash: hashes,
  IP: ['203.0.113.24', '198.51.100.77', '203.0.113.190', '198.51.100.5'],
  Domain: ['update-check.example', 'cdn-sync.test', 'login-portal.example', 'telemetry.test'],
  URL: ['https://files.example/dl/loader.bin', 'https://cdn-sync.test/p/stage2'],
  'File Name': ['svch0st.exe', 'winupdate.dll', 'invoice_2026.js'],
  Yara: ['rule EarthLusca_ShadowPad { strings: $a = "ShadowPad" condition: $a }', 'rule Cobalt_Beacon { condition: uint16(0) == 0x5A4D }'],
  Sigma: ['proc_creation_win_susp_rundll32_activity', 'net_connection_win_susp_dns_tunnel'],
}
const sevCycle: RuleSeverity[] = ['low', 'medium', 'high', 'custom', 'low', 'medium', 'high']

let ruleSeq = 1
export const newRuleId = () => `rule-${ruleSeq++}`

export function makeRules(n: number, seed = 0, types: RuleType[] = ['Hash']): HuntRule[] {
  return Array.from({ length: n }, (_, i) => {
    const type = types[(i + seed) % types.length]
    const vals = valuesByType[type]
    return { id: newRuleId(), type, value: vals[(i + seed) % vals.length], severity: sevCycle[(i + seed) % sevCycle.length] }
  })
}

// ---------------------------------------------------------------- hosts
const hostNames = ['WINSERVER91', 'FIN-WS-042', 'HR-LAPTOP-07', 'DC-01', 'MAC-DESIGN-03', 'WEB-PROD-02', 'SQL-CLUSTER-1', 'DEV-UBUNTU-11']
const orgNames = ['Sahra Energy Company', 'Mamlaka-Corp', 'Najd Logistics']
export const hosts: HuntHost[] = hostNames.map((name, i) => ({
  id: `ast-${String(i + 1).padStart(3, '0')}`,
  no: String(i + 1).padStart(2, '0'),
  name,
  os: name.startsWith('MAC') ? 'Mac' : name.includes('UBUNTU') || name.startsWith('WEB') ? 'Linux' : 'Windows',
  ip: `192.168.200.${150 + i}`,
  org: orgNames[i % orgNames.length],
  status: i % 3 === 1 ? 'Inactive' : 'Active',
}))

// ---------------------------------------------------------------- notifications
export const notificationTriggers = ['Results are found', 'Hunt completed', 'Hunt failed', 'Hunt timed out']
export function makeNotifications(n: number): HuntNotification[] {
  return Array.from({ length: n }, (_, i) => ({
    id: String(i + 1).padStart(2, '0'),
    type: i === 0 ? 'Test Notification' : i === 1 ? 'Email' : 'Slack',
    recipients: ['ahmed.sami@cognna.example', 'sara.aymen@cognna.example', 'soc-team@cognna.example', 'khalil.h@cognna.example'],
    triggers: ['Results are found', 'Hunt completed'],
  }))
}

// ---------------------------------------------------------------- organizations for publishing
export const publishableOrgs: PublishedOrg[] = organizations.slice(0, 24).map((o, i) => ({
  id: o.id,
  no: String(i + 1).padStart(2, '0'),
  name: o.name,
  hosts: 8 + ((i * 7) % 40),
}))

// ---------------------------------------------------------------- records
export const defaultSettings = (): HuntSettings => ({
  startAt: null,
  cpuLimit: null,
  timeoutHours: null,
  urgent: false,
  scanArchives: false,
  catchUp: false,
  includeInactive: false,
  keepHours: 1,
})

export const weeklySchedule = (): HuntSchedule => ({
  startDate: '2026-12-18',
  startTime: '10:25',
  repeat: 'weekly',
  weekdays: [1, 2, 5],
  monthDays: [],
  every: 1,
  unit: 'week',
  endDate: null,
})

const baseNames = ['Earth Lusca', 'ShadowPad loader', 'Cobalt beacon sweep', 'Rundll32 abuse', 'DNS tunnelling', 'Credential dumping', 'Ransomware precursors', 'Lateral SMB movement']

/** Records keyed by hunt id. Missing ids are generated on first use (see `record()`). */
export const records = new Map<string, HuntRecord>()

export function seedRecord(id: string, over: Partial<HuntRecord> = {}): HuntRecord {
  const n = Number(id.replace(/\D/g, '')) || 101
  const i = n % baseNames.length
  const rec: HuntRecord = {
    id,
    name: baseNames[i],
    description: `Hunts for indicators linked to the ${baseNames[i]} activity across managed endpoints, using hash, domain and behaviour rules.`,
    severity: (['medium', 'high', 'low', 'critical'] as const)[n % 4],
    type: n % 3 === 0 ? 'Threat Intelligence' : 'Custom Hunt',
    status: 'Published',
    createdBy: 'Mohammed Adam',
    createdAt: '2026-08-24T15:56:35Z',
    modifiedAt: '2026-11-02T09:12:10Z',
    rules: makeRules(26 + (n % 5) * 5, n, ['Hash', 'Hash', 'Domain', 'IP', 'Yara', 'Sigma', 'File Name']),
    hostIds: hosts.filter((h) => h.status === 'Active').map((h) => h.id).slice(0, 2),
    notifications: makeNotifications(3),
    schedule: n % 2 === 1 ? weeklySchedule() : null,
    settings: defaultSettings(),
    published: publishableOrgs.slice(0, 15),
    ...over,
  }
  records.set(id, rec)
  return rec
}

/** Results a running hunt surfaces (preview — the full list lives in Hunt Results). */
export interface HuntHit {
  id: string
  time: string
  ruleType: RuleType
  value: string
  severity: Exclude<Severity, 'info'>
  assetId: string
  host: string
  threatId: string
}
export function makeHits(seed: number): HuntHit[] {
  return Array.from({ length: 6 }, (_, i) => {
    const h = hosts[(i + seed) % hosts.length]
    const type = (['Hash', 'Domain', 'IP', 'Hash', 'Yara', 'File Name'] as RuleType[])[i]
    return {
      id: `hit-${seed}-${i}`,
      time: new Date(Date.now() - i * 7 * 60_000).toISOString(),
      ruleType: type,
      value: valuesByType[type][i % valuesByType[type].length],
      severity: (['high', 'medium', 'critical', 'low', 'high', 'medium'] as const)[i],
      assetId: h.id,
      host: h.name,
      threatId: `THR-${1001 + ((seed + i) % 12)}`,
    }
  })
}
