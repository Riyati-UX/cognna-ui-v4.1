/**
 * Fake API for Investigate › Hunting, Hunting details and Scheduled Hunting (`api.hunting`).
 *   ?state=loading|empty|error   every read on the page
 *   ?rules=loading|empty|error   only the rules of a hunt (details page)
 *   ?delete=error  ?save=error  ?rules_save=error  ?cancel=error  ?reschedule=error  ?hunt=error
 *                                the matching write fails after ~900 ms
 *   ?limit=reached               Start Hunting → "Can not Start Hunting"
 */
import { mutate, param, respond, delay } from '../respond'
import { currentRole } from '../session'
import { recordRun } from './huntResults'
import {
  allHosts,
  hunts,
  makeRule,
  scheduledHunts,
  type Hunt,
  type HuntConfig,
  type HuntHost,
  type HuntNotification,
  type HuntRule,
  type HuntSeverity,
  type RuleType,
  type ScheduledHunt,
} from './huntingData'

export type HuntSummary = Omit<Hunt, 'rules'> & { ruleCount: number; ruleSummary: Record<string, number> }

const summarize = (h: Hunt): HuntSummary => {
  const { rules, ...rest } = h
  const ruleSummary: Record<string, number> = {}
  rules.forEach((r) => (ruleSummary[r.type] = (ruleSummary[r.type] ?? 0) + 1))
  return { ...rest, ruleCount: rules.length, ruleSummary }
}

const notFound = () => Promise.reject(new Error('This hunt doesn’t exist, was deleted, or you don’t have access to it.'))

export interface RuleInput {
  type: RuleType
  value: string
  severity: HuntSeverity
  mitre?: string[]
}

/** The client role (Nexus Financial) sees Cognna's hunts and its own organization's — never other customers'. */
const CLIENT_ORG = 'Nexus Financial'
const isClient = () => currentRole() === 'client'
const visibleHunts = () => (isClient() ? hunts.filter((h) => h.createdBy.org === 'Cognna' || h.createdBy.org === CLIENT_ORG) : hunts)
const visibleScheduled = () => (isClient() ? scheduledHunts.filter((s) => s.organization === CLIENT_ORG || s.organization === 'Cognna') : scheduledHunts)

