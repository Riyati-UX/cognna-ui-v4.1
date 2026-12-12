/**
 * Respond › Case Management dummy data. Ids line up with the rest of the platform:
 * cases CASE-311… (Home uses CASE-311 … CASE-306), threats THR-1001…, assets ast-001…, hunts HNT-101….
 * People and organisations are fictional.
 */
import type { Severity } from '../types'
import { assetsSeed } from '../discover/assetsData'

export type CaseStatus = 'open' | 'in_progress' | 'on_hold' | 'closed'
/** SLA lifecycle as drawn in the Case drawer [3.x] states. */
export type SlaKind = 'on_track' | 'near_breach' | 'breached' | 'met' | 'closed_breached' | 'hold' | 'reopened' | 'not_tracked'
/** Buckets used by the SLA filter ([5.9]) and the SLA pills. */
export type SlaBucket = 'On-Track' | 'Near-Breach' | 'Breached' | 'Met' | 'Not tracked'

export interface CaseSla {
  kind: SlaKind
  /** Target in minutes (by severity). */
  targetMin: number
  /** Minutes elapsed on the clock (excludes customer hold). */
  elapsedMin: number
  /** Customer hold time, minutes. */
  holdMin?: number
  /** Recorded MTTR in minutes once locked (first move to On hold / Closed). */
  mttrMin?: number
}

export interface Analyst {
  id: string
  name: string
  email: string
  initials: string
  /** "COGNNA-MSSP" for MSSP analysts, otherwise the client organisation. */
  org: string
  title: string
}

export interface ThreatRef {
  id: string
  title: string
  severity: Severity
  org: string
  rule: string
  source: string
  /** Case this threat is already linked to (cannot be added to another). */
  linkedCase?: string
}

export interface CaseVerdict {
  threat: string
  disposition: string
  action: string
  decision: string
  approvedBy: string
  at: string
}

export interface CaseRecord {
  id: string
  title: string
  description: string
  resolution?: string
  status: CaseStatus
  severity: Severity
  sla: CaseSla
  org: string
  createdBy: string
  assignee?: string
  createdAt: string
  updatedAt: string
  closedAt?: string
  threats: string[]
  assets: string[]
  hunts: string[]
  tags: string[]
  watchers: string[]
  watching: boolean
  falsePositive?: { by: string; at: string; reason: string }
  verdict?: CaseVerdict
  systemNote?: { title: string; body: string }
  close?: { reason: string; root: string; comment?: string }
  /** Manual case: no alerts linked at creation. */
  manual?: boolean
  /** AI executive summary; null = not generated yet. */
  summary: string | null
  reopened?: boolean
}

export interface CaseFile {
  id: string
  name: string
  type: 'PDF' | 'PNG' | 'JPG' | 'DOCX'
  size: string
  uploader: string
  at: string
  pages?: number
}

export interface CaseComment {
  id: string
  caseId: string
  author: string
  email: string
  initials: string
  at: string
  text: string
  files?: CaseFile[]
}

export type TimelineKind = 'comment' | 'severity' | 'ai' | 'opened' | 'status' | 'assigned' | 'threats'
export interface TimelineEvent {
  id: string
  kind: TimelineKind
  title: string
  at: string
  actor: string
  actorRole: string
  body?: string
  from?: Severity
  to?: Severity
  status?: string
}

export interface AuditRow {
  id: string
  ts: string
  action: string
  target: string
  vendor: string
  initiator: string
  result: 'Succeeded' | 'Failed'
}

export interface LinkedAlert {
  id: string
  rule: string
  source: string
  eventTime: string
  visibleAt: string
  detection: string
  mttrStart?: boolean
  late?: boolean
}

export const MSSP_ORG = 'COGNNA-MSSP'
export const CLIENT_ORG = 'Nexus Financial'
export const organizations = ['Nexus Financial', 'Najd Energy', 'Gulf Retail', 'Nimbus Health', 'Al Noor Bank', 'Acme Health']

