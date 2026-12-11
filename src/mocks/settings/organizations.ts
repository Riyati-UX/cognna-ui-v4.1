/**
 * Fake API for Settings › Manage Organizations (api.orgAdmin).
 * Reads honour ?state=loading|empty|error and ?delay=; writes use mutate():
 *   ?save=error    create / update fail
 *   ?delete=error  delete fails
 *   ?tags=error    tag change on a card fails
 * The signed-in MSSP (?role=mssp) only sees the organizations it manages.
 */
import { addedByUsers, organizations, sectors } from '../data/organizations'
import { currentRole } from '../session'
import type { Organization } from '../types'
import { mutate, respond } from '../respond'

export const countries = [
  'KSA',
  'UAE',
  'Egypt',
  'Kuwait',
  'Qatar',
  'Bahrain',
  'Oman',
  'Jordan',
  'Morocco',
]
export const subscriptionPlans = ['Cognna Essential', 'Cognna Advanced', 'Cognna Complete']
export const phoneCodes = [
  { code: '+966', country: 'KSA' },
  { code: '+971', country: 'UAE' },
  { code: '+20', country: 'Egypt' },
  { code: '+965', country: 'Kuwait' },
  { code: '+974', country: 'Qatar' },
]

export interface OrgOwner {
  firstName: string
  lastName: string
  email: string
  phoneCode: string
  phone: string
}
export interface OrgFeatures {
  filesDelete: boolean
  filesDownload: boolean
  logsView: boolean
}
export interface OrgOnboarding {
  enabled: boolean
  detect: boolean
  respond: boolean
}

/** Organization + the fields shown on View / Edit Organization. */
export interface OrgRecord extends Organization {
  sectors: string[]
  country: string
  plan: string
  createdAt: string // ISO date
  agents: number
  users: number
  /** Client orgs: the MSSP that manages them. */
  mssp?: { id: string; name: string }
  /** True when the signed-in MSSP (?role=mssp) manages this org. */
  managedBySession: boolean
  owner: OrgOwner
  features: OrgFeatures
  onboarding: OrgOnboarding
}

/** Form payload for New / Edit Organization. */
export interface OrgInput {
  name: string
  type: 'MSSP' | 'Client'
  sectors: string[]
  country: string
  plan: string
  owner: OrgOwner
  features: OrgFeatures
  onboarding: OrgOnboarding
}

const ownerFirst = ['Mohammed', 'Sara', 'Omar', 'Lina', 'Faisal', 'Noura', 'Khalid', 'Reem']
const ownerLast = ['Aymen', 'Haddad', 'Nasser', 'Qasim', 'Saleh', 'Hamdan', 'Fares', 'Yousef']
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'org'

let db: OrgRecord[] = organizations.map((o, i) => {
  const parent =
    o.type === 'Client' ? organizations.slice(0, i).reverse().find((p) => p.type === 'MSSP') : undefined
  const first = ownerFirst[i % ownerFirst.length]
  const last = ownerLast[(i * 3) % ownerLast.length]
  const d = new Date(Date.UTC(2023, i % 12, 1 + ((i * 7) % 27)))
  return {
    ...o,
    sectors: [...new Set([o.sector, ...(i % 3 === 0 ? [sectors[(i + 3) % sectors.length]] : [])])],
    country: countries[i % 4 === 0 ? 0 : i % countries.length],
    plan: subscriptionPlans[i % subscriptionPlans.length],
    createdAt: d.toISOString().slice(0, 10),
    agents: 8 + ((i * 13) % 60),
    users: 4 + ((i * 7) % 30),
    mssp: parent ? { id: parent.id, name: parent.name } : undefined,
    managedBySession: i % 4 === 0 || i % 4 === 1,
    owner: {
      firstName: first,
      lastName: last,
      email: `${first.toLowerCase()}@${slug(o.name)}.example`,
      phoneCode: '+966',
      phone: `5${String(20215521 + i * 1137).slice(0, 8)}`,
    },
    features: { filesDelete: i % 2 === 0, filesDownload: true, logsView: i % 3 !== 1 },
    onboarding: { enabled: i % 2 === 0, detect: i % 2 === 0, respond: false },
  }
})

const visible = () => (currentRole() === 'mssp' ? db.filter((o) => o.managedBySession) : db)

let seq = db.length
function fromInput(input: OrgInput, base?: OrgRecord): OrgRecord {
  return {
    ...(base as OrgRecord),
    name: input.name.trim(),
    type: input.type,
    sectors: input.sectors,
    sector: input.sectors[0] ?? '',
    country: input.country,
    plan: input.plan,
    owner: { ...input.owner, email: input.owner.email.trim() },
    features: input.features,
    onboarding: input.onboarding,
  }
}

export const orgAdminApi = {
  /** Manage Organizations list (role-scoped). */
  list: () => respond(visible(), []),
  /** View / Edit Organization. Resolves null when the org doesn't exist (or ?state=empty). */
  get: (id: string) => respond(visible().find((o) => o.id === id) ?? null, null),
  /** Default form values for New Organization. */
  blankInput: (): OrgInput => ({
    name: '',
    type: 'Client',
    sectors: [],
    country: '',
    plan: '',
    owner: { firstName: '', lastName: '', email: '', phoneCode: '+966', phone: '' },
    features: { filesDelete: false, filesDownload: true, logsView: false },
    onboarding: { enabled: true, detect: false, respond: false },
  }),
  toInput: (o: OrgRecord): OrgInput => ({
    name: o.name,
    type: o.type,
    sectors: o.sectors,
    country: o.country,
    plan: o.plan,
    owner: { ...o.owner },
    features: { ...o.features },
    onboarding: { ...o.onboarding },
  }),
  create: (input: OrgInput) =>
    mutate(() => {
      const mssp = currentRole() === 'mssp'
      const rec = fromInput(input, {
        id: `org-${++seq}`,
        name: '',
        type: 'Client',
        clientCount: input.type === 'MSSP' ? 0 : undefined,
        expired: false,
        sector: '',
        tags: [],
        addedBy: mssp
          ? { name: 'Ahmed Sami', email: 'ahmed.sami@example.com' }
          : addedByUsers[0],
        assets: 0,
        sectors: [],
        country: '',
        plan: '',
        createdAt: new Date().toISOString().slice(0, 10),
        agents: 0,
        users: 1,
        managedBySession: mssp,
        owner: input.owner,
        features: input.features,
        onboarding: input.onboarding,
      })
      db = [rec, ...db]
      return rec
    }, 'save'),
  update: (id: string, input: OrgInput) =>
    mutate(() => {
      const cur = db.find((o) => o.id === id)
      if (!cur) throw new Error('This organization no longer exists.')
      const next = fromInput(input, cur)
      db = db.map((o) => (o.id === id ? next : o))
      return next
    }, 'save'),
  remove: (id: string) =>
    mutate(() => {
      db = db.filter((o) => o.id !== id)
      return id
    }, 'delete'),
  setTags: (id: string, tags: string[]) =>
    mutate(
      () => {
        db = db.map((o) => (o.id === id ? { ...o, tags } : o))
        return tags
      },
      'tags',
      300,
    ),
}
