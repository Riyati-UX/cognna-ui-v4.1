/**
 * Home / Overview dummy data (Dashboard UI v4, section 220:2).
 * Values for "Last 7 days" are the Figma values; longer ranges scale them so the
 * date filter visibly changes every KPI, the score and the charts.
 */
import type { Severity } from '../types'

export type DateRange = '7d' | '30d' | '60d' | '90d'
export const dateRanges: { id: DateRange; label: string; period: string }[] = [
  { id: '7d', label: 'Last 7 days', period: 'last 7 days' },
  { id: '30d', label: 'Last 30 days', period: 'last 30 days' },
  { id: '60d', label: 'Last 60 days', period: 'last 60 days' },
  { id: '90d', label: 'Last 90 days', period: 'last 90 days' },
]
export const rangeScale: Record<DateRange, number> = { '7d': 1, '30d': 3.6, '60d': 6.9, '90d': 10.2 }

export type HomeKpiId =
  | 'raw-telemetry'
  | 'new-threats'
  | 'new-cases'
  | 'new-vulnerabilities'
  | 'assets-at-risk'
  | 'potential-threats'
  | 'active-cases'
  | 'top-software'

/** Where each KPI's "View all" / action goes (the real module pages). */
export const kpiTargets: Record<HomeKpiId, string> = {
  'raw-telemetry': '/discover/data-stream',
  'new-threats': '/detect/threats?status=new',
  'new-cases': '/respond/cases?kpi=open',
  'new-vulnerabilities': '/discover/vulnerability-management/vulnerabilities',
  'assets-at-risk': '/discover/assets',
  'potential-threats': '/detect/threats',
  'active-cases': '/respond/cases?kpi=in_progress',
  'top-software': '/discover/vulnerability-management/software',
}

export interface HomeKpi {
  id: HomeKpiId
  label: string
  value: number
  caption: string
  column: 'left' | 'right'
}

export const homeKpis: HomeKpi[] = [
  { id: 'raw-telemetry', label: 'Raw Telemetry', value: 1.2e9, caption: 'Logs ingested', column: 'left' },
  { id: 'new-threats', label: 'New Threats', value: 9, caption: 'Threats detected', column: 'left' },
  { id: 'new-cases', label: 'New Cases', value: 150, caption: 'Cases reported', column: 'left' },
  { id: 'new-vulnerabilities', label: 'New Vulnerabilities', value: 33, caption: 'Observed vulnerabilities', column: 'left' },
  { id: 'assets-at-risk', label: 'Assets at Risk', value: 520, caption: 'Critical assets', column: 'right' },
  { id: 'potential-threats', label: 'Potential Threats', value: 90, caption: 'Critical threats', column: 'right' },
  { id: 'active-cases', label: 'Active Cases', value: 150, caption: 'Cases', column: 'right' },
  { id: 'top-software', label: 'Top Software', value: 33, caption: 'New software', column: 'right' },
]

/* ---------- KPI detail (Popover content: "Pattern / Home / KPI detail") ---------- */

export type KpiDetail =
  | {
      kind: 'donut'
      total: number
      unit: string
      centerLabel: string
      delta: number
      goodWhenDown: boolean
      segments: { key: string; label: string; value: number; color: string }[]
      action: string
    }
  | {
      kind: 'meter'
      total: number
      unit: string
      delta: number
      goodWhenDown: boolean
      segments: { key: string; label: string; value: number; color: string }[]
      action: string
    }
  | {
      kind: 'table'
      total: number
      unit: string
      delta: number
      goodWhenDown: boolean
      columns: [string, string, string]
      rows: { name: string; severity?: Severity; value: string }[]
      footer: string
    }

const sev = (k: Exclude<Severity, 'info'>) => `var(--severity-${k}-solid)`

