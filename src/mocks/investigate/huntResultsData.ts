/**
 * Dummy data for Investigate › Hunt results (list + details).
 * Results belong to hunts HNT-101… (Investigate › Hunting), assets ast-001…, threats THR-1001….
 * Organizations are fictional (same names as Respond › Cases).
 */

import { hunts } from './huntingData'

export type HuntResultStatus = 'Cancelled' | 'In progress' | 'Failed' | 'Finished with error(s)' | 'Finished'
export type HuntSeverity = 'critical' | 'high' | 'medium' | 'low' | 'custom'
export type HuntType = 'Custom hunt' | 'Threat Intelligence'
export type RuleType = 'FILENAME' | 'DNS' | 'SIGMA' | 'YARA' | 'HASH'
export type ScanResult = 'Match' | 'Not match' | 'In progress' | 'N/A' | 'Error'

export const huntStatusOrder: HuntResultStatus[] = ['Cancelled', 'In progress', 'Failed', 'Finished with error(s)', 'Finished']
export const huntSeverityOrder: HuntSeverity[] = ['critical', 'high', 'medium', 'low', 'custom']
export const huntTypes: HuntType[] = ['Custom hunt', 'Threat Intelligence']
export const ruleTypes: RuleType[] = ['FILENAME', 'DNS', 'SIGMA', 'YARA', 'HASH']

export interface ScannedAsset {
  id: string
  hostname: string
  os: string
  ip: string
  status: 'Active' | 'Inactive'
  scan: ScanResult
  /** Reason shown after "Error ·". */
  error?: string
}

export interface HitDetection {
  id: string
  ruleType: RuleType
  org: string
  createdAt: string
  timestamp: string
  hostname: string
  assetId: string
  severity: HuntSeverity
  /** Linked threat on Detect (when the hit raised one). */
  threatId?: string
  /** FILENAME / YARA / HASH */
  fileCreated?: string
  fileMtime?: string
  fileAccessed?: string
  filePath?: string
  fileSize?: string
  /** DNS */
  domain?: string
  resolvedIp?: string
  /** SIGMA / YARA */
  rule?: string
  process?: string
  /** HASH */
  sha256?: string
}

export interface HuntResult {
  id: string
  huntId: string
  title: string
  description: string
  createdAt: string
  endedAt: string | null
  startedBy: string
  org: string
  severity: HuntSeverity
  huntType: HuntType
  status: HuntResultStatus
  /** In progress: assets scanned / total. */
  progress?: { done: number; total: number }
  rulesAdded: number
  /** Log Discovery query that reproduces the hunt. */
  query: string
  assets: ScannedAsset[]
  detections: HitDetection[]
}

const orgs = ['Nexus Financial', 'Najd Energy', 'Gulf Retail', 'Nimbus Health', 'Al Noor Bank', 'Acme Health']
const people = ['Ahmed Sami', 'Layla Haddad', 'Omar Khalid', 'Sara Al-Qahtani', 'Lina Mansour']
const desc = (t: string) =>
  `Sweeps the selected endpoints for indicators linked to ${t}: dropped file names, beaconing domains, Sigma process rules, YARA signatures and known file hashes. Matches are raised as hit detections and can be opened as threats.`

const iso = (daysAgo: number, h = 12, m = 4) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(h, m, 35, 0)
  return d.toISOString()
}

const hostnames = ['WIN-FIN-023', 'WIN-FIN-022', 'WIN-FIN-020', 'WIN-HR-017', 'WIN-HR-016', 'SRV-DC-01', 'SRV-WEB-04', 'LNX-DB-02', 'MAC-DES-08', 'WIN-OPS-031', 'WIN-OPS-032', 'SRV-FS-03']
const osOf = (h: string) => (h.startsWith('LNX') ? 'Linux' : h.startsWith('MAC') ? 'macOS' : h.startsWith('SRV') ? 'Windows Server' : 'Windows')
const assetId = (i: number) => `ast-${String((i % 24) + 1).padStart(3, '0')}`

