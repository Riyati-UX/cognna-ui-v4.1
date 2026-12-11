/**
 * Fake API for Settings › Plan and Billing (api.billing).
 * URL flags (besides ?state / ?delay from respond.ts):
 *   ?plan=starter|business|advanced|enterprise     current plan (default advanced)
 *   ?sub=trial|cancelled|expired                   subscription status (default active)
 *   ?pending=1                                     an upgrade request is waiting (Change Plan locked)
 *   ?viewonly=1                                    signed-in user isn't an Administrator
 *   ?addons=requested|active|almost|limit|adjusting|adjusted   add-on states
 *   ?submit=error   add-on / adjust-volume request fails · ?change=error  plan change request fails
 *   ?save=error     billing info / feature value save fails
 */
import { mutate, param, respond } from '../respond'
import {
  addons as addonSeed,
  billingInfo as infoSeed,
  consumptionsFor,
  type Addon,
  type BillingInfo,
  type PlanId,
  type SubStatus,
} from './billingData'

export * from './billingData'

const planParam = (): PlanId => {
  const p = param('plan')
  return p === 'starter' || p === 'business' || p === 'enterprise' ? p : 'advanced'
}
const subParam = (): SubStatus => {
  const s = param('sub')
  return s === 'trial' || s === 'cancelled' || s === 'expired' ? s : 'active'
}

function seedAddons(): Addon[] {
  const a = structuredClone(addonSeed)
  const f = param('addons')
  if (f === 'requested') a[0].state = 'requested'
  if (f === 'active' || f === 'almost' || f === 'limit' || f === 'adjusting' || f === 'adjusted') {
    const used = f === 'limit' ? 300 : f === 'almost' ? 275 : f === 'adjusted' ? 10 : 140
    const limit = f === 'adjusted' ? 400 : 300
    a[0] = { ...a[0], state: 'active', used, limit, adjustPending: f === 'adjusting' ? 100 : undefined }
    a[1] = { ...a[1], state: 'active', used: f === 'adjusted' ? 10 : used, limit: 300 }
  }
  return a
}

let addons = seedAddons()
let info: BillingInfo = structuredClone(infoSeed)
let pending: { to: PlanId; on: string } | null = param('pending') ? { to: 'business', on: '10 Dec 2026' } : null
let consumptions = consumptionsFor(planParam())

export interface BillingOverview {
  plan: PlanId
  status: SubStatus
  /** Expires on / Trial ends on / Access until / Expired on */
  date: string
  pending: { to: PlanId; on: string } | null
  viewOnly: boolean
  consumptions: ReturnType<typeof consumptionsFor>
}

function overview(): BillingOverview {
  const status = subParam()
  return {
    plan: planParam(),
    status,
    date: status === 'trial' ? '25 December, 2026' : status === 'expired' ? '25 October, 2026' : '25 February, 2027',
    pending,
    viewOnly: !!param('viewonly'),
    consumptions,
  }
}

export const billingApi = {
  /** Sync: plan + status from the URL, known before data loads (the summary header stays live). */
  currentPlan: planParam,
  currentStatus: subParam,
  overview: () => respond(overview(), { ...overview(), consumptions: [] }),
  addons: () => respond(addons, []),
  billingInfo: () => respond(info, Object.fromEntries(Object.keys(info).map((k) => [k, ''])) as unknown as BillingInfo),

  requestAddon: (id: string) =>
    mutate(() => {
      addons = addons.map((a) => (a.id === id ? { ...a, state: 'requested' as const } : a))
      return addons
    }, 'submit'),
  adjustVolume: (id: string, extra: number) =>
    mutate(() => {
      addons = addons.map((a) => (a.id === id ? { ...a, adjustPending: extra } : a))
      return addons
    }, 'submit'),
  requestPlanChange: (to: PlanId) =>
    mutate(() => {
      pending = { to, on: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }
      return pending
    }, 'change'),
  saveBillingInfo: (next: BillingInfo) =>
    mutate(() => {
      info = { ...next }
      return info
    }, 'save'),
  /** MSSP: set a client's feature limit (View Organization › Consumption). */
  setFeatureLimit: (id: string, limit: number) =>
    mutate(() => {
      consumptions = consumptions.map((c) => (c.id === id ? { ...c, limit } : c))
      return consumptions
    }, 'save'),
}