export const kpiDetails: Record<HomeKpiId, KpiDetail> = {
  'new-threats': {
    kind: 'donut',
    total: 250,
    unit: 'Threats detected',
    centerLabel: 'Threats',
    delta: 5.14,
    goodWhenDown: true,
    segments: [
      { key: 'critical', label: 'Critical', value: 23, color: sev('critical') },
      { key: 'high', label: 'High', value: 41, color: sev('high') },
      { key: 'medium', label: 'Medium', value: 78, color: sev('medium') },
      { key: 'low', label: 'Low', value: 96, color: sev('low') },
      { key: 'custom', label: 'Custom', value: 12, color: 'var(--chart-8)' },
    ],
    action: 'View all threats',
  },
  'new-cases': {
    kind: 'donut',
    total: 150,
    unit: 'Cases reported',
    centerLabel: 'Cases',
    delta: -3.2,
    goodWhenDown: true,
    segments: [
      { key: 'critical', label: 'Critical', value: 12, color: sev('critical') },
      { key: 'high', label: 'High', value: 28, color: sev('high') },
      { key: 'medium', label: 'Medium', value: 54, color: sev('medium') },
      { key: 'low', label: 'Low', value: 46, color: sev('low') },
      { key: 'custom', label: 'Custom', value: 10, color: 'var(--chart-8)' },
    ],
    action: 'View all cases',
  },
  'raw-telemetry': {
    kind: 'donut',
    total: 1.2e9,
    unit: 'Logs ingested',
    centerLabel: 'Logs',
    delta: 5.14,
    goodWhenDown: false,
    segments: [
      { key: 'firewall', label: 'Firewall', value: 452e6, color: 'var(--chart-1)' },
      { key: 'edr', label: 'EDR', value: 318e6, color: 'var(--chart-2)' },
      { key: 'identity', label: 'Identity', value: 246e6, color: 'var(--chart-3)' },
      { key: 'cloud', label: 'Cloud', value: 184e6, color: 'var(--chart-4)' },
    ],
    action: 'Open Data Stream',
  },
  'new-vulnerabilities': {
    kind: 'table',
    total: 33,
    unit: 'Observed vulnerabilities',
    delta: 5.14,
    goodWhenDown: true,
    columns: ['CVE ID', 'Severity', 'Assets'],
    rows: [
      { name: 'CVE-2024-3400', severity: 'critical', value: '9' },
      { name: 'CVE-2024-21887', severity: 'critical', value: '6' },
      { name: 'CVE-2023-4966', severity: 'high', value: '6' },
    ],
    footer: 'View all 33 vulnerabilities',
  },
  'assets-at-risk': {
    kind: 'table',
    total: 520,
    unit: 'Critical assets',
    delta: 5.14,
    goodWhenDown: true,
    columns: ['Asset', 'Risk', 'Findings'],
    rows: [
      { name: 'SRV-DC-01.gulfretail.local', severity: 'critical', value: '14' },
      { name: 'FIN-WS-042', severity: 'critical', value: '11' },
      { name: 'DB-PROD-ORA-02', severity: 'high', value: '9' },
    ],
    footer: 'View all assets at risk',
  },
  'potential-threats': {
    kind: 'table',
    total: 90,
    unit: 'Critical threats',
    delta: -2.4,
    goodWhenDown: true,
    columns: ['Threat', 'Severity', 'ID'],
    rows: [
      { name: 'Brute-force on VPN gateway', severity: 'critical', value: 'THR-1001' },
      { name: 'Suspicious PowerShell child', severity: 'critical', value: 'THR-1003' },
      { name: 'Impossible travel sign-in', severity: 'high', value: 'THR-1004' },
    ],
    footer: 'View all threat logs',
  },
  'active-cases': {
    kind: 'meter',
    total: 150,
    unit: 'Active cases',
    delta: 5.14,
    goodWhenDown: true,
    // Status colours: Open / In progress = blue family, On hold = violet per Figma meter series.
    segments: [
      { key: 'open', label: 'Open', value: 92, color: 'var(--chart-1)' },
      { key: 'in_progress', label: 'In progress', value: 46, color: 'var(--chart-2)' },
      { key: 'on_hold', label: 'On hold', value: 12, color: 'var(--chart-3)' },
    ],
    action: 'View all cases',
  },
  'top-software': {
    kind: 'table',
    total: 33,
    unit: 'New software',
    delta: 5.14,
    goodWhenDown: false,
    columns: ['Software', '', 'Assets'],
    rows: [
      { name: 'Google Chrome', value: '50' },
      { name: 'Microsoft Teams', value: '30' },
      { name: 'AnyDesk', value: '24' },
    ],
    footer: 'View all software',
  },
}

/* ---------- Score ---------- */

export const clientScore = { score: 9, delta: -5.14 }

/** ?risk=low|medium|high|critical previews the four Figma score frames. */
export const riskPreview: Record<string, number> = { low: 9, medium: 30, high: 60, critical: 82 }

export interface OrgRiskSegment {
  key: Exclude<Severity, 'info'>
  label: string
  orgs: number
  avgScore: number
}
export const orgRisk = {
  avgScore: 74,
  organizations: 80,
  delta: -5.14,
  segments: [
    { key: 'low', label: 'Low', orgs: 15, avgScore: 14 },
    { key: 'medium', label: 'Medium', orgs: 10, avgScore: 44 },
    { key: 'high', label: 'High', orgs: 22, avgScore: 68 },
    { key: 'critical', label: 'Critical', orgs: 33, avgScore: 82 },
  ] as OrgRiskSegment[],
}

/* ---------- AI Insights ---------- */

export interface Insight {
  id: string
  title: string
  description: string
  effort: string
  category: string
  impact: 'Low' | 'Medium' | 'High' | 'Critical'
}

