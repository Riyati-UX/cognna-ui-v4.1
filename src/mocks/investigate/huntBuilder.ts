/**
 * api.huntBuilder — Investigate › Hunting › Add new / Start / Schedule / Publish.
 *   reads honour ?state=loading|empty|error and ?delay=
 *   writes fail on ?save=error (create hunt) · ?start=error (Finish / start hunt) ·
 *   ?schedule=error (Schedule Hunt modal) · ?publish=error (Publish More / End Publish)
 */
import { mutate, respond } from '../respond'
import { hunts, insertHunt, setHuntSchedule } from './huntingData'
import { recordRun } from './huntResults'
import { rules as intelRules, tactics, techniqueCode, techniques as intelTechniques } from '../detect/threatIntelData'
import {
  defaultSettings,
  hosts,
  makeHits,
  newRuleId,
  publishableOrgs,
  records,
  seedRecord,
  type HuntRecord,
  type HuntRule,
  type HuntSchedule,
  type HuntSettings,
  type HuntNotification,
  weeklySchedule,
} from './huntBuilderData'

export type {
  HuntRecord,
  HuntRule,
  HuntHost,
  HuntNotification,
  HuntSchedule,
  HuntSettings,
  HuntHit,
  PublishedOrg,
  Repeat,
  RuleSeverity,
  RuleType,
} from './huntBuilderData'
export { cpuOptions, countries, notificationTriggers, ruleTypes, sectorOptions, severityOptions } from './huntBuilderData'

/** Record for a hunt id: the hunting list's name/description win when the id exists there. */
function record(id: string): HuntRecord {
  const rec = records.get(id) ?? seedRecord(id)
  const listed = hunts.find((h) => h.id === id)
  if (listed && !synced.has(id)) {
    synced.add(id)
    rec.name = listed.name
    if (listed.description) rec.description = listed.description
    rec.createdBy = listed.createdBy?.name ?? rec.createdBy
    rec.createdAt = listed.createdAt || rec.createdAt
    rec.modifiedAt = listed.modifiedAt || rec.modifiedAt
    rec.status = listed.status || rec.status
    if (listed.severity && listed.severity !== 'custom') rec.severity = listed.severity
    rec.type = listed.huntType === 'Threat Intelligence Hunt' ? 'Threat Intelligence' : 'Custom Hunt'
    rec.schedule = listed.schedule ? (rec.schedule ?? weeklySchedule()) : null
    if (listed.rules?.length) rec.rules = listed.rules.map((r) => ({ id: r.id, type: r.type, value: r.value, severity: r.severity }))
  }
  return rec
}
const synced = new Set<string>()

/** Push builder changes back to the hunting list entry so /investigate/hunting/:id shows them. */
function syncListed(id: string, rec: HuntRecord, extra: { status?: string; schedule?: string | null } = {}) {
  const listed = hunts.find((h) => h.id === id)
  if (!listed) return
  listed.severity = rec.severity
  listed.huntType = rec.type === 'Threat Intelligence' ? 'Threat Intelligence Hunt' : 'Custom Hunt'
  listed.rules = rec.rules.map((r) => ({ ...r }))
  listed.modifiedAt = new Date().toISOString()
  if (rec.intel) {
    listed.category = rec.intel.category
    listed.observedCountries = rec.intel.observed
    listed.originCountry = rec.intel.origin
    listed.sector = rec.intel.sectors
  }
  if (extra.status) listed.status = extra.status
  if (extra.schedule !== undefined) listed.schedule = extra.schedule
}

export interface HuntDraft {
  name: string
  severity: string
  description: string
  rules: HuntRule[]
  intel: { category: string; observed: string; origin: string; sectors: string }
}

export interface CreateHuntInput extends HuntDraft {
  type: HuntRecord['type']
}

export interface StartHuntInput {
  rules: HuntRule[]
  hostIds: string[]
  settings: HuntSettings
  schedule: HuntSchedule | null
  notifications: HuntNotification[]
}

function techniqueDraft(code: string): HuntDraft {
  const t = intelTechniques.find((x) => techniqueCode(x.id) === code.toUpperCase())
  if (!t) return { ...emptyDraft(), name: `Hunt for ${code}` }
  const tactic = tactics.find((x) => x.id === t.tacticId)?.name ?? 'MITRE ATT&CK'
  const mapped = intelRules.filter((r) => t.ruleIds.includes(r.id)).slice(0, 6)
  return {
    ...emptyDraft(),
    name: `${t.name} (${code})`,
    severity: t.severity === 'info' ? 'low' : t.severity,
    description: `Looks for ${t.name} (${code}, ${tactic}) on managed endpoints. The rules come from the detections mapped to this technique in Threat Intelligence.`,
    rules: mapped.map((r) => ({
      id: newRuleId(),
      type: 'SIGMA' as const,
      value: r.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
      severity: t.severity === 'info' ? 'low' : t.severity,
    })),
  }
}

const scheduleStart = (s: HuntSchedule) => new Date(`${s.startDate}T${s.startTime || '00:00'}:00`).toISOString()

/** A started hunt shows up in Hunt Results as an "In progress" run. */
function startRun(rec: HuntRecord, hostIds: string[]) {
  return recordRun({
    huntId: rec.id,
    title: rec.name,
    severity: rec.severity,
    huntType: rec.type === 'Threat Intelligence' ? 'Threat Intelligence' : 'Custom hunt',
    org: hosts.find((h) => hostIds.includes(h.id))?.org,
    rulesAdded: rec.rules.length,
    query: ruleQuery(rec.rules),
    hosts: hosts.filter((h) => hostIds.includes(h.id)),
  })
}

