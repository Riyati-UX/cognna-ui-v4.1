/**
 * Fake API for Settings › My Organization + Escalation Matrix + SLA Policy (`api.myOrg`). Data in ./myOrganizationData.
 * Flags: ?state=loading|empty|error (reads; empty = no escalation contacts / history)
 *        ?orgSave=error (Edit organization fails) · ?contactSave=error (add / edit / remove contact fails)
 *        ?slaSave=error (Save SLA policy fails)
 */
import { currentRole } from '../session'
import { mutate, respond } from '../respond'
import {
  myOrgs,
  orgNameFor,
  store,
  type EscalationContact,
  type EscalationMatrixData,
  type HistoryEntry,
  type OrgProfile,
  type SlaRow,
  type TierId,
} from './myOrganizationData'

export type {
  EscalationContact,
  EscalationMatrixData,
  HistoryEntry,
  OrgProfile,
  PlatformUser,
  SlaPolicyData,
  SlaRow,
  SlaUnit,
  TierId,
} from './myOrganizationData'
export { countries, sectorOptions, slaDefaultRows } from './myOrganizationData'

const me = () => {
  const role = currentRole()
  return myOrgs[role === 'mssp' ? 'mssp' : 'client']
}
const storeFor = (orgId: string) => store(orgId, orgNameFor(orgId, currentRole()))
const actor = 'Ahmed Sami'

function log(orgId: string, kind: HistoryEntry['kind'], text: string) {
  const m = storeFor(orgId).matrix
  const at = new Date().toISOString()
  m.history.unshift({ id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, text: `${actor} ${text}`, at })
  m.updatedAt = at
  m.updatedBy = actor
}

export type OrgInfoInput = Pick<OrgProfile, 'name' | 'sectors' | 'country'>
export type ManualContactInput = Pick<EscalationContact, 'name' | 'jobTitle' | 'email' | 'phone'>

export const myOrgApi = {
  getOrg: () => respond<OrgProfile | null>(me(), null),
  updateOrg: (input: OrgInfoInput) => mutate(() => Object.assign(me(), input), 'orgSave'),

  /** Escalation matrix of any org ('my-org' or a Manage Organizations id). */
  getEscalation: (orgId: string) => {
    const m = storeFor(orgId).matrix
    return respond<EscalationMatrixData>(m, { ...m, contacts: [], history: [], updatedAt: null, updatedBy: null })
  },
  /** Platform users of the org, with the tier they're already in (each person can be in one tier only). */
  getPlatformUsers: (orgId: string) => {
    const s = storeFor(orgId)
    return respond(
      s.users.map((u) => ({ ...u, tier: s.matrix.contacts.find((c) => c.userId === u.id)?.tier ?? null })),
      [],
    )
  },
  addPlatformContacts: (orgId: string, tier: TierId, userIds: string[]) =>
    mutate(() => {
      const s = storeFor(orgId)
      const added = s.users.filter((u) => userIds.includes(u.id) && !s.matrix.contacts.some((c) => c.userId === u.id))
      added.forEach((u) =>
        s.matrix.contacts.push({ id: `c-${u.id}`, tier, name: u.name, email: u.email, phone: u.phone, jobTitle: u.jobTitle, source: 'platform', role: u.role, userId: u.id }),
      )
      log(orgId, 'added', `added ${added.map((u) => u.name).join(', ')} to Tier ${tier}`)
      return s.matrix
    }, 'contactSave'),
  addManualContact: (orgId: string, tier: TierId, input: ManualContactInput) =>
    mutate(() => {
      const m = storeFor(orgId).matrix
      m.contacts.push({ ...input, id: `c-m${Date.now()}`, tier, source: 'manual', role: 'Manual' })
      log(orgId, 'added', `added ${input.name} to Tier ${tier}`)
      return m
    }, 'contactSave'),
  updateManualContact: (orgId: string, id: string, input: ManualContactInput) =>
    mutate(() => {
      const m = storeFor(orgId).matrix
      const c = m.contacts.find((x) => x.id === id)
      if (!c) throw new Error('This contact no longer exists.')
      Object.assign(c, input)
      log(orgId, 'edited', `updated the details of ${input.name}`)
      return m
    }, 'contactSave'),
  removeContact: (orgId: string, id: string) =>
    mutate(() => {
      const m = storeFor(orgId).matrix
      const c = m.contacts.find((x) => x.id === id)
      m.contacts = m.contacts.filter((x) => x.id !== id)
      if (c) log(orgId, 'removed', `removed ${c.name} from Tier ${c.tier}`)
      return m
    }, 'contactSave'),
  /** Move a contact up / down inside its tier (call order). */
  moveContact: (orgId: string, id: string, dir: -1 | 1) =>
    mutate(
      () => {
        const m = storeFor(orgId).matrix
        const c = m.contacts.find((x) => x.id === id)
        if (!c) return m
        const same = m.contacts.filter((x) => x.tier === c.tier)
        const i = same.indexOf(c)
        const j = i + dir
        if (j < 0 || j >= same.length) return m
        const a = m.contacts.indexOf(same[i])
        const b = m.contacts.indexOf(same[j])
        ;[m.contacts[a], m.contacts[b]] = [m.contacts[b], m.contacts[a]]
        log(orgId, 'reordered', `moved ${c.name} to position ${j + 1} in Tier ${c.tier}`)
        return m
      },
      'contactSave',
      300,
    ),

  getSla: (orgId: string) => respond(storeFor(orgId).sla, storeFor(orgId).sla),
  saveSla: (orgId: string, rows: SlaRow[]) =>
    mutate(() => {
      const s = storeFor(orgId).sla
      s.rows = structuredClone(rows)
      s.updatedBy = 'Ahmed S.'
      s.updatedAt = new Date().toISOString()
      return s
    }, 'slaSave'),
}
