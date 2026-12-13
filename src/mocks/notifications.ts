/**
 * Notifications (Figma Home / Notifications — DS v4, 1:15490). One in-memory store shared by the
 * bell dropdown (Notification / Center) and Home › Notifications, so reading, approving or muting
 * in one place updates the other.
 *
 * URL flags:
 *   ?notifications=loading | empty | error   force a state (also follows ?state=)
 *   ?notifications=many                      128 unread ("99+ new")
 *   ?live=1                                  a new critical alert arrives after 8 s (toast + row)
 *   ?action=error                            Approve / Decline / Ignore fail
 */
import { useSyncExternalStore } from 'react'
import type { Severity } from './types'

export type NotificationCategory = 'alerts' | 'updates' | 'system'
export type NotificationType = 'alert' | 'threat' | 'case' | 'vulnerability' | 'approval' | 'mention' | 'hunt' | 'maintenance' | 'release' | 'integration'

export interface NotificationAction {
  id: 'view' | 'ignore' | 'approve' | 'decline' | 'details' | 'results' | 'try' | 'reconnect'
  label: string
  primary?: boolean
  to?: string
}

export interface AppNotification {
  id: string
  type: NotificationType
  category: NotificationCategory
  group: 'Today' | 'Earlier'
  time: string
  title: string
  body: string
  /** Shield / user initials / Cognna AI mark / maintenance plug. */
  avatar: { kind: 'icon'; icon: 'shield' | 'user' | 'plug' | 'link' } | { kind: 'initials'; text: string } | { kind: 'cognna' }
  severity?: Severity
  meta?: string
  quote?: string
  attachment?: { name: string; size: string }
  actions?: NotificationAction[]
  unread: boolean
  /** After Approve / Decline / Ignore the row stays and shows the outcome. */
  outcome?: string
  actor?: string
  organization?: string
}