const emptyDraft = (): HuntDraft => ({
  name: '',
  severity: '',
  description: '',
  rules: [],
  intel: { category: '', observed: '', origin: '', sectors: '' },
})

const ruleQuery = (rules: HuntRule[]) => rules.map((r) => `${r.type.toLowerCase().replace(' ', '_')}:"${r.value}"`).join(' OR ')

export const huntBuilderApi = {
  /**
   * Add new hunt form. `from` = copy an existing hunt (?from=HNT-101); `technique` = MITRE technique from
   * Detect › Threat Intelligence ("Hunt for T1548") → name, severity, description and its mapped rules as SIGMA rules.
   */
  draft: (from?: string | null, technique?: string | null) => {
    if (!from && technique) return respond(techniqueDraft(technique), emptyDraft())
    if (!from) return respond(emptyDraft(), emptyDraft())
    const r = record(from)
    return respond<HuntDraft>(
      {
        name: `${r.name} (copy)`,
        severity: r.severity,
        description: r.description,
        rules: r.rules.slice(0, 5).map((x, i) => ({ ...x, id: `copy-${i}-${x.id}` })),
        intel: r.intel ?? { category: '', observed: '', origin: '', sectors: '' },
      },
      emptyDraft(),
    )
  },

  /** One hunt with everything the Start / Review / Publish pages show. */
  hunt: (id: string) => respond(record(id), { ...record(id), rules: [], notifications: [], published: [], hostIds: [] }),

  hosts: () => respond(hosts, []),

  /** Save on Add new hunt → creates the hunt (status Draft) in the hunting list. */
  createHunt: (input: CreateHuntInput) =>
    mutate(() => {
      const id = insertHunt({
        name: input.name.trim(),
        description: input.description.trim(),
        query: ruleQuery(input.rules),
        status: 'Unpublished',
      })
      seedRecord(id, {
        name: input.name.trim(),
        description: input.description.trim(),
        severity: input.severity as HuntRecord['severity'],
        type: input.type,
        status: 'Unpublished',
        createdBy: 'Ahmed Sami',
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString(),
        rules: input.rules,
        hostIds: [],
        notifications: [],
        schedule: null,
        settings: defaultSettings(),
        published: [],
        intel: input.type === 'Threat Intelligence' ? input.intel : undefined,
      })
      synced.add(id)
      syncListed(id, records.get(id)!)
      return { id, rules: input.rules.length }
    }, 'save'),

  /**
   * Finish on Start hunt. With a schedule the hunt is scheduled, otherwise it starts now.
   * Hunts that are not in the hunting list yet are added there (insertHunt) so /investigate/hunting/:id resolves.
   */
  startHunt: (id: string, input: StartHuntInput, scheduleText: string | null) =>
    mutate(() => {
      const rec = record(id)
      let huntId = id
      const status = input.schedule ? 'Scheduled' : 'In progress'
      if (!hunts.some((h) => h.id === id)) {
        huntId = insertHunt({ name: rec.name, description: rec.description, query: ruleQuery(input.rules), schedule: scheduleText, status: 'Unpublished' })
        synced.add(huntId)
      }
      const next = { ...rec, ...input, id: huntId, status, modifiedAt: new Date().toISOString() }
      records.set(huntId, next)
      // Running / scheduling doesn't publish the hunt to organizations (that's Hunt Status → Publish More).
      syncListed(huntId, next, { schedule: scheduleText })
      // Scheduled → on the Scheduled Hunting calendar; otherwise it runs now → a result in Hunt Results.
      if (input.schedule) setHuntSchedule(huntId, scheduleStart(input.schedule), scheduleText, input.hostIds)
      const runId = input.schedule ? null : startRun(next, input.hostIds)
      return { id: huntId, hosts: input.hostIds.length, status, runId }
    }, 'start'),

  /** Schedule Hunt modal (review page) — saves the schedule on the hunt. */
  scheduleHunt: (id: string, schedule: HuntSchedule | null, scheduleText: string | null) =>
    mutate(() => {
      const rec = record(id)
      rec.schedule = schedule
      rec.modifiedAt = new Date().toISOString()
      syncListed(id, rec, { schedule: scheduleText })
      setHuntSchedule(id, schedule ? scheduleStart(schedule) : null, scheduleText, rec.hostIds)
      return rec
    }, 'schedule'),

  /** Organizations the hunt can still be published to (Publish More side panel). */
  publishableOrgs: (id: string) => {
    const taken = new Set(record(id).published.map((o) => o.id))
    return respond(
      publishableOrgs.filter((o) => !taken.has(o.id)),
      [],
    )
  },

  publish: (id: string, orgIds: string[]) =>
    mutate(() => {
      const rec = record(id)
      const add = publishableOrgs.filter((o) => orgIds.includes(o.id) && !rec.published.some((p) => p.id === o.id))
      rec.published = [...rec.published, ...add]
      rec.status = 'Published'
      syncListed(id, rec, { status: 'Published' })
      return rec
    }, 'publish'),

  endPublish: (id: string) =>
    mutate(() => {
      const rec = record(id)
      rec.published = []
      rec.status = 'Unpublished'
      syncListed(id, rec, { status: 'Unpublished' })
      return rec
    }, 'publish'),

  /** Results preview while a started hunt runs. */
  hits: (id: string) => respond(makeHits(Number(id.replace(/\D/g, '')) || 1), []),

  sensorUrl: (id: string) => `https://downloads.cognna.example/sensor?hunt=${encodeURIComponent(id)}`,
}
