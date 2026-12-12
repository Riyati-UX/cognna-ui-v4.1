/**
 * Fake API for Discover › Attack Surface — `api.attackSurface`.
 *   ?state=loading|empty|error   every read (collections, collection, findings)
 *   ?limit=reached               start with 3 collections (limit reached)
 *   ?save=error                  New / Edit collection, issue severity fail
 *   ?scan=error                  On demand scan / Start scanning fail
 *   ?seed=error                  Add seed fails
 *   ?delete=error                Delete seed fails
 *   ?tags=error                  Technology labels fail
 */
import type { Severity } from '../types'
import { mutate, param, respond } from '../respond'
import {
  MAX_COLLECTIONS,
  labelPool,
  seedCollections,
  thirdCollection,
  type Collection,
  type Entity,
  type Issue,
  type Scan,
  type Seed,
  type SeedType,
  type Technology,
  type Workflow,
} from './attackSurfaceData'

export type { Collection, Entity, Issue, Scan, ScanStatus, Seed, SeedType, Technology, Workflow } from './attackSurfaceData'
export { MAX_COLLECTIONS, seedTypes, workflows } from './attackSurfaceData'

let collections: Collection[] = structuredClone(param('limit') === 'reached' ? [...seedCollections, thirdCollection] : seedCollections)

export interface CollectionSummary {
  id: string
  name: string
  workflow: Workflow
  entities: number
  issues: number
  seeds: number
  lastScan: string
}
export interface CollectionsOverview {
  collections: CollectionSummary[]
  totalSeeds: number
  totalScans: number
  lastUpdate: string
}
export interface CollectionDetail {
  id: string
  name: string
  workflow: Workflow
  seeds: Seed[]
  scans: Scan[]
  counts: { issues: number; entities: number; technologies: number }
}
export interface SeedInput {
  name: string
  type: SeedType
}
export interface CollectionInput {
  name: string
  workflow: Workflow
  seeds: SeedInput[]
}

const summary = (c: Collection): CollectionSummary => ({
  id: c.id,
  name: c.name,
  workflow: c.workflow,
  entities: c.entities.length,
  issues: c.issues.length,
  seeds: c.seeds.length,
  lastScan: c.lastScan,
})
const detail = (c: Collection): CollectionDetail => ({
  id: c.id,
  name: c.name,
  workflow: c.workflow,
  seeds: c.seeds,
  scans: c.scans,
  counts: { issues: c.issues.length, entities: c.entities.length, technologies: c.technologies.length },
})
const find = (id: string) => {
  const c = collections.find((x) => x.id === id)
  if (!c) throw new Error('This collection doesn’t exist or was removed.')
  return c
}
const iso = () => new Date().toISOString()
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'collection'
let seq = 0
const mkSeed = (s: SeedInput): Seed => ({
  id: `seed-new-${++seq}`,
  name: s.name.trim(),
  type: s.type,
  addedAt: iso(),
  updatedAt: iso(),
  port: s.type === 'IP address' || s.type === 'Netblock' ? 445 : 443,
  network: 'Corporate WAN',
})

/** Domain, IPv4, CIDR netblock or http(s) URL. */
export function isValidSeed(v: string) {
  const s = v.trim()
  const ip = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
  const cidr = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}\/([12]?\d|3[0-2])$/
  const domain = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i
  if (ip.test(s) || cidr.test(s) || domain.test(s)) return true
  try {
    const u = new URL(s)
    return (u.protocol === 'http:' || u.protocol === 'https:') && domain.test(u.hostname)
  } catch {
    return false
  }
}

