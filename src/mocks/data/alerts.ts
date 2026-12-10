import type { Alert, Severity, Status } from '../types'

// Deterministic dummy data — same output on every reload (no Math.random).
const titles = [
  'Suspicious PowerShell execution',
  'Impossible travel sign-in',
  'Brute force against VPN gateway',
  'Malware detected on endpoint',
  'Privilege escalation attempt',
  'Data exfiltration over DNS',
  'New admin account created',
  'Phishing email reported',
  'Unusual outbound traffic volume',
  'Disabled security agent',
]
const sources = ['EDR', 'SIEM', 'Firewall', 'Email Gateway', 'Identity', 'Cloud Trail']
const assets = ['WS-0142', 'SRV-DB-02', 'vpn-gw-01', 'LAPTOP-HR-07', 'k8s-node-3', 'mail-relay-1']
const people = ['Sara Al-Qahtani', 'Omar Haddad', 'Lina Mansour', 'Yousef Nasser', null]
const severities: Severity[] = ['critical', 'high', 'medium', 'low', 'info']
const statuses: Status[] = ['open', 'in_progress', 'pending', 'on_hold', 'completed', 'closed']

const base = Date.UTC(2026, 11, 10, 9, 0, 0)

export const alerts: Alert[] = Array.from({ length: 48 }, (_, i) => ({
  id: `ALR-${(1040 + i).toString()}`,
  title: titles[i % titles.length],
  severity: severities[(i * 7) % severities.length],
  status: statuses[(i * 5) % statuses.length],
  source: sources[(i * 3) % sources.length],
  asset: assets[(i * 11) % assets.length],
  assignee: people[(i * 2) % people.length],
  createdAt: new Date(base - i * 37 * 60_000).toISOString(),
}))