export const analysts: Analyst[] = [
  { id: 'u1', name: 'Ahmed Sami', email: 'ahmed.sami@cognna.example', initials: 'AS', org: MSSP_ORG, title: 'SOC Lead · L3' },
  { id: 'u2', name: 'Layla Haddad', email: 'layla.haddad@cognna.example', initials: 'LH', org: MSSP_ORG, title: 'SOC Analyst · L1' },
  { id: 'u3', name: 'Omar Khalid', email: 'omar.khalid@cognna.example', initials: 'OK', org: MSSP_ORG, title: 'Threat Hunter · L3' },
  { id: 'u4', name: 'Khaled Amiri', email: 'khaled.amiri@cognna.example', initials: 'KA', org: MSSP_ORG, title: 'SOC Analyst · L2' },
  { id: 'u5', name: 'Mohammed Rami', email: 'mohammed.rami@cognna.example', initials: 'MR', org: MSSP_ORG, title: 'Incident Responder · L2' },
  { id: 'u6', name: 'Sara Al-Qahtani', email: 'sara.q@nexus-financial.example', initials: 'SQ', org: 'Nexus Financial', title: 'Security Manager' },
  { id: 'u7', name: 'Omar Haddad', email: 'omar.h@nexus-financial.example', initials: 'OH', org: 'Nexus Financial', title: 'IT Security Engineer' },
  { id: 'u8', name: 'Lina Mansour', email: 'lina.m@najd-energy.example', initials: 'LM', org: 'Najd Energy', title: 'SOC Analyst' },
  { id: 'u9', name: 'Yousef Nasser', email: 'yousef.n@gulf-retail.example', initials: 'YN', org: 'Gulf Retail', title: 'IT Manager' },
  { id: 'u10', name: 'Nader Ayhem', email: 'nader.a@nimbus-health.example', initials: 'NA', org: 'Nimbus Health', title: 'Security Engineer' },
  { id: 'u11', name: 'Raed Omar', email: 'raed.o@alnoor-bank.example', initials: 'RO', org: 'Al Noor Bank', title: 'SOC Analyst' },
  { id: 'u12', name: 'Sami Badr', email: 'sami.b@acme-health.example', initials: 'SB', org: 'Acme Health', title: 'IT Administrator' },
]

const threatTitles: [string, Severity, string, string][] = [
  ['Potential reverse shell via suspicious child process', 'critical', 'REVERSE_SHELL_CHILD', 'Endpoint'],
  ['Encoded PowerShell download cradle', 'high', 'POWERSHELL_ENCODED', 'Endpoint'],
  ['Mailbox rule forwarding to external domain', 'medium', 'MAILBOX_RULE_FORWARDING', 'Identity'],
  ['Impossible travel sign-in', 'medium', 'IMPOSSIBLE_TRAVEL', 'Identity'],
  ['Brute-force burst against VPN gateway', 'high', 'VPN_BRUTE_FORCE', 'Network'],
  ['LSA protection disabled via registry', 'high', 'LSA_PROTECTION_OFF', 'Endpoint'],
  ['C2 beacon to Tor exit node', 'critical', 'C2_BEACON_TOR', 'Network'],
  ['Credential dump from LSASS memory', 'critical', 'LSASS_DUMP', 'Endpoint'],
  ['Service stopped with sc.exe by SYSTEM', 'medium', 'SERVICE_TERMINATION', 'Endpoint'],
  ['Public S3 bucket policy change', 'low', 'S3_PUBLIC_POLICY', 'Cloud'],
  ['Outdated TLS handshake on legacy app', 'info', 'TLS_LEGACY', 'Network'],
  ['Phishing link clicked from HR-themed email', 'medium', 'PHISHING_CLICK', 'Email'],
]

/** THR-1001 … THR-1036, three per organisation slice. */
export const threats: ThreatRef[] = Array.from({ length: 36 }, (_, i) => {
  const [title, severity, rule, source] = threatTitles[i % threatTitles.length]
  return {
    id: `THR-${1001 + i}`,
    title,
    severity,
    rule,
    source,
    org: organizations[Math.floor(i / 6) % organizations.length],
    linkedCase: i % 9 === 8 ? `CASE-${300 - i}` : undefined,
  }
})