export const attackSurfaceApi = {
  overview: () => {
    const data: CollectionsOverview = {
      collections: collections.map(summary),
      totalSeeds: collections.reduce((n, c) => n + c.seeds.length, 0),
      totalScans: collections.reduce((n, c) => n + c.scans.length, 0),
      lastUpdate: collections[0]?.lastScan ?? iso(),
    }
    return respond(data, { collections: [], totalSeeds: 0, totalScans: 0, lastUpdate: data.lastUpdate })
  },
  collection: (id: string) => {
    const c = collections.find((x) => x.id === id)
    if (!c) return Promise.reject(new Error('This collection doesn’t exist or was removed.'))
    const d = detail(c)
    return respond(d, { ...d, seeds: [], scans: [] })
  },
  issues: (id: string) => respond<Issue[]>(collections.find((c) => c.id === id)?.issues ?? [], []),
  entities: (id: string) => respond<Entity[]>(collections.find((c) => c.id === id)?.entities ?? [], []),
  technologies: (id: string) => respond<Technology[]>(collections.find((c) => c.id === id)?.technologies ?? [], []),
  labelPool: () => labelPool,
  count: () => collections.length,
  get: (id: string) => collections.find((c) => c.id === id),

  createCollection: (input: CollectionInput) =>
    mutate(() => {
      if (collections.length >= MAX_COLLECTIONS) throw new Error('You’ve reached the maximum of three collections.')
      let id = slug(input.name)
      while (collections.some((c) => c.id === id)) id += '-2'
      const c: Collection = {
        id,
        name: input.name.trim(),
        workflow: input.workflow,
        lastScan: iso(),
        seeds: input.seeds.map(mkSeed),
        scans: [],
        issues: [],
        entities: [],
        technologies: [],
      }
      collections = [...collections, c]
      return summary(c)
    }),
  updateCollection: (id: string, input: CollectionInput) =>
    mutate(() => {
      const c = find(id)
      const keep = c.seeds.filter((s) => input.seeds.some((x) => x.name.trim() === s.name))
      const added = input.seeds.filter((x) => !c.seeds.some((s) => s.name === x.name.trim())).map(mkSeed)
      Object.assign(c, { name: input.name.trim(), workflow: input.workflow, seeds: [...keep, ...added] })
      return summary(c)
    }),
  scanCollection: (id: string) =>
    mutate(() => {
      const c = find(id)
      const scans: Scan[] = c.seeds.slice(0, 3).map((s, i) => ({
        id: `scan-new-${++seq}`,
        engine: (['Nuclei', 'Amass', 'Nmap'] as const)[i % 3],
        seed: s.name,
        status: 'Running',
        entities: 0,
        startedAt: iso(),
      }))
      c.scans = [...scans, ...c.scans]
      c.lastScan = iso()
      return summary(c)
    }, 'scan'),
  scanSeed: (id: string, seedId: string) =>
    mutate(() => {
      const c = find(id)
      const s = c.seeds.find((x) => x.id === seedId)!
      c.scans = [{ id: `scan-new-${++seq}`, engine: 'Nuclei', seed: s.name, status: 'Running', entities: 0, startedAt: iso() }, ...c.scans]
      c.lastScan = iso()
      return detail(c)
    }, 'scan'),
  addSeed: (id: string, seed: SeedInput) =>
    mutate(() => {
      const c = find(id)
      c.seeds = [mkSeed(seed), ...c.seeds]
      return detail(c)
    }, 'seed'),
  deleteSeed: (id: string, seedId: string) =>
    mutate(() => {
      const c = find(id)
      c.seeds = c.seeds.filter((s) => s.id !== seedId)
      return detail(c)
    }, 'delete'),
  setSeverity: (id: string, issueId: string, severity: Severity) =>
    mutate(() => {
      const c = find(id)
      c.issues = c.issues.map((i) => (i.id === issueId ? { ...i, severity } : i))
      return c.issues.find((i) => i.id === issueId)!
    }),
  setLabels: (id: string, techId: string, labels: string[]) =>
    mutate(() => {
      const c = find(id)
      c.technologies = c.technologies.map((t) => (t.id === techId ? { ...t, labels } : t))
    }, 'tags'),
}
