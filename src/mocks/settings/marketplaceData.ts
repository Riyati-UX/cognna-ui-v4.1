/**
 * Dummy data for Marketplace (Figma "Home / MarketPlace — DS v4", 242:191204).
 * Fictional orgs and people only.
 */
export type OfferCategory = 'compliance' | 'testing' | 'protection' | 'monitoring' | 'advanced'
export type OfferStatus = 'available' | 'requested' | 'active' | 'completed'
export type OfferIconKey = 'compliance' | 'testing' | 'protection' | 'monitoring' | 'advanced'
export type ReportType = 'va' | 'gap'

export const offerCategories: { id: OfferCategory; label: string }[] = [
  { id: 'compliance', label: 'Compliance & Risk' },
  { id: 'testing', label: 'Security Testing' },
  { id: 'protection', label: 'Protection & Hardening' },
  { id: 'monitoring', label: 'Monitoring & Response' },
  { id: 'advanced', label: 'Advanced Security' },
]

export interface OfferFact {
  label: string
  value: string
}

export interface Offer {
  id: string
  name: string
  category: OfferCategory
  summary: string
  overview: string
  included: string[]
  /** Delivery time, Deliverable, Retest / Follow-up (the 4th fact is Pricing or Requested by). */
  facts: OfferFact[]
  pricing: string
  provider: string
  status: OfferStatus
  requestedBy?: string
  requestedOn?: string
  startedOn?: string
  completedOn?: string
  /** Banner body while the service is active. */
  activeNote?: string
  report?: ReportType
}

const pricing = 'Quoted after scoping'
const provider = 'Cognna Services'