/** Host names come from Discover › Assets Management so a case's asset link lands on the same host. */
export const assetNames: Record<string, string> = Object.fromEntries(assetsSeed.map((a) => [a.id, a.hostname]))

export const allTags = ['False Positive', 'True Positive', 'Benign', 'Duplicate', 'Existing', 'Need Further Investigation', 'Testing', 'Finance', 'Sales', 'Ransomware', 'Phishing']

const titles = [
  'Ransomware precursor on finance subnet',
  'Credential stuffing on customer portal',
  'Insider data access anomaly',
  'Phishing campaign — HR themed',
  'Misconfigured S3 bucket',
  'Outdated TLS on legacy app',
  'Ransomware pre-deployment activity detected',
  'C2 beacon from FIN-SRV-02',
  'LSA protection disabled on staging host',
  'VPN gateway brute-force burst',
  'Mailbox forwarding rule to external domain',
  'Encoded PowerShell on FIN-WS-042',
  'Impossible travel for j.morales',
  'Service termination via sc.exe',
  'Credential dump attempt on WIN-FIN-0231',
]

const statuses: CaseStatus[] = ['in_progress', 'open', 'on_hold', 'on_hold', 'closed', 'closed', 'open', 'in_progress', 'closed', 'in_progress', 'open', 'closed', 'in_progress', 'closed', 'on_hold']
const severities: Severity[] = ['critical', 'high', 'medium', 'medium', 'low', 'info', 'critical', 'high', 'medium', 'high', 'low', 'critical', 'medium', 'high', 'low']
/** SLA targets by severity (minutes). */
export const slaTarget: Record<Severity, number> = { critical: 120, high: 360, medium: 720, low: 1440, info: 2880 }

function slaFor(i: number, status: CaseStatus, severity: Severity): CaseSla {
  const targetMin = slaTarget[severity]
  if (i % 13 === 12) return { kind: 'not_tracked', targetMin, elapsedMin: 0 }
  if (status === 'closed') {
    const breached = i % 4 === 1
    const mttr = breached ? targetMin + 90 + (i % 5) * 10 : Math.round(targetMin * 0.6) + (i % 7) * 4
    return { kind: breached ? 'closed_breached' : 'met', targetMin, elapsedMin: mttr, mttrMin: mttr, holdMin: 0 }
  }
  if (status === 'on_hold') {
    const mttr = Math.round(targetMin * 0.55)
    return { kind: i % 3 === 0 ? 'reopened' : 'hold', targetMin, elapsedMin: mttr + 30, holdMin: 196 + i * 11, mttrMin: mttr }
  }
  const r = i % 4
  if (r === 1) return { kind: 'breached', targetMin, elapsedMin: targetMin + 85 + i }
  if (r === 3) return { kind: 'near_breach', targetMin, elapsedMin: Math.round(targetMin * 0.84) }
  return { kind: 'on_track', targetMin, elapsedMin: Math.round(targetMin * (0.25 + (i % 4) * 0.1)) }
}

const people = ['Ahmed Sami', 'Layla Haddad', 'Omar Khalid', 'Khaled Amiri', 'Mohammed Rami', 'Sara Al-Qahtani', 'Omar Haddad']
const iso = (dayOffset: number, h: number, m: number) => new Date(Date.UTC(2026, 11, 11 - dayOffset, h, m)).toISOString()

/** Home's six cases first (same ids, titles, severity and owners), then generated history. */
const homeSeed: Partial<CaseRecord>[] = [
  { status: 'in_progress', severity: 'critical', assignee: 'Sara Al-Qahtani' },
  { status: 'open', severity: 'high', assignee: 'Omar Haddad' },
  { status: 'on_hold', severity: 'medium', assignee: 'Lina Mansour' },
  { status: 'on_hold', severity: 'medium', assignee: 'Yousef Nasser' },
  { status: 'closed', severity: 'low', assignee: 'Sara Al-Qahtani' },
  { status: 'closed', severity: 'info', assignee: 'Omar Haddad' },
]