const seed: AppNotification[] = [
  {
    id: 'n1', type: 'alert', category: 'alerts', group: 'Today', time: '2m', unread: true,
    title: 'Critical alert on SRV-DC-01', body: 'Brute-force SSH logins from 185.220.101.4. 42 failed attempts in 5 minutes.',
    avatar: { kind: 'icon', icon: 'shield' }, severity: 'critical', meta: 'ALR-20931 · Nimbus Health', organization: 'Nimbus Health',
    actions: [{ id: 'view', label: 'View alert', primary: true, to: '/detect/threats/THR-1001' }, { id: 'ignore', label: 'Ignore' }],
  },
  {
    id: 'n2', type: 'approval', category: 'updates', group: 'Today', time: '18m', unread: true,
    title: 'Omar Haddad requested your approval', body: 'Close CASE-310 as false positive.',
    avatar: { kind: 'initials', text: 'OH' }, meta: 'CASE-310 · Acme Health', actor: 'Omar Haddad', organization: 'Acme Health',
    actions: [{ id: 'approve', label: 'Approve', primary: true }, { id: 'decline', label: 'Decline' }],
  },
  {
    id: 'n3', type: 'mention', category: 'updates', group: 'Today', time: '1h', unread: true,
    title: 'Lina Al-Amri mentioned you in CASE-309', body: '',
    quote: '@you can you confirm WS-FIN-0142 is isolated before we close this?',
    avatar: { kind: 'initials', text: 'LA' }, actor: 'Lina Al-Amri', organization: 'Gulf Retail',
  },
  {
    id: 'n4', type: 'threat', category: 'alerts', group: 'Today', time: '2h', unread: true,
    title: 'New threat detected', body: 'THR-1002 · APT32 brute-force SSH logins on SRV-DC-01.',
    avatar: { kind: 'icon', icon: 'shield' }, severity: 'critical', meta: 'Critical · 12 Nov 2026, 09:41 UTC+3', organization: 'Gulf Retail',
    actions: [{ id: 'details', label: 'Check details', primary: true, to: '/detect/threats/THR-1002' }, { id: 'ignore', label: 'Ignore' }],
  },
  {
    id: 'n5', type: 'case', category: 'updates', group: 'Today', time: '2h', unread: true,
    title: 'New case opened', body: 'CASE-311 · Parent process PID spoofing on FIN-WS-042.',
    avatar: { kind: 'initials', text: 'SA' }, severity: 'critical', meta: 'Critical · assigned to SOC Tier 2',
    attachment: { name: 'evidence-443.pdf', size: '2.2 MB' }, actor: 'Sara Al-Otaibi', organization: 'Gulf Retail',
    actions: [{ id: 'details', label: 'Check details', primary: true, to: '/respond/cases/CASE-311' }],
  },
  {
    id: 'n6', type: 'vulnerability', category: 'alerts', group: 'Today', time: '3h', unread: true,
    title: 'New vulnerability detected', body: 'CVE-2024-3400 affects FW-EDGE-02.',
    avatar: { kind: 'initials', text: 'LA' }, severity: 'critical', meta: 'Critical · CVSS 10.0',
    quote: 'Patch window approved for tonight — please confirm the rollback plan.', actor: 'Lina Al-Amri', organization: 'Gulf Retail',
    actions: [{ id: 'details', label: 'Check details', primary: true, to: '/discover/vulnerability-management/vulnerabilities' }],
  },
  {
    id: 'n7', type: 'alert', category: 'alerts', group: 'Today', time: '4h', unread: true,
    title: 'Impossible travel · j.alharbi', body: 'Sign-ins from Riyadh and São Paulo 38 minutes apart.',
    avatar: { kind: 'icon', icon: 'shield' }, severity: 'high', meta: 'ALR-20907 · Gulf Retail', organization: 'Gulf Retail',
    actions: [{ id: 'view', label: 'View alert', primary: true, to: '/detect/threats/THR-1005' }, { id: 'ignore', label: 'Ignore' }],
  },
  {
    id: 'n8', type: 'alert', category: 'alerts', group: 'Today', time: '5h', unread: true,
    title: 'Malware beacon blocked on WEB-APP-07', body: 'Outbound connection to 45.77.89.120 was blocked by the firewall.',
    avatar: { kind: 'icon', icon: 'shield' }, severity: 'medium', meta: 'ALR-20881 · Gulf Retail', organization: 'Gulf Retail',
    actions: [{ id: 'view', label: 'View alert', primary: true, to: '/detect/threats/THR-1007' }],
  },
  {
    id: 'n9', type: 'hunt', category: 'updates', group: 'Earlier', time: '3h', unread: true,
    title: 'Threat hunt finished', body: 'APT32 hunt finished with 12 results.',
    avatar: { kind: 'initials', text: 'SA' }, meta: 'HUNT-118 · Hunting', actor: 'Sara Al-Otaibi', organization: 'Gulf Retail',
    actions: [{ id: 'results', label: 'Check results', primary: true, to: '/investigate/hunt-results' }],
  },
  {
    id: 'n10', type: 'maintenance', category: 'system', group: 'Earlier', time: 'Yesterday', unread: true,
    title: 'Scheduled maintenance', body: 'Cognna will be unavailable for about 4 hours on Thu 14 Mar from 07:10 PM PDT.',
    avatar: { kind: 'icon', icon: 'plug' }, meta: 'System',
  },
  {
    id: 'n11', type: 'release', category: 'system', group: 'Earlier', time: '2d', unread: true,
    title: 'New in Cognna: AI Custom Dashboards', body: 'Ask Cognna AI to build a dashboard from a sentence.',
    avatar: { kind: 'cognna' }, meta: 'Release 2.2.4',
    actions: [{ id: 'try', label: 'Try now', to: '/dashboards' }],
  },
  {
    id: 'n12', type: 'integration', category: 'system', group: 'Earlier', time: '2d', unread: true,
    title: 'AWS CloudTrail stopped sending logs', body: 'No events received for 6 hours. Check the integration credentials.',
    avatar: { kind: 'icon', icon: 'link' }, meta: 'Integrations · Gulf Retail', organization: 'Gulf Retail',
    actions: [{ id: 'reconnect', label: 'Reconnect', to: '/settings/integrations' }],
  },
  {
    id: 'n13', type: 'case', category: 'updates', group: 'Earlier', time: '3d', unread: false,
    title: 'CASE-4788 closed', body: 'Phishing wave · Al Noor Bank was closed as resolved by Omar Haddad.',
    avatar: { kind: 'initials', text: 'OH' }, meta: 'CASE-4788 · Al Noor Bank', actor: 'Omar Haddad', organization: 'Al Noor Bank',
  },
  {
    id: 'n14', type: 'alert', category: 'alerts', group: 'Earlier', time: '4d', unread: false,
    title: 'New device joined the network', body: 'HR-LT-131 was seen for the first time on VLAN 20.',
    avatar: { kind: 'icon', icon: 'shield' }, severity: 'low', meta: 'ALR-20512 · Gulf Retail', organization: 'Gulf Retail',
  },
]

const param = (n: string) => new URLSearchParams(window.location.search).get(n)

