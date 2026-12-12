/**
 * Detect › Threat detections fake API (helpers in ../respond).
 *   ?state=loading|empty|error   every read on the page
 *   ?save=error                  every status / severity / tags / false-positive / view write fails
 *   ?triage=error                Start AI Triage fails · ?ai=error  Summarize fails
 */
import type { Severity } from '../types'
import { currentRole, currentUser } from '../session'
import { CLIENT_ORG } from '../respond/casesData'
import { mutate, param, respond, wait } from '../respond'
import {
  alertFields,
  prioritizedIds,
  savedViews,
  severityLabel,
  threats,
  type AiVerdict,
  type SavedView,
  type Threat,
  type ThreatStatus,
} from './threatsData'

export type { Threat, ThreatStatus, SavedView, AiVerdict }

const find = (id: string) => {
  const t = threats.find((x) => x.id === id)
  if (!t) throw new Error(`Threat ${id} was not found.`)
  return t
}
const stamp = () => new Date().toISOString()
/** ?role=client only sees its own organization's threats. */
export const visibleThreats = () => (currentRole() === 'client' ? threats.filter((t) => t.org === CLIENT_ORG) : threats)

export const threatsApi = {
  list: () => respond(visibleThreats(), []),
  get: (id: string) => {
    const t = visibleThreats().find((x) => x.id === id)
    return t ? respond<Threat | null>(t, null) : respond<Threat | null>(null, null)
  },
  alertFields: (id: string) => respond(alertFields(find(id)), []),
  prioritized: () => respond(prioritizedIds().map((id) => find(id)).filter((t) => visibleThreats().includes(t)), []),

  /** Header widgets on the threats page. */
  summary: () => {
    const threats = visibleThreats()
    const bySev = (['critical', 'high', 'medium', 'low'] as Severity[]).map((s) => ({ key: s, label: severityLabel[s], value: threats.filter((t) => t.severity === s).length * 37 + 11 }))
    const names = new Map<string, { title: string; org: string; count: number }>()
    threats.forEach((t, i) => {
      const k = t.title
      const cur = names.get(k) ?? { title: t.title, org: t.org, count: 0 }
      cur.count += 8 + (i % 5) * 6
      names.set(k, cur)
    })
    const byName = [...names.values()].sort((a, b) => b.count - a.count).slice(0, 8)
    const top = (key: (t: Threat) => string) => {
      const m = new Map<string, number>()
      threats.forEach((t) => m.set(key(t), (m.get(key(t)) ?? 0) + 1))
      const total = threats.length
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([value, n]) => ({ value, pct: Math.round((n / total) * 100) }))
    }
    const data = {
      bySev,
      byName,
      top: {
        'destination.ip': top((t) => t.destIp.replace(/\d+$/, (d) => String(Number(d) % 5))),
        'source.ip': top((t) => t.sourceIp.replace(/\.\d+$/, '.0/24')),
        'host.name': top((t) => t.host),
        'user.name': top((t) => t.user),
      } as Record<string, { value: string; pct: number }[]>,
    }
    return respond(data, { bySev: bySev.map((s) => ({ ...s, value: 0 })), byName: [], top: { 'destination.ip': [], 'source.ip': [], 'host.name': [], 'user.name': [] } })
  },

  update: (id: string, patch: Partial<Pick<Threat, 'status' | 'severity' | 'tags'>>) =>
    mutate(() => Object.assign(find(id), patch), 'save'),
  bulkUpdate: (ids: string[], patch: Partial<Pick<Threat, 'status' | 'severity' | 'tags'>>) =>
    mutate(() => ids.map((id) => Object.assign(find(id), patch)), 'save'),
  assign: (ids: string[], analyst: string) => mutate(() => ids.map((id) => {
    const t = find(id)
    if (t.ai) t.ai.owner = analyst
    return t
  }), 'save'),
  remove: (ids: string[]) =>
    mutate(() => {
      ids.forEach((id) => threats.splice(threats.indexOf(find(id)), 1))
      return ids
    }, 'save'),

  markFalsePositive: (id: string, reason: string) =>
    mutate(() => {
      const t = find(id)
      t.falsePositive = { by: currentUser.fullName, at: stamp(), reason, previous: t.severity }
      t.severity = 'low'
      t.status = 'closed'
      t.tags = [...new Set(['False Positive', ...t.tags.filter((x) => x !== 'True Positive')])]
      return t
    }, 'save'),
  updateFalsePositive: (id: string, reason: string) =>
    mutate(() => {
      const t = find(id)
      if (t.falsePositive) t.falsePositive = { ...t.falsePositive, reason, at: stamp() }
      return t
    }, 'save'),
  unmarkFalsePositive: (id: string) =>
    mutate(() => {
      const t = find(id)
      if (t.falsePositive) t.severity = t.falsePositive.previous
      t.falsePositive = null
      t.status = 'new'
      t.tags = t.tags.filter((x) => x !== 'False Positive')
      return t
    }, 'save'),

  /** AI Summary: Summarize / Regenerate. */
  summarize: async (id: string) => {
    await wait(1600)
    if (param('ai') === 'error') throw new Error('Unable to generate. There was an error while generating a summary.')
    const t = find(id)
    t.aiSummary = `A ${severityLabel[t.severity].toLowerCase()} ${t.category.toLowerCase()} alert, ${t.id}, was triggered on ${t.host} when ${t.title.toLowerCase()} was observed. The account ${t.user.split('\\')[1]} had never signed in from this address; isolate the host and reset its credentials.`
    return structuredClone(t)
  },
  /** Start AI Triage — six agents run in order (the page animates the steps). */
  startTriage: async (id: string) => {
    await wait(5400)
    if (param('triage') === 'error') throw new Error('AI triage stopped at the Evidence pull step. Try again.')
    const t = find(id)
    t.ai = {
      review: 'awaiting',
      disposition: t.severity === 'low' ? 'Benign' : 'Confirmed Incident',
      action: t.severity === 'low' ? 'Monitor' : 'Create case',
      confidence: 'High',
      confidencePct: 90,
      text: `The activity on ${t.host} matches “${t.title}”. Three related alerts within 4 minutes share one host and one process; no approved change covers the window. We recommend isolating the host and resetting the affected credentials.`,
      owner: currentUser.fullName,
    }
    return structuredClone(t)
  },
  verdictFeedback: (id: string, feedback: 'up' | 'down', _detail?: { reason: string; note: string }) =>
    mutate(() => {
      const t = find(id)
      if (t.ai) t.ai.feedback = feedback
      return t
    }, 'feedback', 500),
  overrideVerdict: (id: string, o: { disposition: string; action: string; reason: string }) =>
    mutate(() => {
      const t = find(id)
      if (t.ai) {
        t.ai.override = { ...o, by: currentUser.fullName, at: stamp() }
        t.ai.review = 'decided'
      }
      return t
    }, 'save'),
  aiFeedback: (_id: string, _reason: string) => mutate(() => true, 'feedback', 600),
  containment: (id: string, kind: 'quarantine' | 'command' | 'containment', _detail?: string) =>
    mutate(() => ({ id, kind }), 'save'),

  /* Saved views of the Threats list. */
  views: () => respond(savedViews, savedViews),
  saveView: (v: Omit<SavedView, 'id'> & { id?: string }) =>
    mutate(() => {
      const existing = v.id ? savedViews.find((x) => x.id === v.id) : undefined
      if (existing) return Object.assign(existing, v)
      const created = { ...v, id: `v-${Date.now()}` }
      savedViews.push(created)
      return created
    }, 'save'),
  deleteView: (id: string) =>
    mutate(() => {
      const i = savedViews.findIndex((v) => v.id === id)
      if (i >= 0) savedViews.splice(i, 1)
      return id
    }, 'save'),
  exportAs: (format: 'PDF' | 'CSV', count: number) => mutate(() => ({ format, count }), 'export', 700),
}