function makeAssets(n: number, status: HuntResultStatus, seed: number): ScannedAsset[] {
  return Array.from({ length: n }, (_, i) => {
    const h = hostnames[(i + seed) % hostnames.length] + (i >= hostnames.length ? `-${i}` : '')
    const inactive = (i + seed) % 7 === 4
    let scan: ScanResult
    let error: string | undefined
    if (status === 'In progress') scan = i % 3 === 0 ? 'In progress' : i % 3 === 1 ? 'Not match' : 'N/A'
    else if (status === 'Cancelled') scan = i < Math.ceil(n / 2) ? (i % 2 ? 'Match' : 'Not match') : 'N/A'
    else if (status === 'Failed') {
      scan = 'Error'
      error = i % 2 ? 'Asset unreachable' : 'Sensor updated or Restarted'
    } else scan = i % 4 === 0 ? 'Not match' : 'Match'
    if (status === 'Finished with error(s)' && i % 5 === 1) {
      scan = 'Error'
      error = i % 2 ? 'Hunt Time out' : 'Asset unreachable'
    }
    if (inactive && status !== 'Failed') {
      scan = status === 'In progress' ? 'Error' : 'Error'
      error = status === 'In progress' ? 'Sensor updated or Restarted' : 'Asset unreachable'
    }
    return {
      id: assetId(i + seed),
      hostname: h,
      os: osOf(h),
      ip: `192.168.54.${200 + ((i * 7 + seed) % 55)}`,
      status: inactive ? 'Inactive' : 'Active',
      scan,
      error,
    }
  })
}

const sev: HuntSeverity[] = ['low', 'medium', 'high', 'custom', 'low', 'critical', 'medium', 'high']
const paths = ['C:\\Users\\Public\\Microsoft\\svchost.exe', 'C:\\ProgramData\\Microsoft\\update.dll', 'C:\\Windows\\Temp\\rundll.tmp', 'C:\\Users\\finance\\AppData\\Roaming\\wizard.exe']
const domains = ['cdn-update.example', 'telemetry-sync.test', 'mail-relay.example', 'files-share.test']
const rules = ['Suspicious PowerShell Download Cradle', 'LSASS Memory Dump via Comsvcs', 'Scheduled Task Persistence', 'Office Spawning Script Host']
const yaraRules = ['WizardOpium_Loader', 'APT35_Charming_Backdoor', 'Generic_Packed_PE', 'CobaltStrike_Beacon']

function makeDetections(r: { id: string; org: string; assets: ScannedAsset[] }, total: number): HitDetection[] {
  const matched = r.assets.filter((a) => a.scan === 'Match')
  if (!matched.length || !total) return []
  return Array.from({ length: total }, (_, i) => {
    const a = matched[i % matched.length]
    const type = ruleTypes[i % 5 === 4 ? 4 : i % 9 === 3 ? 1 : i % 11 === 5 ? 2 : i % 13 === 7 ? 3 : 0]
    const s = sev[i % sev.length]
    const t = iso(3 + (i % 5), 10, 12)
    return {
      id: `${r.id}-D${String(i + 1).padStart(2, '0')}`,
      ruleType: type,
      org: r.org,
      createdAt: t,
      timestamp: t,
      hostname: a.hostname,
      assetId: a.id,
      severity: s,
      threatId: s === 'critical' || s === 'high' ? `THR-${1001 + (i % 12)}` : undefined,
      fileCreated: t,
      fileMtime: `${(i % 6) + 1} Months`,
      fileAccessed: `${(i % 6) + 1} Months`,
      filePath: paths[i % paths.length],
      fileSize: `${25 + (i % 4) * 12} KB`,
      domain: domains[i % domains.length],
      resolvedIp: `203.0.113.${20 + i}`,
      rule: type === 'YARA' ? yaraRules[i % yaraRules.length] : rules[i % rules.length],
      process: ['powershell.exe', 'rundll32.exe', 'wscript.exe', 'schtasks.exe'][i % 4],
      sha256: `9f2c${(i * 7919).toString(16).padStart(6, '0')}e1b7a04c3d55e8f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d`,
    }
  })
}