export const huntingApi = {
  /* ---------- hunts ---------- */
  listHunts: () => respond(visibleHunts().map(summarize), []),

  getHunt: (id: string) => {
    const h = visibleHunts().find((x) => x.id === id)
    return h ? respond(summarize(h), summarize(h)) : notFound()
  },

  /** Rules of one hunt; `?rules=loading|empty|error` forces a state for this table only. */
  getRules: (id: string): Promise<HuntRule[]> => {
    const h = hunts.find((x) => x.id === id)
    const s = param('rules')
    if (s === 'loading') return new Promise(() => {})
    if (s === 'error') return new Promise((_, rej) => setTimeout(() => rej(new Error('Rules could not be loaded.')), delay()))
    if (s === 'empty') return respond([], [])
    return h ? respond(h.rules, []) : notFound()
  },

  updateHunt: (id: string, patch: Partial<Pick<Hunt, 'name' | 'description' | 'category' | 'observedCountries' | 'originCountry' | 'sector'>>) =>
    mutate(() => {
      const h = hunts.find((x) => x.id === id)
      if (!h) throw new Error('Hunt not found')
      Object.assign(h, patch, { modifiedAt: new Date().toISOString() })
      return summarize(h)
    }, 'save'),

  deleteHunt: (id: string) =>
    mutate(() => {
      const i = hunts.findIndex((x) => x.id === id)
      if (i >= 0) hunts.splice(i, 1)
      return true
    }, 'delete'),

  /** Checks the plan's hunt limit before opening Start hunt (?limit=reached → refused). */
  canStartHunt: async () => {
    await new Promise((r) => setTimeout(r, 300))
    return param('limit') !== 'reached'
  },

  addRules: (id: string, input: RuleInput[]) =>
    mutate(() => {
      const h = hunts.find((x) => x.id === id)
      const added = input.map((r) => makeRule(r.type, r.value, r.severity, r.mitre))
      h?.rules.unshift(...added)
      return added
    }, 'rules_save'),

  updateRule: (id: string, ruleId: string, input: RuleInput) =>
    mutate(() => {
      const r = hunts.find((x) => x.id === id)?.rules.find((x) => x.id === ruleId)
      if (r) Object.assign(r, input)
      return r!
    }, 'rules_save'),

  deleteRule: (id: string, ruleId: string) =>
    mutate(() => {
      const h = hunts.find((x) => x.id === id)
      if (h) h.rules = h.rules.filter((r) => r.id !== ruleId)
      return true
    }, 'rules_save'),

  /** Import: pretends to extract rules from a URL / file. */
  importRules: (id: string, count: number) =>
    mutate(() => {
      const h = hunts.find((x) => x.id === id)
      const added = Array.from({ length: count }, (_, i) =>
        makeRule(i % 2 ? 'Domain' : 'Hash', i % 2 ? `imported-${i}.example` : `${'a1b2c3d4'.repeat(8)}`, 'medium'),
      )
      h?.rules.unshift(...added)
      return added
    }, 'rules_save'),

  /* ---------- scheduled hunts ---------- */
  listScheduled: () => respond(visibleScheduled().map(({ rules, hosts, notifications, config, ...s }) => ({ ...s, ruleCount: rules.length })), []),

  getScheduled: (id: string) => {
    const s = visibleScheduled().find((x) => x.id === id)
    return s ? respond(s, s) : notFound()
  },

  /** Hunt summary for the left panel of a scheduled hunt. */
  getScheduledHunt: (id: string) => {
    const s = scheduledHunts.find((x) => x.id === id)
    const h = s && hunts.find((x) => x.id === s.huntId)
    return h ? respond(summarize(h), summarize(h)) : notFound()
  },

  /** scope 'one' cancels this run; 'following' cancels the whole series. */
  cancelScheduled: (id: string, _scope: 'one' | 'following') =>
    mutate(() => {
      const i = scheduledHunts.findIndex((x) => x.id === id)
      if (i >= 0) scheduledHunts.splice(i, 1)
      return true
    }, 'cancel'),

  reschedule: (id: string, startAt: string, repeat: string | null) =>
    mutate(() => {
      const s = scheduledHunts.find((x) => x.id === id)
      if (s) Object.assign(s, { startAt, repeat })
      return s!
    }, 'reschedule'),

  saveScheduled: (id: string, patch: { rules: HuntRule[]; hosts: HuntHost[]; config: HuntConfig; notifications: HuntNotification[]; repeat: string | null }) =>
    mutate(() => {
      const s = scheduledHunts.find((x) => x.id === id)
      if (s) Object.assign(s, structuredClone(patch))
      return s!
    }, 'save'),

  /** Runs a scheduled hunt now — the results open in Hunt Results. */
  huntNow: (id: string) =>
    mutate(() => {
      const s = scheduledHunts.find((x) => x.id === id)
      if (!s) throw new Error('This scheduled hunt no longer exists.')
      recordRun({
        huntId: s.huntId,
        title: s.title,
        severity: s.severity,
        huntType: s.huntType === 'Threat Intelligence Hunt' ? 'Threat Intelligence' : 'Custom hunt',
        org: s.hosts[0]?.org,
        rulesAdded: s.rules.length,
        query: s.rules.map((r) => `${r.type.toLowerCase().replace(' ', '_')}:"${r.value.split('\n')[0]}"`).join(' OR '),
        hosts: s.hosts.map((h) => ({ id: h.assetId, name: h.name, os: h.os, ip: h.ip, status: h.status })),
      })
      return s.huntId
    }, 'hunt'),

  listHosts: () => respond(allHosts, []),
}

export type ScheduledRow = Awaited<ReturnType<typeof huntingApi.listScheduled>>[number]
export type { ScheduledHunt }