export const offersSeed: Offer[] = [
  {
    id: 'gap-assessment',
    name: 'Gap Assessment',
    category: 'compliance',
    summary: 'Measure your controls against SAMA, NCA and ISO 27001 and get a prioritized remediation plan.',
    overview:
      'Consultants map your current controls to SAMA MVC, CRFR and NCA CSF, score each control and give you a prioritized plan to close the gaps.',
    included: ['Control mapping to your chosen frameworks', 'Evidence review inside Cognna', 'Compliance score per framework', 'Prioritized remediation plan'],
    facts: [
      { label: 'Delivery time', value: '3–4 weeks' },
      { label: 'Deliverable', value: 'Report in Cognna' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'completed',
    requestedBy: 'Ahmed S.',
    requestedOn: '22 Sep 2026',
    startedOn: '29 Sep 2026',
    completedOn: '28 Oct 2026',
    report: 'gap',
  },
  {
    id: 'audit',
    name: 'Audit',
    category: 'compliance',
    summary: 'Independent audit of your security controls with evidence collection and a signed report.',
    overview:
      'An independent auditor reviews your security controls, collects evidence and issues a signed audit report you can share with regulators.',
    included: ['Control review against your chosen framework', 'Evidence collection inside Cognna', 'Interviews with control owners', 'Signed audit report'],
    facts: [
      { label: 'Delivery time', value: '4–6 weeks' },
      { label: 'Deliverable', value: 'Signed audit report' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'active',
    requestedBy: 'Ahmed S.',
    requestedOn: '27 Oct 2026',
    startedOn: '3 Nov 2026',
    activeNote: 'The auditor is reviewing your controls. We’ll notify you when the signed report is ready.',
  },
  {
    id: 'risk-management',
    name: 'Risk Management',
    category: 'compliance',
    summary: 'Identify, score and track cyber risks with owners and treatment plans.',
    overview:
      'Analysts run risk workshops with your team, build a scored risk register in Cognna and assign owners and treatment plans to every risk.',
    included: ['Risk workshops with your stakeholders', 'Scored risk register in Cognna', 'Owners and treatment plans', 'Quarterly risk review'],
    facts: [
      { label: 'Delivery time', value: '2–3 weeks' },
      { label: 'Deliverable', value: 'Risk register' },
      { label: 'Follow-up', value: 'Quarterly review' },
    ],
    pricing,
    provider,
    status: 'requested',
    requestedBy: 'Ahmed S.',
    requestedOn: '9 Nov 2026',
  },
  {
    id: 'vulnerability-assessment',
    name: 'Vulnerability Assessment (VA)',
    category: 'testing',
    summary: 'Scheduled scans of your assets with validated findings and fix guidance.',
    overview:
      'Scheduled scans of your assets with validated findings and fix guidance. Analysts remove false positives so your team only works on real issues.',
    included: ['Authenticated scans of internal and external assets', 'False positives removed by analysts', 'Severity and CVSS score for every finding', 'Fix guidance for each vulnerability'],
    facts: [
      { label: 'Delivery time', value: '1–2 weeks' },
      { label: 'Deliverable', value: 'Report in Cognna' },
      { label: 'Retest', value: 'Included once' },
    ],
    pricing,
    provider,
    status: 'completed',
    requestedBy: 'Ahmed S.',
    requestedOn: '6 Oct 2026',
    startedOn: '14 Oct 2026',
    completedOn: '28 Oct 2026',
    report: 'va',
  },
  {
    id: 'penetration-testing',
    name: 'Penetration Testing (PT)',
    category: 'testing',
    summary: 'Certified testers simulate real attacks on your applications and network.',
    overview:
      'Certified testers simulate real attacks on your applications and network, then show how far an attacker could get. You get validated findings with proof of impact and clear fix steps.',
    included: ['External and internal network testing', 'Web application testing against OWASP Top 10', 'Validated findings with CVSS scores and evidence', 'Remediation guidance and one free retest'],
    facts: [
      { label: 'Delivery time', value: '2–3 weeks' },
      { label: 'Deliverable', value: 'Report in Cognna' },
      { label: 'Retest', value: 'Included once' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'red-team',
    name: 'Red Team',
    category: 'testing',
    summary: 'Objective-based adversary simulation to test your detection and response.',
    overview:
      'A red team works towards an agreed objective using real attacker techniques, so you can see whether your people and tools detect and stop them.',
    included: ['Agreed objectives and rules of engagement', 'Phishing, physical and network attack paths', 'Detection and response timeline', 'Debrief with your SOC team'],
    facts: [
      { label: 'Delivery time', value: '4–8 weeks' },
      { label: 'Deliverable', value: 'Report in Cognna' },
      { label: 'Follow-up', value: 'Purple-team session' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'endpoint-mdm',
    name: 'Endpoint / MDM',
    category: 'protection',
    summary: 'Deploy and manage EDR and device policies across your fleet.',
    overview: 'Engineers deploy EDR agents and device policies across your fleet and keep them healthy, with coverage tracked in Cognna.',
    included: ['EDR agent rollout', 'Device compliance policies', 'Coverage and health monitoring', 'Monthly posture report'],
    facts: [
      { label: 'Delivery time', value: '2–4 weeks' },
      { label: 'Deliverable', value: 'Managed service' },
      { label: 'Follow-up', value: 'Monthly review' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'iam',
    name: 'IAM',
    category: 'protection',
    summary: 'Harden identities with MFA, least privilege and periodic access reviews.',
    overview: 'Specialists review your identity setup, roll out MFA and least-privilege roles, and run your first access review.',
    included: ['Identity provider hardening', 'MFA rollout plan', 'Least-privilege role design', 'First access review'],
    facts: [
      { label: 'Delivery time', value: '3–5 weeks' },
      { label: 'Deliverable', value: 'Hardening summary' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'completed',
    requestedBy: 'Ahmed S.',
    requestedOn: '2 Aug 2026',
    startedOn: '11 Aug 2026',
    completedOn: '15 Sep 2026',
  },
  {
    id: 'email-security',
    name: 'Email Security',
    category: 'protection',
    summary: 'Block phishing, spoofing and malicious attachments before they reach users.',
    overview: 'Engineers configure SPF, DKIM and DMARC, tune your mail filters and connect email threats to Cognna detections.',
    included: ['SPF, DKIM and DMARC setup', 'Mail filter tuning', 'Attachment sandboxing', 'Phishing reports in Cognna'],
    facts: [
      { label: 'Delivery time', value: '1–2 weeks' },
      { label: 'Deliverable', value: 'Managed service' },
      { label: 'Follow-up', value: 'Monthly review' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'log-ingestion',
    name: 'Log Ingestion',
    category: 'monitoring',
    summary: 'Onboard new log sources with parsing and health monitoring.',
    overview: 'Engineers onboard new log sources into Cognna, write the parsers and set up health alerts so no source goes silent.',
    included: ['Source onboarding and parsing', 'Field mapping to the Cognna schema', 'Source health alerts', 'Ingestion report'],
    facts: [
      { label: 'Delivery time', value: '1–3 weeks' },
      { label: 'Deliverable', value: 'Sources in Cognna' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'use-case-tuning',
    name: 'Use-case Tuning',
    category: 'monitoring',
    summary: 'Tune detection rules to cut false positives and close coverage gaps.',
    overview: 'Detection engineers review your rules against your telemetry, cut noisy alerts and add rules for MITRE techniques you don’t cover yet.',
    included: ['Rule noise review', 'MITRE ATT&CK coverage map', 'New and tuned detection rules', 'Before/after alert report'],
    facts: [
      { label: 'Delivery time', value: '2–3 weeks' },
      { label: 'Deliverable', value: 'Rules in Cognna' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'incident-response',
    name: 'Incident Response',
    category: 'monitoring',
    summary: 'On-demand responders to contain, investigate and recover from incidents.',
    overview: 'A retainer for on-demand responders who contain, investigate and help you recover from incidents, working from your Cognna cases.',
    included: ['24/7 response hotline', 'Containment and forensics', 'Recovery support', 'Post-incident report'],
    facts: [
      { label: 'Delivery time', value: 'Within 4 hours' },
      { label: 'Deliverable', value: 'Incident report' },
      { label: 'Follow-up', value: 'Lessons-learned session' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'threat-intelligence',
    name: 'Threat Intelligence',
    category: 'advanced',
    summary: 'Curated intel feeds and reports on threats targeting your sector.',
    overview: 'Analysts curate intel feeds for your sector and publish reports on the actors and campaigns most likely to target you.',
    included: ['Sector-specific intel feeds', 'Monthly threat landscape report', 'Actor and campaign briefs', 'IOC sync to Cognna'],
    facts: [
      { label: 'Delivery time', value: '1 week' },
      { label: 'Deliverable', value: 'Feeds and reports' },
      { label: 'Follow-up', value: 'Monthly briefing' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'brand-protection',
    name: 'Brand Protection',
    category: 'advanced',
    summary: 'Detect lookalike domains, fake apps and leaked credentials.',
    overview: 'Analysts monitor for lookalike domains, fake apps and leaked credentials and handle takedowns on your behalf.',
    included: ['Lookalike domain monitoring', 'Fake app and social profile detection', 'Leaked credential alerts', 'Takedown handling'],
    facts: [
      { label: 'Delivery time', value: '1 week' },
      { label: 'Deliverable', value: 'Managed service' },
      { label: 'Follow-up', value: 'Monthly report' },
    ],
    pricing,
    provider,
    status: 'available',
  },
  {
    id: 'cloud-security',
    name: 'Cloud Security',
    category: 'advanced',
    summary: 'Posture management and threat detection for AWS, Azure and GCP.',
    overview: 'Engineers connect your cloud accounts, fix risky configurations and enable threat detection for AWS, Azure and GCP workloads.',
    included: ['Cloud account onboarding', 'Misconfiguration review', 'Threat detection rules for cloud', 'Posture report'],
    facts: [
      { label: 'Delivery time', value: '2–3 weeks' },
      { label: 'Deliverable', value: 'Report in Cognna' },
      { label: 'Follow-up', value: 'One review session' },
    ],
    pricing,
    provider,
    status: 'available',
  },
]

/* ---------- VA report (246:11242) ---------- */
export type Sev = 'critical' | 'high' | 'medium' | 'low'

export interface VaFinding {
  id: string
  name: string
  severity: Sev
  affected: string
  recommendation: string
}

export interface VaReport {
  offerId: string
  title: string
  version: string
  versions: string[]
  lastUpdate: string
  assessedAssets: number
  findings: number
  affectedItems: number
  topAssets: { asset: string; count: number }[]
  severity: Record<Sev, number>
  scope: string[]
  rows: VaFinding[]
}

const vulnTemplates: { name: string; severity: Sev; recommendation: string }[] = [
  { name: 'Unauthenticated Java Debug Wire Protocol (JDWP) Exposure — Remote Code Execution', severity: 'critical', recommendation: 'Disable the debug agent in production. Remove the -agentlib:jdwp flag from the JVM options.' },
  { name: 'Unsupported Operating System and Server Components', severity: 'high', recommendation: 'Upgrade to a supported OS release and apply the latest security patches.' },
  { name: 'SSH Server Vulnerable to Terrapin Prefix Truncation Attack', severity: 'medium', recommendation: 'Disable ChaCha20-Poly1305 and CBC-EtM ciphers, or upgrade OpenSSH to 9.6 or later.' },
  { name: 'Server Version Information Disclosure', severity: 'low', recommendation: 'Hide the server banner and version headers in the web server configuration.' },
  { name: 'TLS 1.0 and 1.1 Protocols Enabled', severity: 'medium', recommendation: 'Disable TLS 1.0 and 1.1 and allow only TLS 1.2 and 1.3.' },
  { name: 'Apache Log4j Remote Code Execution (Log4Shell)', severity: 'critical', recommendation: 'Upgrade Log4j to 2.17.1 or later and remove the JndiLookup class.' },
  { name: 'SMB Signing Not Required', severity: 'medium', recommendation: 'Require SMB signing through Group Policy on all domain members.' },
  { name: 'Weak SSH Key Exchange Algorithms', severity: 'low', recommendation: 'Remove diffie-hellman-group1-sha1 and other weak KEX algorithms.' },
  { name: 'Microsoft Exchange Server Elevation of Privilege', severity: 'high', recommendation: 'Install the latest Exchange cumulative update and security patch.' },
  { name: 'Self-signed TLS Certificate', severity: 'low', recommendation: 'Replace the certificate with one issued by a trusted CA.' },
]

const ips = ['10.52.11.212', '10.52.11.47', '10.52.14.8', '10.0.0.22', '10.0.3.19', '172.16.4.31', '172.16.4.77', '192.168.10.5']

function vaRows(version: string): VaFinding[] {
  const n = version === '3.1' ? 50 : version === '3.0' ? 62 : 71
  return Array.from({ length: n }, (_, i) => {
    const t = vulnTemplates[(i * 7 + (i > 3 ? 2 : 0)) % vulnTemplates.length]
    const first = i < 4 ? vulnTemplates[i] : t
    return {
      id: String(122 + i),
      name: first.name,
      severity: first.severity,
      affected: ips[(i * 3) % ips.length],
      recommendation: first.recommendation,
    }
  })
}

export function buildVaReport(offerId: string, version: string): VaReport {
  const rows = vaRows(version)
  const severity = { critical: 0, high: 0, medium: 0, low: 0 } as Record<Sev, number>
  rows.forEach((r) => severity[r.severity]++)
  const byAsset = new Map<string, number>()
  rows.forEach((r) => byAsset.set(r.affected, (byAsset.get(r.affected) ?? 0) + 1))
  const topAssets = [...byAsset.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([asset, count]) => ({ asset, count }))
  return {
    offerId,
    title: `VAPT ( v ${version})`,
    version,
    versions: ['3.1', '3.0', '2.4'],
    lastUpdate: version === '3.1' ? '25.02.2026' : version === '3.0' ? '12.01.2026' : '04.11.2025',
    assessedAssets: version === '3.1' ? 824 : 790,
    findings: rows.length,
    affectedItems: byAsset.size,
    topAssets,
    severity,
    scope: ips,
    rows,
  }
}

/* ---------- Gap Assessment report (246:13522 · 246:14639) ---------- */
export type Compliance = 'compliant' | 'partial' | 'non' | 'na' | 'not-assessed'

export const complianceLabel: Record<Compliance, string> = {
  compliant: 'Compliant',
  partial: 'Partially compliant',
  non: 'Non-compliant',
  na: 'Not applicable',
  'not-assessed': 'Not assessed',
}

export interface Framework {
  id: string
  name: string
  info: string
  counts: Record<Compliance, number>
}

export interface GapControl {
  id: string
  control: string
  framework: string
  status: Compliance
  recommendation: string
}

export interface GapReport {
  offerId: string
  title: string
  description: string
  updated: string
  version: string
  frameworks: Framework[]
  controls: GapControl[]
}

const frameworks: Framework[] = [
  { id: 'sama', name: 'SAMA MVC', info: 'Saudi Central Bank minimum viable controls.', counts: { compliant: 21, partial: 12, non: 9, na: 5, 'not-assessed': 0 } },
  { id: 'crfr', name: 'CRFR', info: 'Cyber Resilience Fundamental Requirements.', counts: { compliant: 58, partial: 31, non: 20, na: 15, 'not-assessed': 0 } },
  { id: 'nca', name: 'NCA CSF', info: 'National Cybersecurity Authority essential controls.', counts: { compliant: 80, partial: 38, non: 27, na: 17, 'not-assessed': 6 } },
]

const controlTemplates: { prefix: string; control: string; rec: Partial<Record<Compliance, string>> }[] = [
  { prefix: 'MVC-3.1', control: 'Cyber security strategy is approved', rec: { partial: 'Publish the strategy to all departments', non: 'Get board approval for the strategy' } },
  { prefix: 'MVC-3.3', control: 'Privileged access is reviewed quarterly', rec: { partial: 'Cover service accounts in the review', non: 'Automate quarterly access reviews' } },
  { prefix: 'MVC-3.2', control: 'Roles and responsibilities are defined', rec: { partial: 'Assign a deputy for each security role', non: 'Write a RACI for security roles' } },
  { prefix: 'CRFR-2', control: 'Third-party risk assessments', rec: { partial: 'Add security clauses to vendor contracts', non: 'Assess critical vendors before renewal' } },
  { prefix: 'CRFR-5', control: 'Business continuity testing', rec: { partial: 'Include cloud workloads in tests', non: 'Run a full failover test this quarter' } },
  { prefix: 'CRFR-4', control: 'Backups are encrypted and tested', rec: { partial: 'Test restores every month', non: 'Encrypt off-site backups' } },
  { prefix: 'CSF-PR.AC', control: 'Identities and credentials are managed', rec: { partial: 'Enforce MFA for remote access', non: 'Deploy a central identity provider' } },
  { prefix: 'CSF-DE.CM', control: 'Monitoring for unauthorized activity', rec: { partial: 'Extend log coverage to cloud workloads', non: 'Forward endpoint logs to Cognna' } },
  { prefix: 'CSF-RS.RP', control: 'Response plan is executed during incidents', rec: { partial: 'Rehearse the plan twice a year', non: 'Approve and publish an incident response plan' } },
  { prefix: 'CSF-ID.AM', control: 'Asset inventory is maintained', rec: { partial: 'Add owners to every asset', non: 'Run asset discovery across all networks' } },
]

const defaultRec: Record<Compliance, string> = {
  compliant: 'No action needed',
  partial: 'Close the remaining gaps',
  non: 'Plan remediation this quarter',
  na: 'Not in scope for this assessment',
  'not-assessed': 'Schedule assessment',
}

function buildControls(): GapControl[] {
  const perPrefix = new Map<string, number>()
  const nextId = (prefix: string) => {
    const n = (perPrefix.get(prefix) ?? 0) + 1
    perPrefix.set(prefix, n)
    return `${prefix}.${n}`
  }
  const fwOf = (prefix: string) => (prefix.startsWith('MVC') ? 'SAMA MVC' : prefix.startsWith('CRFR') ? 'CRFR' : 'NCA CSF')
  const make = (ti: number, status: Compliance): GapControl => {
    const t = controlTemplates[ti]
    return { id: nextId(t.prefix), control: t.control, framework: fwOf(t.prefix), status, recommendation: t.rec[status] ?? defaultRec[status] }
  }
  // First 8 rows as in the Figma frame (246:14639).
  const firstIdx = [0, 1, 3, 4, 6, 7, 8, 2]
  const firstStatus: Compliance[] = ['compliant', 'non', 'partial', 'non', 'compliant', 'partial', 'compliant', 'na']
  const out = firstIdx.map((ti, i) => make(ti, firstStatus[i]))
  // Remaining counts per framework/status, interleaved round-robin.
  const left = frameworks.map((fw) => {
    const c = { ...fw.counts }
    out.filter((o) => o.framework === fw.name).forEach((o) => c[o.status]--)
    return { fw, c }
  })
  const statuses = Object.keys(frameworks[0].counts) as Compliance[]
  let k = 0
  let added = true
  while (added) {
    added = false
    for (const { fw, c } of left) {
      for (const st of statuses) {
        if (c[st] <= 0) continue
        c[st]--
        added = true
        const pool = controlTemplates.map((t, i) => ({ t, i })).filter(({ t }) => fwOf(t.prefix) === fw.name)
        out.push(make(pool[k++ % pool.length].i, st))
      }
    }
  }
  return out
}

let controlsCache: GapControl[] | null = null

export function buildGapReport(offerId: string): GapReport {
  controlsCache ??= buildControls()
  return {
    offerId,
    title: 'Gap Assessment report',
    description: 'Compliance against SAMA MVC, CRFR and NCA CSF, completed on 28 Oct 2026.',
    updated: '28 Oct 2026, 16:05',
    version: 'Version 2 of 2',
    frameworks,
    controls: controlsCache,
  }
}

/* ---------- Service request email (245:6518) ---------- */
export const requestEmail = {
  subject: 'New Marketplace Service Request',
  requester: 'Ahmed S.',
  email: 'ahmed.s@acmebank.example',
  organization: 'Acme Bank',
  service: 'Penetration Testing (PT)',
  category: 'Security Testing',
  requestedOn: '12 Nov 2026, 10:24',
  requestId: 'MKT-2048',
}