function forced(): 'loading' | 'empty' | 'error' | null {
  const s = param('notifications') ?? param('state')
  return s === 'loading' || s === 'empty' || s === 'error' ? s : null
}

function initial(): AppNotification[] {
  if (forced() === 'empty') return []
  if (param('notifications') === 'many') {
    const extra = Array.from({ length: 116 }, (_, i): AppNotification => ({
      ...seed[[0, 3, 6, 7][i % 4]],
      id: `x${i}`,
      group: 'Earlier',
      time: `${Math.floor(i / 8) + 2}d`,
      actions: undefined,
    }))
    return [...seed, ...extra]
  }
  return structuredClone(seed)
}

/* ---------- store ---------- */

let items: AppNotification[] = initial()
/** Types the user turned off ("Turn off notifications like this"). */
let muted: NotificationType[] = []
let status = 'loading' as 'loading' | 'error' | 'ready'
let loadStarted = false
const listeners = new Set<() => void>()
let snapshot: { items: AppNotification[]; muted: NotificationType[]; status: 'loading' | 'error' | 'ready' } = { items, muted, status }

function emit() {
  snapshot = { items, muted, status }
  listeners.forEach((l) => l())
}

function load() {
  status = 'loading'
  emit()
  const f = forced()
  if (f === 'loading') return
  setTimeout(() => {
    status = f === 'error' ? 'error' : 'ready'
    emit()
  }, 700)
}

let liveTimer = 0
function startLive(onArrive?: (n: AppNotification) => void) {
  if (param('live') !== '1' || liveTimer) return
  liveTimer = window.setTimeout(() => {
    const n: AppNotification = {
      id: `live-${Date.now()}`, type: 'alert', category: 'alerts', group: 'Today', time: 'now', unread: true,
      title: 'Critical alert on FW-EDGE-02', body: 'GlobalProtect exploit attempt (CVE-2024-3400) from 45.77.89.120.',
      avatar: { kind: 'icon', icon: 'shield' }, severity: 'critical', meta: 'ALR-20944 · Gulf Retail', organization: 'Gulf Retail',
      actions: [{ id: 'view', label: 'View alert', primary: true, to: '/detect/threats/THR-1009' }, { id: 'ignore', label: 'Ignore' }],
    }
    items = [n, ...items]
    emit()
    onArrive?.(n)
  }, 8000)
}

export const notificationStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    if (!loadStarted) {
      loadStarted = true
      load()
    }
    return () => listeners.delete(l)
  },
  get: () => snapshot,
  retry: () => {
    // A retry after a forced error succeeds, so the error → recovery path can be reviewed.
    status = 'loading'
    emit()
    setTimeout(() => {
      status = 'ready'
      emit()
    }, 900)
  },
  startLive,
  markRead(id: string, unread = false) {
    items = items.map((n) => (n.id === id ? { ...n, unread } : n))
    emit()
  },
  markAllRead(category?: NotificationCategory) {
    const count = items.filter((n) => n.unread && (!category || n.category === category)).length
    items = items.map((n) => (!category || n.category === category ? { ...n, unread: false } : n))
    emit()
    return count
  },
  /** Approve / Decline / Ignore — async (fails with ?action=error); the row stays with its outcome. */
  act(id: string, action: NotificationAction['id']): Promise<void> {
    return new Promise((resolve, reject) =>
      setTimeout(() => {
        if (param('action') === 'error') return reject(new Error('The action didn’t go through. Try again.'))
        const outcome = action === 'approve' ? 'Approved by you · now' : action === 'decline' ? 'Declined by you · now' : 'Ignored by you · now'
        items = items.map((n) => (n.id === id ? { ...n, unread: false, outcome } : n))
        emit()
        resolve()
      }, 700),
    )
  },
  mute(type: NotificationType) {
    muted = [...muted, type]
    emit()
  },
  unmute(type: NotificationType) {
    muted = muted.filter((t) => t !== type)
    emit()
  },
}

export function useNotifications() {
  const s = useSyncExternalStore(notificationStore.subscribe, notificationStore.get)
  const visible = s.items.filter((n) => !s.muted.includes(n.type))
  const unread = (c?: NotificationCategory) => visible.filter((n) => n.unread && (!c || n.category === c)).length
  return { ...s, visible, unread }
}

export const typeLabel: Record<NotificationType, string> = {
  alert: 'alert',
  threat: 'new threat',
  case: 'case update',
  vulnerability: 'vulnerability',
  approval: 'approval request',
  mention: 'mention',
  hunt: 'threat hunt',
  maintenance: 'maintenance',
  release: 'product update',
  integration: 'integration',
}
