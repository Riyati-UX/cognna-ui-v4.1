/**
 * Fake API for Settings › API Access (api.apiAccess).
 * URL flags (besides ?state / ?delay from respond.ts):
 *   ?plan=starter|advanced|business|enterprise   plan (default advanced; starter = upsell page)
 *   ?keys=over                                   27 active keys on a 10-key plan (over the limit)
 *   ?downgraded=1                                plan just changed to Business with 6 active keys
 *   ?usage=unavailable                           per-key usage / usage analytics can't load
 *   ?access=denied                               signed-in user isn't an Administrator
 *   ?create=error ?save=error ?rotate=error ?revoke=error ?delete=error   make that action fail
 */
import { mutate, param, respond } from '../respond'
import {
  activity,
  apiKeys,
  logs,
  manyKeys,
  permissionGroups,
  plans,
  usage,
  type ApiActivity,
  type ApiKey,
  type ApiPlan,
} from './apiAccessData'

export * from './apiAccessData'

let keys: ApiKey[] = structuredClone(apiKeys)
let events: ApiActivity[] = structuredClone(activity)
let seq = 100

export function currentApiPlan(): ApiPlan {
  const p = param('plan')
  if (param('downgraded')) return 'business'
  return p === 'starter' || p === 'business' || p === 'enterprise' ? p : 'advanced'
}

const today = new Date('2026-12-11T10:00:00')
const iso = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (n: number) => iso(new Date(today.getTime() + n * 864e5))
const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const me = 'ahmed.sami@northwind-sec.example'

function log(action: ApiActivity['action'], key: string, details: string) {
  events = [{ id: `a${++seq}`, at: new Date().toISOString().slice(0, 19), user: me, action, key, details }, ...events]
}

function secret() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  let s = 'cg_live_'
  for (let i = 0; i < 40; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

export interface ApiOverview {
  plan: ApiPlan
  keyLimit: number
  monthlyQuota: number
  rateLimit: number
  mcp: boolean
  downgraded: boolean
  accessDenied: boolean
  usageAvailable: boolean
  quotaUsed: number
  resetsOn: string
  keys: ApiKey[]
}

function overview(): ApiOverview {
  const plan = currentApiPlan()
  const p = plans[plan]
  const extra = param('keys') === 'over' ? manyKeys(21) : []
  let list = [...keys, ...extra]
  if (plan === 'business' && !param('downgraded'))
    // Business 3 of 3: only three active keys
    list = list.filter((k) => !['active', 'expiring'].includes(k.status) || ['k1', 'k2', 'k4'].includes(k.id))
  return {
    plan,
    keyLimit: p.keyLimit,
    monthlyQuota: p.monthlyQuota,
    rateLimit: p.rateLimit,
    mcp: p.mcp,
    downgraded: !!param('downgraded'),
    accessDenied: param('access') === 'denied',
    usageAvailable: param('usage') !== 'unavailable',
    quotaUsed: plan === 'business' ? 61_000 : plan === 'enterprise' ? 820_000 : usage.quotaUsed,
    resetsOn: usage.resetsOn,
    keys: list,
  }
}

export interface NewKeyInput {
  name: string
  description: string
  permissions: string[]
}

export const apiAccessApi = {
  permissionGroups,
  /** Sync: plan from the URL (known before data loads). */
  currentPlan: currentApiPlan,
  planInfo: (p: ApiPlan) => plans[p],
  /** Sync: expiry date of a key created today / end of a rotation overlap. */
  expiryPreview: () => fmt(addDays(90)),
  overlapPreview: () => fmt(addDays(3)),
  overview: () => respond(overview(), { ...overview(), keys: [] }),
  activity: () => respond(events, []),
  usage: () => {
    if (param('usage') === 'unavailable')
      return Promise.reject(new Error('Usage data is temporarily unavailable.'))
    return respond({ ...usage, keys: [...keys].filter((k) => k.status !== 'deleted') }, { ...usage, keys: [] })
  },
  logs: () => respond(logs, []),

  /** Returns the new key and its secret (shown once). */
  createKey: (input: NewKeyInput) =>
    mutate(() => {
      const key: ApiKey = {
        id: `k${++seq}`,
        name: input.name.trim(),
        description: input.description.trim(),
        permissions: input.permissions,
        createdAt: iso(today),
        expiresAt: addDays(90),
        lastUsed: 'Never',
        status: 'active',
        createdBy: 'Ahmed Sami',
        prefix: `cg_live_${Math.random().toString(36).slice(2, 6)}`,
        calls7d: 0,
        errors7d: 0,
      }
      keys = [key, ...keys]
      log('Created', key.name, `Permissions: ${key.permissions.join(', ')} · expires ${fmt(key.expiresAt)}`)
      return { key, secret: secret() }
    }, 'create'),

  updateKey: (id: string, patch: Pick<ApiKey, 'name' | 'description' | 'permissions'>) =>
    mutate(() => {
      keys = keys.map((k) => (k.id === id ? { ...k, ...patch } : k))
      const k = keys.find((x) => x.id === id)!
      log('Edited', k.name, `Permissions: ${k.permissions.join(', ')}`)
      return k
    }, 'save'),

  /** New key replaces the old one; the old one keeps working for 3 days. */
  rotateKey: (id: string) =>
    mutate(() => {
      const old = keys.find((k) => k.id === id)!
      const key: ApiKey = {
        ...old,
        id: `k${++seq}`,
        createdAt: iso(today),
        expiresAt: addDays(90),
        lastUsed: 'Never',
        status: 'active',
        prefix: `cg_live_${Math.random().toString(36).slice(2, 6)}`,
        calls7d: 0,
        errors7d: 0,
        overlapUntil: undefined,
        previousOf: undefined,
      }
      keys = [
        key,
        ...keys.map((k) =>
          k.id === id
            ? { ...k, name: `${k.name} (previous)`, status: 'expiring' as const, expiresAt: addDays(3), overlapUntil: addDays(3), previousOf: key.id }
            : k,
        ),
      ]
      log('Rotated', old.name, `Previous key works until ${fmt(addDays(3))}`)
      return { key, secret: secret() }
    }, 'rotate'),

  revokeKey: (id: string) =>
    mutate(() => {
      keys = keys.map((k) => (k.id === id ? { ...k, status: 'revoked' as const, revokedAt: iso(today), revokedBy: 'Ahmed Sami' } : k))
      log('Revoked', keys.find((k) => k.id === id)!.name, 'Revoked manually')
      return true
    }, 'revoke'),

  deleteKey: (id: string) =>
    mutate(() => {
      keys = keys.map((k) => (k.id === id ? { ...k, status: 'deleted' as const } : k))
      log('Deleted', keys.find((k) => k.id === id)!.name, 'Soft-deleted expired key')
      return true
    }, 'delete'),
}