export const insights: Insight[] = [
  { id: 'i1', title: 'Enable Multi-Factor Auth.', description: 'Enable MFA for all user accounts to enhance security and prevent unauthorized access.', effort: '2-3 hrs', category: 'Identity & Access', impact: 'Low' },
  { id: 'i2', title: 'Review Cloud Storage Permissions', description: 'Review and update access permissions for cloud storage buckets to prevent data leaks.', effort: '1-2 hrs', category: 'Cloud Security', impact: 'High' },
  { id: 'i3', title: 'Patch PAN-OS CVE-2024-3400', description: 'Upgrade GlobalProtect gateways on FW-EDGE-02 to close the actively exploited command-injection flaw.', effort: '1 hr', category: 'Vulnerability', impact: 'Critical' },
  { id: 'i4', title: 'Rotate stale service-account keys', description: '12 service-account keys are older than 180 days; rotate them and remove unused ones.', effort: '3-4 hrs', category: 'Identity & Access', impact: 'Medium' },
  { id: 'i5', title: 'Enable EDR on 14 unmanaged hosts', description: '14 Windows hosts in the Finance VLAN have no EDR agent reporting to Cognna.', effort: '2-3 hrs', category: 'Endpoint', impact: 'Low' },
  { id: 'i6', title: 'Block legacy authentication', description: 'Legacy IMAP/POP sign-ins bypass MFA for 37 mailboxes; block them with a conditional-access policy.', effort: '1 hr', category: 'Identity & Access', impact: 'High' },
]

/* ---------- Cognna AI ---------- */

export const aiSuggestions = [
  'Tell me about the latest medium alert the kibana logs',
  'When was the user “John.Doe” created?',
  'List all the storage assets in my organization',
  'Generate the vulnerability reports for the last month',
  'What is most critical alert that need my attention?',
  'What is overall risk score for my organization?',
]

export const aiAnswers: { match: RegExp; answer: string }[] = [
  {
    match: /cve-2024-3400|pan-os|assets were hit/i,
    answer:
      '3 firewalls run a vulnerable PAN-OS version for CVE-2024-3400 (GlobalProtect command injection, CVSS 10.0): FW-EDGE-02, FW-EDGE-03 and FW-DR-01. FW-EDGE-02 shows exploitation attempts from 45.77.89.120 on 12 Nov. Recommended: upgrade to PAN-OS 11.1.2-h3 and block 45.77.89.120.',
  },
  {
    match: /insights on case-2041|case-2041/i,
    answer:
      'CASE-311 (Ransomware precursor investigation, 7 linked alerts, Critical, In progress) has 3 new insights: 1) FW-EDGE-02 was probed again from 45.77.89.120 at 09:12. 2) FIN-WS-042 ran an encoded PowerShell download cradle 4 minutes later. 3) j.alharbi signed in from a new country. Recommended: isolate FIN-WS-042 and reset j.alharbi’s credentials.',
  },
  {
    match: /open a case/i,
    answer:
      'Case CASE-311 “CVE-2024-3400 exploitation attempts on FW-EDGE-02” is open with Critical severity and assigned to SOC Tier 2.',
  },
  {
    match: /risk score|cognna score|explain/i,
    answer:
      'Your Cognna Score is 9/100 (Low Risk), down 5.14% from last week. The biggest contributors are 33 new vulnerabilities (CVE-2024-3400 on 3 firewalls) and 14 hosts without EDR. Patching the firewalls would lower the score by about 3 points.',
  },
  {
    match: /fix first|prioriti|what should i/i,
    answer:
      'Start with these three, in order: 1) Upgrade FW-EDGE-02, FW-EDGE-03 and FW-DR-01 to PAN-OS 11.1.2-h3 (CVE-2024-3400 is being exploited). 2) Enable MFA for the 41 accounts without it. 3) Deploy EDR to the 14 uncovered hosts. Together they would lower your score by about 6 points.',
  },
  {
    match: /critical alert|attention/i,
    answer:
      'The most urgent item is THR-1001: a brute-force burst against the VPN gateway (2,140 failed sign-ins in 20 minutes from 6 IPs). It is linked to CASE-310 and still Open.',
  },
]

export const aiFallback =
  'I looked across the last 7 days of telemetry for Gulf Retail. I found 9 new threats, 150 new cases and 33 new vulnerabilities; nothing else matches your question yet. Try asking about a specific asset, user or CVE.'

export const chatHistory = [
  { group: 'Today', items: [
    { id: 'h1', title: 'Brief Check-In and Assistance Offer', preview: 'Isolate FIN-WS-042 first, then…', time: '4:33 PM', unread: 2 },
    { id: 'h2', title: 'Brief Check-In and Assistance Offer', preview: '3 PAN-OS firewalls are affected…', time: '11:02 AM' },
  ] },
  { group: 'Thursday', items: [
    { id: 'h3', title: 'Brief Check-In and Assistance Offer', preview: 'Step 3: reset j.alharbi credentials…', time: 'Tue' },
    { id: 'h4', title: 'Brief Check-In and Assistance Offer', preview: '12 users clicked the link in…', time: 'Tue' },
  ] },
  { group: 'Wednesday', items: [
    { id: 'h5', title: 'Brief Check-In and Assistance Offer', preview: 'MTTR improved 18 % week over…', time: 'Sun' },
    { id: 'h6', title: 'Brief Check-In and Assistance Offer', preview: 'The app “DocSign Pro” requested…', time: 'Sat' },
  ] },
]
