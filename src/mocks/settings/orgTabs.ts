/**
 * Fake API for View Organization › tabs + Edit Organization › Sensors (api.orgTabs).
 * Reads honour ?state=loading|empty|error (+ ?delay=), and ?tabState=loading|empty|error which forces only
 * these tab requests (the View / Edit Organization page around them keeps loading normally). Writes fail on their flag:
 *   ?clients=error   delete client
 *   ?asset=error     edit department / type / tags
 *   ?integration=error  activate / deactivate / cancel request
 *   ?addon=error     edit add-on limit
 *   ?offer=error     activate / reject / new version / upload / complete / deactivate offer
 *   ?sensor=error    enable / disable sensor
 */
import { delay, mutate, param, respond } from '../respond'
import {
  seedOrg,
  today,
  type OfferVersion,
  type OrgAsset,
  type OrgOffer,
  type OrgSensor,
  type OrgTabsStore,
  type SensorKind,
} from './orgTabsData'

export type * from './orgTabsData'
export { assetDepartments, assetTags, assetTypes } from './orgTabsData'

/** respond() plus ?tabState=… scoped to the tab data. */
function read<T>(data: T, empty: T): Promise<T> {
  const t = param('tabState')
  if (t !== 'loading' && t !== 'empty' && t !== 'error') return respond(data, empty)
  return new Promise((resolve, reject) => {
    if (t === 'loading') return
    setTimeout(() => {
      if (t === 'error') reject(new Error('The service did not respond. Check your connection and try again.'))
      else resolve(structuredClone(empty))
    }, delay())
  })
}

const stores = new Map<string, OrgTabsStore>()
const db = (orgId: string) => {
  let s = stores.get(orgId)
  if (!s) stores.set(orgId, (s = seedOrg(orgId)))
  return s
}

/** Find an offer or a version row by id ("3" or "3.2"). */
function findOffer(s: OrgTabsStore, id: string): { offer: OrgOffer; version?: OfferVersion } {
  for (const o of s.offers) {
    if (o.id === id) return { offer: o }
    const v = o.versions?.find((x) => x.id === id)
    if (v) return { offer: o, version: v }
  }
  throw new Error('This offer no longer exists.')
}

export const orgTabsApi = {
  // Org. clients
  clients: (orgId: string) => read(db(orgId).clients, []),
  deleteClient: (orgId: string, id: string) =>
    mutate(() => {
      const s = db(orgId)
      s.clients = s.clients.filter((c) => c.id !== id)
      return s.clients
    }, 'clients'),

  // Assets list
  assets: (orgId: string) => read(db(orgId).assets, []),
  updateAsset: (orgId: string, id: string, patch: Partial<Pick<OrgAsset, 'department' | 'type' | 'tags'>>) =>
    mutate(() => {
      const a = db(orgId).assets.find((x) => x.id === id)
      if (!a) throw new Error('This asset no longer exists.')
      Object.assign(a, patch)
      return a
    }, 'asset'),

  // Integrations
  integrations: (orgId: string) => read(db(orgId).integrations, []),
  setIntegration: (orgId: string, id: string, action: 'activate' | 'deactivate' | 'cancel-request') =>
    mutate(() => {
      const s = db(orgId)
      if (action === 'cancel-request') {
        s.integrations = s.integrations.filter((x) => x.id !== id)
        return s.integrations
      }
      const it = s.integrations.find((x) => x.id === id)
      if (it) {
        it.status = action === 'activate' ? 'Active' : 'Inactive'
        if (action === 'activate') it.activatedAt = today()
      }
      return s.integrations
    }, 'integration'),

  // Consumption
  addOns: (orgId: string) => read(db(orgId).addOns, []),
  updateAddOn: (orgId: string, id: string, outOf: number) =>
    mutate(() => {
      const a = db(orgId).addOns.find((x) => x.id === id)
      if (a) Object.assign(a, { outOf, lastUpdate: today() })
      return db(orgId).addOns
    }, 'addon'),

  // MarketPlace
  offers: (orgId: string) => read(db(orgId).offers, []),
  offerAction: (
    orgId: string,
    id: string,
    action: 'activate' | 'reject' | 'new-version' | 'upload-file' | 'mark-complete' | 'deactivate',
    file?: string,
  ) =>
    mutate(() => {
      const s = db(orgId)
      const { offer, version } = findOffer(s, id)
      const row = version ?? offer
      switch (action) {
        case 'activate':
          Object.assign(row, { status: 'Active', activatedAt: today(), file })
          break
        case 'reject':
          if (version) offer.versions = offer.versions!.filter((v) => v !== version)
          else s.offers = s.offers.filter((o) => o !== offer)
          break
        case 'upload-file':
          row.file = file
          break
        case 'mark-complete':
          row.status = 'Completed'
          break
        case 'deactivate':
          row.status = 'Inactive'
          break
        case 'new-version': {
          const versions: OfferVersion[] = offer.versions ?? [
            { id: `${offer.id}.1`, name: `${offer.name} 1`, activatedAt: offer.activatedAt, status: offer.status as OfferVersion['status'], file: offer.file },
          ]
          versions.forEach((v) => v.status === 'Active' && (v.status = 'Inactive'))
          const n = versions.length + 1
          versions.push({ id: `${offer.id}.${n}`, name: `${offer.name} 1.${n - 1}`, activatedAt: today(), status: 'Active', file })
          Object.assign(offer, { versions, status: 'New version' })
          break
        }
      }
      return s.offers
    }, 'offer'),

  // Sensors (Edit Organization)
  sensors: (orgId: string) => read(db(orgId).sensors, []),
  setSensor: (orgId: string, kind: SensorKind, patch: Partial<OrgSensor>) =>
    mutate(() => {
      const s = db(orgId).sensors.find((x) => x.kind === kind)
      if (s) Object.assign(s, patch)
      return db(orgId).sensors
    }, 'sensor'),
}