type Seed = Omit<HuntResult, 'assets' | 'detections' | 'description'> & { assetCount: number; hits: number }

const seeds: Seed[] = [
  { id: 'HR-201', huntId: 'HNT-101', title: 'Operation WizardOpium', createdAt: iso(1, 12, 4), endedAt: iso(1, 12, 40), startedBy: people[0], org: orgs[0], severity: 'low', huntType: 'Custom hunt', status: 'Cancelled', rulesAdded: 3, query: 'process.name:"wizard.exe" OR file.path:*\\wizard.exe', assetCount: 10, hits: 4 },
  { id: 'HR-202', huntId: 'HNT-102', title: 'Threat IOC', createdAt: iso(1, 9, 30), endedAt: null, startedBy: people[1], org: orgs[1], severity: 'medium', huntType: 'Threat Intelligence', status: 'In progress', progress: { done: 3, total: 10 }, rulesAdded: 4, query: 'dns.question.name:"cdn-update.example"', assetCount: 10, hits: 0 },
  { id: 'HR-203', huntId: 'HNT-103', title: 'APT35', createdAt: iso(2, 16, 10), endedAt: iso(2, 16, 12), startedBy: people[2], org: orgs[2], severity: 'high', huntType: 'Threat Intelligence', status: 'Failed', rulesAdded: 5, query: 'threat.group:"APT35"', assetCount: 6, hits: 0 },
  { id: 'HR-204', huntId: 'HNT-104', title: 'Custom hunt to detect lateral movement', createdAt: iso(2, 11, 0), endedAt: iso(2, 11, 20), startedBy: people[0], org: orgs[3], severity: 'custom', huntType: 'Custom hunt', status: 'Cancelled', rulesAdded: 2, query: 'event.code:4624 AND winlog.logon.type:3', assetCount: 8, hits: 2 },
  { id: 'HR-205', huntId: 'HNT-105', title: 'APT35 · credential theft', createdAt: iso(3, 14, 2), endedAt: iso(3, 22, 43), startedBy: people[3], org: orgs[0], severity: 'medium', huntType: 'Threat Intelligence', status: 'Finished with error(s)', rulesAdded: 4, query: 'process.name:"rundll32.exe" AND process.args:*comsvcs*', assetCount: 50, hits: 27 },
  { id: 'HR-206', huntId: 'HNT-106', title: 'APT30', createdAt: iso(3, 8, 45), endedAt: iso(3, 10, 5), startedBy: people[4], org: orgs[4], severity: 'critical', huntType: 'Threat Intelligence', status: 'Finished', rulesAdded: 6, query: 'threat.group:"APT30"', assetCount: 12, hits: 18 },
  { id: 'HR-207', huntId: 'HNT-107', title: 'New testing hunt', createdAt: iso(4, 13, 30), endedAt: iso(4, 14, 0), startedBy: people[1], org: orgs[5], severity: 'medium', huntType: 'Custom hunt', status: 'Finished', rulesAdded: 2, query: 'file.name:"update.dll"', assetCount: 5, hits: 6 },
  { id: 'HR-208', huntId: 'HNT-108', title: 'Hunt test', createdAt: iso(4, 10, 15), endedAt: iso(4, 10, 25), startedBy: people[2], org: orgs[1], severity: 'high', huntType: 'Custom hunt', status: 'Cancelled', rulesAdded: 1, query: 'process.name:"schtasks.exe"', assetCount: 4, hits: 0 },
  { id: 'HR-209', huntId: 'HNT-109', title: 'Cobalt Strike beacons', createdAt: iso(5, 18, 0), endedAt: iso(5, 19, 10), startedBy: people[0], org: orgs[0], severity: 'critical', huntType: 'Threat Intelligence', status: 'Finished', rulesAdded: 5, query: 'yara.rule:"CobaltStrike_Beacon"', assetCount: 14, hits: 9 },
  { id: 'HR-210', huntId: 'HNT-110', title: 'Suspicious PowerShell downloads', createdAt: iso(5, 9, 12), endedAt: null, startedBy: people[3], org: orgs[2], severity: 'high', huntType: 'Custom hunt', status: 'In progress', progress: { done: 2, total: 5 }, rulesAdded: 3, query: 'process.name:"powershell.exe" AND process.args:*DownloadString*', assetCount: 5, hits: 0 },
  { id: 'HR-211', huntId: 'HNT-111', title: 'Ransomware precursor sweep', createdAt: iso(6, 7, 50), endedAt: iso(6, 9, 30), startedBy: people[4], org: orgs[3], severity: 'high', huntType: 'Threat Intelligence', status: 'Finished with error(s)', rulesAdded: 7, query: 'process.name:"vssadmin.exe" AND process.args:*delete*', assetCount: 20, hits: 11 },
  { id: 'HR-212', huntId: 'HNT-112', title: 'DNS tunnelling check', createdAt: iso(6, 15, 20), endedAt: iso(6, 15, 22), startedBy: people[1], org: orgs[4], severity: 'low', huntType: 'Custom hunt', status: 'Failed', rulesAdded: 2, query: 'dns.question.name:*.files-share.test', assetCount: 3, hits: 0 },
  { id: 'HR-213', huntId: 'HNT-113', title: 'Office macro script hosts', createdAt: iso(12, 11, 5), endedAt: iso(12, 12, 0), startedBy: people[2], org: orgs[5], severity: 'medium', huntType: 'Custom hunt', status: 'Finished', rulesAdded: 3, query: 'process.parent.name:"winword.exe" AND process.name:"wscript.exe"', assetCount: 9, hits: 5 },
  { id: 'HR-214', huntId: 'HNT-114', title: 'Known bad hashes · Q4', createdAt: iso(25, 10, 0), endedAt: iso(25, 10, 45), startedBy: people[0], org: orgs[0], severity: 'custom', huntType: 'Threat Intelligence', status: 'Finished', rulesAdded: 12, query: 'file.hash.sha256:(9f2c* OR 1a2b*)', assetCount: 30, hits: 14 },
]

