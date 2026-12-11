/**
 * Fake Marketplace API (api.marketplace). Honours ?state=loading|empty|error and ?delay=.
 * Mutations: ?request=error fails "Request service", ?export=error fails report exports.
 */
import { mutate, respond } from '../respond'
import { buildGapReport, buildVaReport, offersSeed, type GapReport, type Offer, type VaReport } from './marketplaceData'
import { currentUser } from '../session'

export * from './marketplaceData'

let offers: Offer[] = structuredClone(offersSeed)

const today = () =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const marketplaceApi = {
  listOffers: (): Promise<Offer[]> => respond(offers, []),

  getOffer: (id: string): Promise<Offer | null> => respond(offers.find((o) => o.id === id) ?? null, null),

  /** Request an available offer: Cognna gets an email, the offer switches to Requested. */
  requestOffer: (id: string): Promise<Offer> =>
    mutate(() => {
      offers = offers.map((o) =>
        o.id === id && o.status === 'available'
          ? { ...o, status: 'requested' as const, requestedBy: currentUser.name, requestedOn: today() }
          : o,
      )
      return offers.find((o) => o.id === id)!
    }, 'request'),

  getVaReport: (id: string, version: string): Promise<VaReport> =>
    respond(buildVaReport(id, version), { ...buildVaReport(id, version), rows: [], topAssets: [], findings: 0, affectedItems: 0, severity: { critical: 0, high: 0, medium: 0, low: 0 } }),

  getGapReport: (id: string): Promise<GapReport> =>
    respond(buildGapReport(id), { ...buildGapReport(id), controls: [] }),

  /** Export a report (PDF / CSV). Fails with ?export=error. */
  exportReport: (id: string, format: string): Promise<{ id: string; format: string }> => mutate(() => ({ id, format }), 'export'),
}