export const casesSeed: CaseRecord[] = Array.from({ length: 42 }, (_, i): CaseRecord => {
  const id = `CASE-${311 - i}`
  const seed = homeSeed[i] ?? {}
  const status = seed.status ?? statuses[i % statuses.length]
  const severity = seed.severity ?? severities[i % severities.length]
  const org = i < 6 ? CLIENT_ORG : organizations[i % organizations.length]
  const orgThreats = threats.filter((t) => t.org === org && !t.linkedCase)
  const tCount = 1 + (i % 3)
  const createdAt = iso(Math.floor(i / 3), 6 + (i % 12), (i * 7) % 60)
  const closed = status === 'closed'
  const manual = i % 11 === 10
  return {
    id,
    title: titles[i % titles.length] + (i >= titles.length ? ` · ${org}` : ''),
    description:
      'An alert was triggered due to a service termination event on FIN-SRV-02. The event involves the use of the Service Control tool (sc.exe) to stop the UDCInstallerService by SYSTEM.',
    resolution: closed ? 'Host isolated, persistence removed and credentials for the affected service account rotated. No further activity seen for 24 hours.' : undefined,
    status,
    severity,
    sla: slaFor(i, status, severity),
    org,
    createdBy: i % 4 === 0 ? 'Cognna AI' : people[(i + 2) % people.length],
    assignee: seed.assignee ?? (i % 6 === 5 ? undefined : people[i % people.length]),
    createdAt,
    updatedAt: iso(Math.floor(i / 3), 8 + (i % 12), (i * 11) % 60),
    closedAt: closed ? iso(Math.floor(i / 3) - 0, 10 + (i % 10), (i * 13) % 60) : undefined,
    threats: manual ? [] : [...orgThreats.slice(i % Math.max(1, orgThreats.length)), ...orgThreats].slice(0, tCount).map((t) => t.id).concat(orgThreats.length ? [] : [`THR-${1001 + (i % 36)}`]),
    assets: [`ast-00${1 + (i % 8)}`, ...(i % 2 ? [`ast-00${1 + ((i + 3) % 8)}`] : [])],
    hunts: i % 3 === 0 ? [`HNT-${101 + (i % 9)}`] : [],
    tags: i % 3 === 2 ? [] : i % 3 === 0 ? ['False Positive', 'Testing', 'Finance', 'Ransomware'] : ['True Positive', 'Benign'],
    watchers: ['Khaled Amiri', 'Layla Haddad', 'Omar Khalid', 'Mohammed Rami', 'Sami Badr'].slice(0, 2 + (i % 4)),
    watching: i % 2 === 0,
    falsePositive: i % 5 === 0 ? { by: 'Omar Khalid', at: iso(Math.floor(i / 3), 9, 12), reason: 'Scheduled maintenance by the IT team; change ticket CHG-4471 approved.' } : undefined,
    verdict:
      i % 4 === 0 && !manual
        ? { threat: `THR-${1001 + (i % 36)}`, disposition: 'Confirmed Incident', action: 'CREATE CASE', decision: 'Confirmed as proposed', approvedBy: 'Layla Haddad', at: '26 Oct, 10:30 UTC' }
        : undefined,
    systemNote: closed && i % 6 === 4 ? { title: 'System - Closed', body: 'Resolved as Benign due to 14 days of client inactivity.' } : undefined,
    close: closed ? { reason: i % 2 ? 'False Positive' : 'Infrastructure issue', root: i % 2 ? 'Legit action' : 'System blocked' } : undefined,
    manual,
    summary:
      i % 3 === 1
        ? null
        : 'On 21 October 2026, a high-severity alert was generated by the Cognna Detect Threat platform for the organization ' +
          org +
          '. The alert indicated that Local Security Authority (LSA) Protection was disabled on the host WIN-FIN-0231 via a registry modification. This action is a known defense evasion technique used by adversaries to gain access to credentials stored in memory. The initial detection occurred at approximately 18:06 Asia/Riyadh time.',
    reopened: i % 3 === 0 && status === 'on_hold',
  }
}).map((c, i) => (i < 6 ? { ...c, title: titles[i] } : c))