export const huntResults: HuntResult[] = seeds.map((s, i) => {
  const { assetCount, hits, ...rest } = s
  // A result is one run of a hunt: show the hunt's own name and type (Investigate › Hunting).
  const hunt = hunts.find((h) => h.id === s.huntId)
  if (hunt) {
    rest.title = hunt.name
    rest.huntType = hunt.huntType === 'Threat Intelligence Hunt' ? 'Threat Intelligence' : 'Custom hunt'
  }
  const assets = makeAssets(assetCount, s.status, i * 3)
  const r: HuntResult = { ...rest, description: desc(s.title), assets, detections: [] }
  r.detections = makeDetections(r, hits)
  return r
})

let runSeq = 201 + huntResults.length

/** Adds an "In progress" result for a hunt that was just started (hunt builder · Hunt now). Returns its id. */
export function addHuntRun(input: {
  huntId: string
  title: string
  severity: HuntSeverity
  huntType: HuntType
  org: string
  startedBy: string
  rulesAdded: number
  query: string
  hosts: { id: string; name: string; os: string; ip: string; status: 'Active' | 'Inactive' }[]
}): string {
  while (huntResults.some((r) => r.id === `HR-${runSeq}`)) runSeq++
  const id = `HR-${runSeq++}`
  const { hosts, ...rest } = input
  huntResults.unshift({
    ...rest,
    id,
    description: desc(input.title),
    createdAt: new Date().toISOString(),
    endedAt: null,
    status: 'In progress',
    progress: { done: 0, total: hosts.length },
    assets: hosts.map((h) => ({ id: h.id, hostname: h.name, os: h.os === 'Mac' ? 'macOS' : h.os, ip: h.ip, status: h.status, scan: 'In progress' as const })),
    detections: [],
  })
  return id
}
