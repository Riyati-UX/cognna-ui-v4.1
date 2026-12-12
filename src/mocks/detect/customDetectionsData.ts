/** Dummy data — Detect › Custom Detections (MITRE Request & Tracking). Fictional people and orgs. */
import type { Severity } from '../types'

export type RuleRequestStatus = 'Requested' | 'In Progress' | 'Active' | 'Declined'
export const ruleRequestStatuses: RuleRequestStatus[] = ['Requested', 'In Progress', 'Active', 'Declined']

export interface RuleRequest {
  id: string
  name: string
  description: string
  severity: Exclude<Severity, 'info'>
  /** ISO timestamp */
  createdOn: string
  requestedBy: string
  organization: string
  status: RuleRequestStatus
  context?: string
}

const seed: Omit<RuleRequest, 'id' | 'createdOn' | 'organization'>[] = [
  { name: 'Least Privilege', description: 'Alert when a service account gains admin rights outside a change window.', severity: 'medium', requestedBy: 'Mohammed Rami', status: 'Requested', context: 'Needed for the Q4 SOC 2 audit scope.' },
  { name: 'Zero Trust', description: 'Flag east-west traffic between segments that should never talk.', severity: 'high', requestedBy: 'Khaled Aymen', status: 'In Progress' },
  { name: 'Auth Required', description: 'Detect API calls to finance apps without a valid session token.', severity: 'high', requestedBy: 'Nader Ahmed', status: 'Requested', context: 'Applies to Riyadh and Jeddah tenants.' },
  { name: 'Hard Stop', description: 'Block execution of unsigned binaries on domain controllers.', severity: 'low', requestedBy: 'Sara Ibraheem', status: 'In Progress' },
  { name: 'Root Block', description: 'Alert on root logins over SSH from non-bastion hosts.', severity: 'critical', requestedBy: 'Sobhi Wael', status: 'Declined', context: 'Linked to CASE-5204.' },
  { name: 'Deny Default', description: 'Flag firewall rules that allow any-any traffic.', severity: 'medium', requestedBy: 'Sameh Ali', status: 'In Progress' },
  { name: 'MFA Enforced', description: 'Detect VPN sign-ins that skip the MFA challenge.', severity: 'medium', requestedBy: 'Sara Ibraheem', status: 'Declined', context: 'Requested after the October phishing wave.' },
  { name: 'Rate Limit', description: 'Alert when a single IP exceeds 300 login attempts per minute.', severity: 'high', requestedBy: 'Mohammed Rami', status: 'Active' },
  { name: 'Shadow Admin', description: 'Detect accounts added to privileged groups by non-admin users.', severity: 'critical', requestedBy: 'Ahmed Sami', status: 'Active', context: 'Follow-up on the AD hardening project.' },
  { name: 'Kerberoast Watch', description: 'Alert on bursts of TGS requests for service accounts with weak encryption.', severity: 'high', requestedBy: 'Lina Fares', status: 'Requested' },
  { name: 'DNS Tunnel', description: 'Flag long, high-entropy DNS queries to newly registered domains.', severity: 'high', requestedBy: 'Omar Haddad', status: 'In Progress' },
  { name: 'USB Exfil', description: 'Alert when more than 500 MB is copied to removable media in an hour.', severity: 'medium', requestedBy: 'Huda Nasser', status: 'Active' },
  { name: 'Mailbox Forward', description: 'Detect inbox rules that forward mail to external domains.', severity: 'high', requestedBy: 'Khaled Aymen', status: 'Active' },
  { name: 'Golden Ticket', description: 'Flag Kerberos tickets with lifetimes longer than the domain policy.', severity: 'critical', requestedBy: 'Nader Ahmed', status: 'In Progress', context: 'Requested by the red team after the last exercise.' },
  { name: 'Cloud Key Leak', description: 'Alert when an access key is used from two countries within 10 minutes.', severity: 'high', requestedBy: 'Sameh Ali', status: 'Requested' },
  { name: 'PowerShell Encoded', description: 'Detect base64-encoded PowerShell launched by Office processes.', severity: 'medium', requestedBy: 'Lina Fares', status: 'Active' },
  { name: 'Log Wipe', description: 'Alert when Windows security logs are cleared outside maintenance.', severity: 'critical', requestedBy: 'Sobhi Wael', status: 'Active' },
  { name: 'Geo Fence', description: 'Flag admin sign-ins from countries outside the allow list.', severity: 'medium', requestedBy: 'Huda Nasser', status: 'Declined' },
  { name: 'Lateral RDP', description: 'Detect RDP sessions between workstations.', severity: 'medium', requestedBy: 'Omar Haddad', status: 'In Progress' },
  { name: 'Token Replay', description: 'Alert when an OAuth refresh token is used from a new device fingerprint.', severity: 'high', requestedBy: 'Ahmed Sami', status: 'Requested' },
  { name: 'Backup Delete', description: 'Flag deletion of volume shadow copies or backup catalogues.', severity: 'critical', requestedBy: 'Mohammed Rami', status: 'Active' },
  { name: 'Payroll Change', description: 'Detect bank detail changes in the payroll app outside business hours.', severity: 'high', requestedBy: 'Sara Ibraheem', status: 'In Progress', context: 'Finance asked for this after a BEC attempt.' },
  { name: 'Container Escape', description: 'Alert on privileged containers mounting the host filesystem.', severity: 'high', requestedBy: 'Khaled Aymen', status: 'Requested' },
  { name: 'Stale Account', description: 'Flag sign-ins by accounts unused for more than 90 days.', severity: 'low', requestedBy: 'Huda Nasser', status: 'Active' },
  { name: 'Web Shell', description: 'Detect new script files written to web roots by the web server process.', severity: 'critical', requestedBy: 'Nader Ahmed', status: 'In Progress' },
  { name: 'Print Spooler', description: 'Alert on remote driver installs through the print spooler service.', severity: 'medium', requestedBy: 'Sobhi Wael', status: 'Declined' },
  { name: 'SaaS Mass Download', description: 'Flag users downloading more than 1,000 files from SaaS storage in a day.', severity: 'medium', requestedBy: 'Lina Fares', status: 'Requested' },
  { name: 'Crypto Miner', description: 'Detect sustained CPU use by unknown binaries talking to mining pools.', severity: 'low', requestedBy: 'Omar Haddad', status: 'Active' },
  { name: 'Impossible Travel', description: 'Alert when one user signs in from two distant locations within an hour.', severity: 'medium', requestedBy: 'Sameh Ali', status: 'Active' },
  { name: 'LSASS Access', description: 'Detect processes opening LSASS memory with read access.', severity: 'critical', requestedBy: 'Ahmed Sami', status: 'In Progress' },
  { name: 'Firewall Disable', description: 'Flag hosts where the local firewall service is stopped.', severity: 'low', requestedBy: 'Mohammed Rami', status: 'Requested' },
  { name: 'Phish Click', description: 'Alert when a user opens a link flagged by the mail gateway after delivery.', severity: 'medium', requestedBy: 'Khaled Aymen', status: 'Declined' },
]

// Same organizations as the rest of the platform (Respond › Cases), so ?role=client can scope to its own.
const orgs = ['Nexus Financial', 'Najd Energy', 'Gulf Retail', 'Nimbus Health']

export const ruleRequests: RuleRequest[] = seed.map((r, i) => ({
  ...r,
  id: String(23423432 - i * 7 - (i % 3) * 2),
  createdOn: new Date(Date.UTC(2026, 8, 26 - Math.floor(i / 3), 12 + (i % 5), 40 - (i % 4) * 9)).toISOString(),
  organization: orgs[Math.floor(i / 8) % orgs.length],
}))