/* A threat that is "already linked" must sit in that case (and the case must exist), so both directions resolve. */
for (const t of threats) {
  if (!t.linkedCase) continue
  const c = casesSeed.find((x) => x.id === t.linkedCase && !x.manual)
  if (c) c.threats = [...new Set([...c.threats, t.id])]
  else t.linkedCase = undefined
}

export const fullSummary = [
  '1.0 Executive Summary: On 21 October 2026, a high-severity alert was generated by the Cognna Detect Threat platform for the organization. Containment completed within the SLA target.',
  '2.0 Incident Overview and Key Metrics: The alert indicated that Local Security Authority (LSA) Protection was disabled on the host WIN-FIN-0231 via a registry modification. 3 related alerts share the C2 IP 203.0.113.47.',
  '3.0 Impact: One workstation and one service account were affected. No data exfiltration was observed in the proxy and DLP logs.',
  '4.0 Recommendations: Isolate FIN-WS-042, reset credentials for j.morales, block 203.0.113.47 on the perimeter firewall and re-enable LSA protection through Group Policy.',
]

export function seedComments(caseId: string): CaseComment[] {
  const files: CaseFile[] = [
    { id: 'f1', name: 'Latest-hostname-screenshot.png', type: 'PNG', size: '1.2 MB', uploader: 'Ahmed.S', at: '25.11.2026 | 08:23' },
    { id: 'f2', name: 'Latest-Rulefile-host.pdf', type: 'PDF', size: '340 KB', uploader: 'Ahmed.S', at: '25.11.2026 | 08:23', pages: 4 },
  ]
  return [
    { id: `${caseId}-c1`, caseId, author: 'Mohammed Rami', email: 'mohammed.rami@cognna.example', initials: 'MR', at: '2026-12-11T08:23:00Z', text: 'Confirmed C2 beacon to 203.0.113.47 from FIN-SRV-02. Isolating the host and escalating to IR — @Omar Khalid please review the EDR process tree.' },
    { id: `${caseId}-c2`, caseId, author: 'Layla Haddad', email: 'layla.haddad@cognna.example', initials: 'LH', at: '2026-12-11T07:10:00Z', text: 'Attached the screenshot of the hostname and the rule file used for the detection.', files },
    { id: `${caseId}-c3`, caseId, author: 'Omar Khalid', email: 'omar.khalid@cognna.example', initials: 'OK', at: '2026-12-10T21:45:00Z', text: 'Process tree reviewed. The parent process is a signed updater, but the command line is encoded. Keeping the case open.' },
    { id: `${caseId}-c4`, caseId, author: 'Khaled Amiri', email: 'khaled.amiri@cognna.example', initials: 'KA', at: '2026-12-10T18:02:00Z', text: 'Customer notified by email; waiting for the maintenance window confirmation.' },
    { id: `${caseId}-c5`, caseId, author: 'Ahmed Sami', email: 'ahmed.sami@cognna.example', initials: 'AS', at: '2026-12-10T16:40:00Z', text: 'Case opened from the AI verdict on the linked threat. Assigned to the Tier 2 queue.' },
  ]
}

export function seedAttachments(caseId: string): CaseFile[] {
  const names = ['incident-report.pdf', 'hostname-screenshot.png', 'edr-process-tree.png', 'firewall-export.pdf', 'timeline-notes.docx', 'memory-strings.png']
  return Array.from({ length: 12 }, (_, i) => {
    const n = names[i % names.length]
    const type = n.endsWith('pdf') ? 'PDF' : n.endsWith('docx') ? 'DOCX' : 'PNG'
    return {
      id: `${caseId}-a${i + 1}`,
      name: `${caseId}_${n}`,
      type,
      size: type === 'PDF' ? '2.4 MB' : type === 'DOCX' ? '86 KB' : '1.2 MB',
      uploader: people[i % people.length],
      at: `${String(25 - (i % 5)).padStart(2, '0')}.11.2026 | 08:${String(10 + i).padStart(2, '0')}`,
      pages: type === 'PDF' ? 12 : undefined,
    }
  })
}

