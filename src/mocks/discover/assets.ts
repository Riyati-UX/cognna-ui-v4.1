/**
 * Fake API for Discover › Assets Management (api.assets).
 *   ?state=loading|empty|error     list + overview (respond)
 *   ?assetState=loading|error      single asset (side panel content / asset page)
 *   ?save=error                    inline edits (department, type, tags, criticality, status) fail
 *   ?delete=error                  Mark as deleted fails
 *   ?contain=error                 containment fails
 */
import { mutate, param, respond, wait, delay } from '../respond'
import {
  assetsSeed,
  assetTypes,
  capabilitiesFor,
  containActions,
  containVendors,
  departments,
  NOW_MS,
  tagCatalog,
  type Asset,
  type ContainActionId,
} from './assetsData'
import { currentRole } from '../session'

export * from './assetsData'

const store: Asset[] = structuredClone(assetsSeed)
const catalog = { departments: [...departments], types: [...assetTypes], tags: [...tagCatalog] }

/** Client role sees its own tenant only; Super User / MSSP see every tenant. */
const visible = () => (currentRole() === 'client' ? store.filter((a) => a.organization === 'Northwind Logistics') : store)

export type TimeRange = 'session' | '30d' | '60d' | '90d'
export const timeRanges: { id: TimeRange; label: string; days: number }[] = [
  { id: 'session', label: 'Since last session', days: 2 },
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '60d', label: 'Last 60 days', days: 60 },
  { id: '90d', label: 'Last 90 days', days: 90 },
]

export type CoverageLevel = 'full' | 'mid' | 'low' | 'none'
export function coverageOf(a: Pick<Asset, 'agents'>) {
  const total = a.agents.length
  const enabled = a.agents.filter((g) => g.status === 'enabled').length
  const ratio = total ? enabled / total : 0
  const level: CoverageLevel = ratio === 1 ? 'full' : ratio >= 0.5 ? 'mid' : ratio > 0 ? 'low' : 'none'
  return { total, enabled, level, protected: ratio === 1 }
}

export interface OverviewKpi {
  id: 'total' | 'protected' | 'unprotected' | 'recent'
  label: string
  value: number
  delta: number
  /** Up is good? (Not protected: down is good.) */
  goodWhenDown?: boolean
  series: number[]
}

function overview(range: TimeRange): OverviewKpi[] {
  const live = visible().filter((a) => !a.deleted)
  const days = timeRanges.find((r) => r.id === range)!.days
  const prot = live.filter((a) => coverageOf(a).protected).length
  const recent = live.filter((a) => NOW_MS - Date.parse(a.addedAt) <= days * 86_400_000).length
  const wave = (seed: number, base: number) =>
    Array.from({ length: 16 }, (_, i) => Math.max(0, base + Math.round(Math.sin(i / 1.6 + seed) * Math.max(1, base * 0.08))))
  const f = { session: 1, '30d': 2.6, '60d': 3.9, '90d': 5.2 }[range]
  return [
    { id: 'total', label: 'Total', value: live.length, delta: 1.4 * f, series: wave(1, live.length) },
    { id: 'protected', label: 'Protected', value: prot, delta: 2.1 * f, series: wave(2, prot) },
    { id: 'unprotected', label: 'Not Protected', value: live.length - prot, delta: -1.2 * f, goodWhenDown: true, series: wave(3, live.length - prot) },
    { id: 'recent', label: 'Recently added', value: recent, delta: 3.3 * f, series: wave(4, recent) },
  ]
}

function find(id: string) {
  const a = store.find((x) => x.id === id)
  if (!a) throw new Error(`Asset ${id} was not found.`)
  return a
}

export interface AssetPatch {
  department?: string | null
  type?: string
  tags?: string[]
  criticality?: Asset['criticality']
  status?: Asset['status']
}

export interface ContainRequest {
  id: string
  action: ContainActionId
  vendorIds: string[]
  domain?: string
  /** Why the routing policy was overridden (audit trail). */
  reason?: string
}

export const assetsApi = {
  list: () => respond(visible(), [] as Asset[]),
  overview: (range: TimeRange) => respond(overview(range), [] as OverviewKpi[]),
  catalog: () => ({ departments: [...catalog.departments], types: [...catalog.types], tags: [...catalog.tags] }),

  /** One asset (side panel / asset page). Honours ?assetState=loading|error as well as ?state. */
  get: (id: string): Promise<Asset> => {
    const s = param('assetState')
    if (s === 'loading') return new Promise(() => {})
    if (s === 'error')
      return wait(delay()).then(() => {
        throw new Error('Something went wrong while fetching this asset. Nothing was changed — retry, or open the full asset page.')
      })
    const a = store.find((x) => x.id === id)
    if (!a) return wait(delay()).then(() => Promise.reject(new Error(`No asset with the id “${id}”. It may have been removed.`)))
    return respond(a, a)
  },

  update: (ids: string[], patch: AssetPatch) =>
    mutate(() => {
      if (patch.department && !catalog.departments.includes(patch.department)) catalog.departments.push(patch.department)
      if (patch.type && !catalog.types.includes(patch.type)) catalog.types.push(patch.type)
      patch.tags?.forEach((t) => !catalog.tags.includes(t) && catalog.tags.push(t))
      return ids.map((id) => Object.assign(find(id), patch))
    }, 'save'),

  markDeleted: (ids: string[]) =>
    mutate(
      () =>
        ids.map((id) => Object.assign(find(id), { deleted: true, deletedAt: new Date(NOW_MS).toISOString() })),
      'delete',
    ),

  restore: (ids: string[]) =>
    mutate(() => ids.map((id) => Object.assign(find(id), { deleted: false, deletedAt: null })), 'delete', 500),

  /** Vendors that manage this host and can run the action, in routing-policy order. */
  containOptions: (asset: Asset, action: ContainActionId) =>
    containVendors
      .filter((v) => v.manages(asset) && v.actions.includes(action))
      .map(({ id, name, kind }) => ({ id, name, kind, online: true, lastSeen: '1 min ago' })),

  contain: (req: ContainRequest) =>
    mutate(() => {
      const a = find(req.id)
      if (a.protectedTarget) throw new Error('This asset is a protected target.')
      if (req.action === 'quarantine') a.status = 'Quarantined'
      if (req.action === 'shutdown') a.status = 'Inactive'
      return a
    }, 'contain'),
}

export { containActions, capabilitiesFor }
