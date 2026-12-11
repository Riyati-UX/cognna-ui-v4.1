/**
 * Dummy data for Settings › My Organization + the shared Escalation Matrix / SLA Policy patterns
 * (also rendered by View Organization). Keyed by orgId; 'my-org' = the signed-in user's organization.
 * Read through `api.myOrg` only.
 */
import { organizations } from '../data/organizations'
import type { Severity } from '../types'

export interface OrgProfile {
  id: string
  name: string
  kind: 'CLIENT' | 'MSSP'
  plan: string
  sectors: string[]
  country: string
  contactName: string
  createdAt: string
  agents: number
  users: number
  owner: { name: string; email: string; phone: string }
}

export type TierId = 1 | 2 | 3

export interface EscalationContact {
  id: string
  tier: TierId
  name: string
  email: string
  /** null = "Not set on profile" (platform user without phone). */
  phone: string | null
  jobTitle: string
  /** Platform users keep their details in sync; manual contacts are edited here. */
  source: 'platform' | 'manual'
  role: 'Admin' | 'Analyst' | 'Manual'
  userId?: string
}

export interface PlatformUser {
  id: string
  name: string
  email: string
  jobTitle: string
  phone: string | null
  role: 'Admin' | 'Analyst'
}

export interface HistoryEntry {
  id: string
  kind: 'added' | 'removed' | 'reordered' | 'edited' | 'sla'
  text: string
  at: string
}

export interface EscalationMatrixData {
  orgName: string
  updatedAt: string | null
  updatedBy: string | null
  contacts: EscalationContact[]
  history: HistoryEntry[]
}

export type SlaUnit = 'hrs' | 'days'
export interface SlaRow {
  severity: Exclude<Severity, 'info'>
  target: number
  unit: SlaUnit
  /** Near-breach warning, % of the target. */
  warnAt: number
}
export interface SlaPolicyData {
  orgName: string
  updatedBy: string
  updatedAt: string
  /** Cases whose MTTR clock is still running. */
  runningCases: number
  rows: SlaRow[]
}