export function seedTimeline(c: CaseRecord): TimelineEvent[] {
  const base: TimelineEvent[] = [
    { id: 't1', kind: 'comment', title: 'Comment added', at: 'Today · 10:42 AST', actor: 'Layla Haddad', actorRole: 'SOC Analyst · L1', body: 'Confirmed C2 beacon to 203.0.113.47 from FIN-SRV-02. Isolating the host and escalating to IR — @Omar Khalid please review the EDR process tree.' },
    { id: 't2', kind: 'severity', title: 'Severity raised', at: 'Today · 09:58 AST', actor: 'Omar Khalid', actorRole: 'Threat Hunter · L3', from: 'medium', to: 'high' },
    { id: 't3', kind: 'ai', title: 'Cognna AI triage', at: '10 Dec · 23:14 AST', actor: 'Cognna AI', actorRole: 'Automated triage', body: '3 related alerts share the C2 IP 203.0.113.47 (known C2 relay). Suggested next step: block the IP at the perimeter firewall and reset credentials for j.morales.' },
    { id: 't4', kind: 'opened', title: 'Case opened', at: '10 Dec · 23:12 AST', actor: 'Splunk ES', actorRole: 'Correlation rule · C2 beacon', status: 'Open' },
  ]
  const earlier: TimelineEvent[] = Array.from({ length: 18 }, (_, i) => ({
    id: `te${i}`,
    kind: (['assigned', 'threats', 'status'] as const)[i % 3],
    title: ['Case assigned', 'Threats linked', 'Status changed'][i % 3],
    at: `${10 - Math.floor(i / 6)} Dec · ${String(22 - (i % 12)).padStart(2, '0')}:0${i % 10} AST`,
    actor: people[i % people.length],
    actorRole: 'SOC Analyst',
    body: [`Assigned to ${c.assignee ?? 'Unassigned'}`, `${c.threats[0] ?? 'THR-1001'} linked to the case`, 'Open → In progress'][i % 3],
  }))
  return [...base, ...earlier]
}

export function seedAudit(): AuditRow[] {
  const actions = ['Block domain', 'Restart', 'Quarantine', 'Isolate host', 'Reset password']
  const vendors = ['Palo Alto NGFW', 'Cisco Umbrella', 'CrowdStrike Falcon', 'Microsoft Entra ID']
  const targets = ['malicious.example', 'FIN-WS-042', 'WIN-FIN-0231', 'j.morales', 'FIN-SRV-02']
  return Array.from({ length: 22 }, (_, i) => ({
    id: `au${i}`,
    ts: `2026-12-${String(11 - Math.floor(i / 6)).padStart(2, '0')} ${String(13 - (i % 6)).padStart(2, '0')}:0${i % 10}:56`,
    action: actions[i % actions.length],
    target: targets[i % targets.length],
    vendor: vendors[i % vendors.length],
    initiator: people[i % people.length],
    result: i % 3 === 1 ? 'Failed' : 'Succeeded',
  }))
}

export function seedLinkedAlerts(c: CaseRecord): LinkedAlert[] {
  if (c.manual) return []
  return c.threats.map((t, i) => ({
    id: t,
    rule: threats.find((x) => x.id === t)?.rule ?? 'MAILBOX_RULE_FORWARDING',
    source: threats.find((x) => x.id === t)?.source ?? 'Identity',
    eventTime: '26 Oct, 09:03 UTC',
    visibleAt: '26 Oct, 09:10 UTC',
    detection: '7m',
    mttrStart: i === 0,
    late: i > 0,
  }))
}

