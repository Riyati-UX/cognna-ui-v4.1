import type { Case } from '../types'

export const cases: Case[] = [
  { id: 'CASE-311', title: 'Ransomware precursor on finance subnet', severity: 'critical', status: 'in_progress', alerts: 14, owner: 'Sara Al-Qahtani', updatedAt: '2026-12-10T08:12:00Z' },
  { id: 'CASE-310', title: 'Credential stuffing on customer portal', severity: 'high', status: 'open', alerts: 9, owner: 'Omar Haddad', updatedAt: '2026-12-10T07:40:00Z' },
  { id: 'CASE-309', title: 'Insider data access anomaly', severity: 'medium', status: 'pending', alerts: 4, owner: 'Lina Mansour', updatedAt: '2026-12-09T16:05:00Z' },
  { id: 'CASE-308', title: 'Phishing campaign — HR themed', severity: 'medium', status: 'on_hold', alerts: 22, owner: 'Yousef Nasser', updatedAt: '2026-12-09T11:30:00Z' },
  { id: 'CASE-307', title: 'Misconfigured S3 bucket', severity: 'low', status: 'completed', alerts: 2, owner: 'Sara Al-Qahtani', updatedAt: '2026-12-08T13:22:00Z' },
  { id: 'CASE-306', title: 'Outdated TLS on legacy app', severity: 'info', status: 'closed', alerts: 1, owner: 'Omar Haddad', updatedAt: '2026-12-07T09:00:00Z' },
]