export const countries = ['Saudi Arabia', 'Egypt', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Jordan']
export const sectorOptions = ['Bank', 'Education', 'Healthcare', 'Finance', 'Academia', 'Activates', 'Energy', 'Retail', 'Government', 'Telecom']

export const myOrgs: Record<'client' | 'mssp', OrgProfile> = {
  client: {
    id: 'my-org',
    name: 'Mamlaka-Corp',
    kind: 'CLIENT',
    plan: 'Cognna Complete',
    sectors: ['Finance', 'Academia', 'Activates'],
    country: 'Egypt',
    contactName: 'Mohammed Aymen',
    createdAt: '2023-05-25',
    agents: 24,
    users: 24,
    owner: { name: 'Mohammed Aymen', email: 'name@domain.com', phone: '+966 520154221' },
  },
  mssp: {
    id: 'my-org',
    name: 'Shield Gulf Security',
    kind: 'MSSP',
    plan: 'Cognna MSSP',
    sectors: ['Telecom', 'Government'],
    country: 'Saudi Arabia',
    contactName: 'Ahmed Sami',
    createdAt: '2022-11-03',
    agents: 412,
    users: 38,
    owner: { name: 'Ahmed Sami', email: 'ahmed.sami@shieldgulf.example', phone: '+966 551 204 880' },
  },
}

export function orgNameFor(orgId: string, role: 'super' | 'mssp' | 'client') {
  if (orgId === 'my-org') return myOrgs[role === 'mssp' ? 'mssp' : 'client'].name
  return organizations.find((o) => o.id === orgId)?.name ?? 'this organization'
}

const domainOf = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 12) || 'company'}.example`

const people: [string, string, 'Admin' | 'Analyst', string | null][] = [
  ['Faisal Al-Otaibi', 'Head of IT Security', 'Admin', '+966 50 731 2290'],
  ['Noura Al-Qahtani', 'SOC Lead', 'Admin', '+966 54 118 6402'],
  ['Omar Haddad', 'Security Analyst', 'Analyst', '+966 55 402 1187'],
  ['Huda Al-Shehri', 'Network Engineer', 'Analyst', '+966 53 220 9045'],
  ['Khalid Mansour', 'Systems Administrator', 'Admin', null],
  ['Reem Al-Zahrani', 'Cloud Engineer', 'Analyst', '+966 56 884 1320'],
  ['Yousef Nasser', 'Application Owner', 'Analyst', '+966 59 300 7781'],
  ['Lina Haddad', 'Database Administrator', 'Analyst', '+966 50 993 4410'],
  ['Sara Al-Harbi', 'CISO', 'Admin', '+966 55 117 0022'],
  ['Majed Al-Dossary', 'CIO', 'Admin', null],
  ['Ahmed Sami', 'IT Director', 'Admin', '+966 54 776 2103'],
  ['Tariq Mansour', 'IT Operations Manager', 'Analyst', null],
  ['Dana Al-Mutairi', 'Compliance Officer', 'Analyst', '+966 58 661 0934'],
  ['Hassan Al-Ghamdi', 'Risk Manager', 'Analyst', '+966 57 245 3318'],
]

function seedUsers(orgName: string): PlatformUser[] {
  const d = domainOf(orgName)
  return people.map(([name, jobTitle, role, phone], i) => ({
    id: `u${i + 1}`,
    name,
    jobTitle,
    role,
    phone,
    email: `${name.split(' ')[0].toLowerCase()}.${name.split(' ').slice(-1)[0].toLowerCase().replace('al-', '')}@${d}`,
  }))
}

function fromUser(u: PlatformUser, tier: TierId): EscalationContact {
  return { id: `c-${u.id}`, tier, name: u.name, email: u.email, phone: u.phone, jobTitle: u.jobTitle, source: 'platform', role: u.role, userId: u.id }
}

function seedMatrix(orgName: string, users: PlatformUser[]): EscalationMatrixData {
  const contacts: EscalationContact[] = [
    ...[0, 1, 2].map((i) => fromUser(users[i], 1)),
    ...[4, 5, 6].map((i) => fromUser(users[i], 2)),
    { id: 'c-m1', tier: 2, name: 'Rami Fawzi', email: 'rami.fawzi@vendor-erp.example', phone: '+971 50 442 1180', jobTitle: 'ERP Vendor Support', source: 'manual', role: 'Manual' },
    ...[8, 9].map((i) => fromUser(users[i], 3)),
    { id: 'c-m2', tier: 3, name: 'Mona Saleh', email: 'mona.saleh@board.example', phone: '+966 50 100 2299', jobTitle: 'Board Member', source: 'manual', role: 'Manual' },
  ]
  const who = ['Sara Al-Harbi', 'Ahmed Sami', 'Noura Al-Qahtani']
  const acts: [HistoryEntry['kind'], string][] = [
    ['added', 'added Lina Haddad to Tier 2'],
    ['removed', 'removed Omar Khalil from Tier 1'],
    ['reordered', 'moved Noura Al-Qahtani to position 2 in Tier 1'],
    ['edited', 'updated the phone number of Rami Fawzi'],
    ['added', 'added Mona Saleh to Tier 3'],
    ['sla', 'changed the High severity MTTR target to 6 hrs'],
  ]
  const history = Array.from({ length: 23 }, (_, i) => {
    const [kind, text] = acts[i % acts.length]
    return { id: `h${i}`, kind, text: `${who[i % 3]} ${text}`, at: new Date(Date.UTC(2026, 9, 20 - Math.floor(i / 2), 13 - (i % 5), 10)).toISOString() }
  })
  return { orgName, updatedAt: '2026-10-20T13:10:00Z', updatedBy: 'Sara Al-Harbi', contacts, history }
}

const slaDefaults: SlaRow[] = [
  { severity: 'critical', target: 2, unit: 'hrs', warnAt: 80 },
  { severity: 'high', target: 6, unit: 'hrs', warnAt: 80 },
  { severity: 'medium', target: 24, unit: 'hrs', warnAt: 80 },
  { severity: 'low', target: 2, unit: 'days', warnAt: 80 },
]
export const slaDefaultRows = slaDefaults

interface OrgStore {
  users: PlatformUser[]
  matrix: EscalationMatrixData
  sla: SlaPolicyData
}
const stores = new Map<string, OrgStore>()

/** Lazily seeded per org (any orgId works, so View Organization can pass its own ids). */
export function store(orgId: string, orgName: string): OrgStore {
  const key = orgId
  let s = stores.get(key)
  if (!s) {
    const users = seedUsers(orgName)
    s = {
      users,
      matrix: seedMatrix(orgName, users),
      sla: { orgName, updatedBy: 'Ahmed S.', updatedAt: '2026-10-20T09:12:00Z', runningCases: 14, rows: structuredClone(slaDefaults) },
    }
    stores.set(key, s)
  }
  return s
}