/* ---------- Reasoning trail (one recorded trail, reused for every case filed from a verdict) ---------- */
export interface Coverage {
  state: 'LAGGING' | 'LIVE' | 'ERROR'
  name: string
  source: string
  relied: boolean
  note: string
  absence: string
  measured: string
}
export interface ClaimProbe {
  step: number
  claim: string
  verdict: 'RAN, EMPTY' | 'REFUTED' | 'CONFIRMED'
  how: string
  howSteps?: number[]
  result: string
  source: string
}
export const reasoningTrail = {
  override: 'This case was filed after an analyst override: Confirmed Incident · Create case. Cites Step 5.',
  gapNote: 'GAP-5: whether the analyst’s reason shows here, and to whom, is not decided.',
  verdict: { disposition: 'False Positive', action: 'Confirmed Incident', confidence: 'LOW', cap: 'capped: Degraded identity', reason: 'Directory audit events for 02:00–02:30 UTC are missing.' },
  coverageSummary:
    '4 coverage gaps: secops:category/authentication (LAGGING), itsm:servicenow.change (NOT_MAPPABLE), defender:api.machineactions (ERROR), secops:category/network (TEXT_ONLY). Absent by design: elastic:logs-endpoint.events.registry.',
  coverage: [
    { state: 'LAGGING', name: 'Google SecOps · Authentication', source: 'secops:category/authentication', relied: true, note: 'Events arrive 40–55 minutes late. History is complete; the last hour is not.', absence: 'An empty result here does not count as absence.', measured: 'Measured 26 Oct 08:25 UTC' },
    { state: 'LIVE', name: 'ServiceNow · Change tickets', source: 'itsm:servicenow.change', relied: true, note: 'Tickets name configuration items, not hostnames, so a missing ticket for a host is weak evidence.', absence: 'An empty result here does not count as absence.', measured: 'Measured 26 Oct 08:25 UTC' },
    { state: 'ERROR', name: 'Microsoft Defender · Device actions API', source: 'defender:api.machineactions', relied: false, note: 'The API timed out on 3 of the last 5 calls.', absence: 'An empty result here does not count as absence.', measured: 'Measured 26 Oct 08:25 UTC' },
  ] as Coverage[],
  gap4: 'GAP-4: no producer writes this declaration yet. Shape follows the CPB-218 draft.',
  evaluation: { outcome: 'accept', tier: '1', spot: '1/1 matched' },
  entities: [
    { kind: 'Alert group', name: 'ALR-77410' },
    { kind: 'File', name: 'ls.dmp' },
    { kind: 'Host', name: assetNames['ast-004'], asset: 'ast-004' },
    { kind: 'Account', name: 'svc-fin-app' },
    { kind: 'Process', name: 'procdump64.exe' },
  ],
  relations: ['raised on', 'wrote', 'signed in to', 'ran', 'source of'],
  steps: ['Catalogue Check', 'Prior Work', 'Parse Group', 'Evidence pull', 'Interpret', 'Refute probes'],
  stepsNote: 'accept-with-corrections · tier 3',
  probes: [
    { step: 7, claim: '—', verdict: 'RAN, EMPTY', how: 'servicenow.changes(ci="WIN-FIN-0231", window="2026-10-26T06:00Z/2026-10-26T10:00Z", state="approved")', result: 'No approved change covers the host in the window.', source: 'itsm:servicenow.change' },
    { step: 7, claim: 'IT collected the dump as sanctioned troubleshooting.', verdict: 'REFUTED', how: '', howSteps: [7, 7, 7], result: 'No change ticket and no deployment parent. The Defender check errored and is not counted.', source: 'agent' },
    { step: 7, claim: 'The 3 alerts are one activity: one host, one process, within 4 minutes.', verdict: 'CONFIRMED', how: '', howSteps: [3], result: 'No alert in the group comes from another host.', source: 'agent' },
  ] as ClaimProbe[],
  wouldChange: 'An approved change or IT ticket naming svc-fin-app for crash-dump collection on WIN-FIN-0231 would move this to Expected-Authorized.',
}

export const closeReasons: Record<string, string[]> = {
  'Infrastructure issue': ['System blocked', 'Unknown', 'Other'],
  'False Positive': ['Legit action', 'Similar case is already under investigation', 'Other'],
  Duplicate: ['Similar case is already under investigation', 'Other'],
  'Employee error': ['Human error', 'Other'],
  'External attack': ['System blocked', 'Unknown', 'Other'],
  None: ['Unknown', 'Other'],
}
