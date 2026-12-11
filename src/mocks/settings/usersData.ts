/**
 * Dummy data for Settings › Manage Users, View Organization › Users and Roles & Permissions.
 * Fictional people and companies only. Organization ids/names come from data/organizations.
 */
import { organizations } from '../data/organizations'
import type { Role as SessionRole } from '../session'

export type UserStatus = 'Active' | 'Invited' | 'Inactive'

export interface ManagedUser {
  id: string
  name: string
  username: string
  email: string
  /** Dial code, e.g. "+966". */
  phoneCode: string
  /** Empty = not provided (shows N/A). */
  phone: string
  orgId: string
  orgName: string
  /** Role label as shown in the table (Owner, Admin, Responder, Analyst, Auditor or a custom role). */
  role: string
  position: string
  status: UserStatus
  addedBy: string
  createdOn: string
  lastSeen: string | null
  /** The signed-in user ("Yourself" badge). */
  self?: boolean
}

export const positions = [
  'CISO',
  'SOC Manager',
  'SOC Analyst',
  'Security Engineer',
  'IT Administrator',
  'Compliance',
  'Executive',
]
export const OTHER_POSITION = 'Other'

export const dialCodes = [
  { value: '+966', label: 'SA +966' },
  { value: '+971', label: 'AE +971' },
  { value: '+965', label: 'KW +965' },
  { value: '+962', label: 'JO +962' },
  { value: '+20', label: 'EG +20' },
]

/** The signed-in user's organization per session role. */
export const homeOrg: Record<SessionRole, string | null> = {
  super: null,
  mssp: 'org-1',
  client: 'org-3',
}
/** Organizations visible to each session role in Manage Users (null = all). */
export const visibleOrgs: Record<SessionRole, string[] | null> = {
  super: null,
  mssp: ['org-1', 'org-2', 'org-3', 'org-6', 'org-9'],
  client: ['org-3'],
}

const firstNames = [
  'Mohammed', 'Ahmed', 'Khaled', 'Sara', 'Lina', 'Omar', 'Yousef', 'Rania', 'Faisal', 'Noura',
  'Hassan', 'Layla', 'Tariq', 'Maha', 'Saad', 'Huda', 'Ali', 'Reem', 'Majed', 'Dana',
]
const lastNames = [
  'Ameen', 'Khaled', 'Rami', 'Aymen', 'Haddad', 'Mansour', 'Nasser', 'Saleh', 'Qasim', 'Barakat',
  'Hamdan', 'Zaid', 'Fares', 'Jabri', 'Saeed',
]
const adders = ['Mohammed Ameen', 'Ahemed Khaled', 'Sara Aymen', 'Khalil Hashem', 'Dana Saleh']
const nonOwnerRoles = ['Admin', 'Responder', 'Analyst', 'Auditor', 'Responder', 'Analyst']

const day = (n: number) => new Date(Date.UTC(2025, 4, 25) + n * 86400000).toISOString()

const orgName = (id: string) => organizations.find((o) => o.id === id)?.name ?? 'Unknown organization'

function makeUser(i: number, orgId: string, over: Partial<ManagedUser> = {}): ManagedUser {
  const first = firstNames[(i * 7) % firstNames.length]
  const last = lastNames[(i * 5 + 3) % lastNames.length]
  const name = `${first} ${last}`
  const username = `${first}${last}${i}`.toLowerCase()
  const statusCycle: UserStatus[] = ['Active', 'Active', 'Active', 'Invited', 'Active', 'Inactive', 'Active']
  const status = statusCycle[i % statusCycle.length]
  return {
    id: `usr-${orgId}-${i}`,
    name,
    username,
    email: `${username}@example.com`,
    phoneCode: '+966',
    phone: status === 'Invited' || i % 9 === 4 ? '' : `5${String(20215521 + i * 7919).slice(0, 8)}`,
    orgId,
    orgName: orgName(orgId),
    role: nonOwnerRoles[i % nonOwnerRoles.length],
    position: positions[i % positions.length],
    status,
    addedBy: adders[i % adders.length],
    createdOn: day(-i * 3),
    lastSeen: status === 'Invited' ? null : day(120 - i),
    ...over,
  }
}

/** Users of one organization: an Owner, an Admin and a few others (deterministic). */
export function seedOrgUsers(orgId: string, count = 6, offset = 0): ManagedUser[] {
  return Array.from({ length: count }, (_, k) => {
    const i = offset + k
    if (k === 0) return makeUser(i, orgId, { role: 'Owner', position: 'CISO', status: 'Active', phone: '520215521' })
    if (k === 1) return makeUser(i, orgId, { role: 'Admin', status: 'Active' })
    return makeUser(i, orgId)
  })
}

/** Initial users: the orgs the MSSP and client views use get more rows; a few others get some. */
export function seedUsers(): ManagedUser[] {
  const list: ManagedUser[] = [
    ...seedOrgUsers('org-1', 14, 0),
    ...seedOrgUsers('org-2', 8, 20),
    ...seedOrgUsers('org-3', 12, 40),
    ...seedOrgUsers('org-6', 5, 60),
    ...seedOrgUsers('org-9', 5, 70),
    ...seedOrgUsers('org-4', 4, 80),
    ...seedOrgUsers('org-5', 4, 90),
  ]
  // The signed-in user (Ahmed Sami) — one record per home org so "Yourself" shows in every role.
  for (const [orgId, k] of [['org-1', 2], ['org-3', 41]] as const) {
    const idx = list.findIndex((u) => u.id === `usr-${orgId}-${k}`)
    list[idx] = {
      ...list[idx],
      name: 'Ahmed Sami',
      username: 'ahmedsami',
      email: orgId === 'org-1' ? 'ahmed.sami@example.com' : 'a.sami@example.com',
      role: 'Admin',
      position: 'SOC Manager',
      status: 'Active',
      phone: '501234567',
      lastSeen: day(200),
      self: true,
    }
  }
  return list
}

// ---------------------------------------------------------------- Roles & permissions

export type RoleType = 'Managed' | 'Custom'
export type RoleScope = SessionRole

export interface RoleRecord {
  id: string
  scope: RoleScope
  name: string
  /** Label used in the users table / user form ("Admin" for "Tenant Admin"). */
  userLabel: string
  type: RoleType
  purpose: string
  createdBy: string | null
  createdOn: string
  /** Enabled permission ids (see permissionGroups). */
  permissions: string[]
}

export interface Permission {
  id: string
  name: string
  /** Can't be changed by the signed-in role (disabled toggle + reason). */
  locked?: boolean
  hint?: string
}
export interface PermissionGroup {
  id: string
  name: string
  permissions: Permission[]
}

const lockedHint = 'Your role in this tenant can’t grant this permission.'

export const permissionGroups: Record<RoleScope, PermissionGroup[]> = {
  client: [
    {
      id: 'org',
      name: 'Organization management',
      permissions: [
        { id: 'org.view', name: 'View organization details' },
        { id: 'org.edit', name: 'Edit organization details' },
        { id: 'org.sla', name: 'Manage SLA policy and escalation matrix' },
        { id: 'org.delete', name: 'Delete organization', locked: true, hint: lockedHint },
      ],
    },
    {
      id: 'users',
      name: 'User management',
      permissions: [
        { id: 'users.view', name: 'View users' },
        { id: 'users.invite', name: 'Invite users' },
        { id: 'users.edit', name: 'Edit and suspend users' },
        { id: 'users.delete', name: 'Delete users' },
        { id: 'users.owner', name: 'Transfer ownership', locked: true, hint: 'Only the organization owner can transfer ownership.' },
      ],
    },
    {
      id: 'hunt',
      name: 'Hunting',
      permissions: [
        { id: 'hunt.view', name: 'View hunts and results' },
        { id: 'hunt.run', name: 'Run and schedule hunts' },
        { id: 'hunt.rules', name: 'Create hunting rules' },
      ],
    },
    {
      id: 'detect',
      name: 'Detection and response',
      permissions: [
        { id: 'detect.view', name: 'View threats and cases' },
        { id: 'detect.respond', name: 'Respond to threats' },
        { id: 'detect.contain', name: 'Contain assets' },
        { id: 'detect.rules', name: 'Request detection rules' },
      ],
    },
    {
      id: 'logs',
      name: 'Log discovery',
      permissions: [
        { id: 'logs.view', name: 'Search logs' },
        { id: 'logs.export', name: 'Export log results' },
      ],
    },
    {
      id: 'subscription',
      name: 'Subscription',
      permissions: [
        { id: 'sub.view', name: 'View plan and billing' },
        { id: 'sub.manage', name: 'Change plan and add-ons', locked: true, hint: lockedHint },
        { id: 'sub.market', name: 'Request Marketplace offers' },
      ],
    },
    {
      id: 'integrations',
      name: 'Integrations and API',
      permissions: [
        { id: 'int.view', name: 'View integrations' },
        { id: 'int.manage', name: 'Activate and configure integrations' },
        { id: 'int.api', name: 'Manage API keys' },
      ],
    },
    {
      id: 'support',
      name: 'Support portal',
      permissions: [
        { id: 'support.view', name: 'Open the support portal' },
        { id: 'support.tickets', name: 'Create support tickets' },
      ],
    },
  ],
  mssp: [],
  super: [],
}
// MSSP = client permissions + MSSP-only groups.
permissionGroups.mssp = [
  {
    id: 'mssp-org',
    name: 'MSSP organizations',
    permissions: [
      { id: 'mssp.org.view', name: 'Managing MSSP organizations', locked: true, hint: lockedHint },
      { id: 'mssp.org.clients', name: 'Managing client organizations' },
      { id: 'mssp.org.switch', name: 'Switch organization' },
      { id: 'mssp.org.admins', name: 'Managing client admins', locked: true, hint: lockedHint },
    ],
  },
  ...permissionGroups.client,
]
permissionGroups.super = permissionGroups.mssp

const allIds = (scope: RoleScope) => permissionGroups[scope].flatMap((g) => g.permissions.map((p) => p.id))
const pick = (scope: RoleScope, test: (id: string) => boolean) => allIds(scope).filter(test)

const managedFor = (scope: RoleScope): RoleRecord[] => {
  const prefix = scope === 'client' ? 'Tenant' : scope === 'mssp' ? 'MSSP' : 'Platform'
  const purpose = {
    Admin: 'Full access to the organization: users, settings, subscription and every security workflow.',
    Responder: 'Investigates and responds to threats and cases; can invite users but not delete them.',
    Analyst: 'Runs hunts and reviews detections and logs; read-only on organization settings.',
    Auditor: 'Read-only access for compliance reviews across every module.',
  }
  return (['Admin', 'Responder', 'Analyst', 'Auditor'] as const).map((r) => ({
    id: `${scope}-${r.toLowerCase()}`,
    scope,
    name: `${prefix} ${r}`,
    userLabel: r,
    type: 'Managed' as const,
    purpose: purpose[r],
    createdBy: null,
    createdOn: day(-400),
    permissions:
      r === 'Admin'
        ? allIds(scope)
        : r === 'Responder'
          ? pick(scope, (id) => !/delete|sub\.manage|owner/.test(id))
          : r === 'Analyst'
            ? pick(scope, (id) => /view|hunt|logs/.test(id))
            : pick(scope, (id) => /view/.test(id)),
  }))
}

export function seedRoles(): RoleRecord[] {
  const customs: RoleRecord[] = (['client', 'mssp'] as const).flatMap((scope) => [
    {
      id: `${scope}-researcher`,
      scope,
      name: 'Researcher',
      userLabel: 'Researcher',
      type: 'Custom' as const,
      purpose: 'Threat research: hunting and log discovery without response actions.',
      createdBy: 'Mohammed Rami',
      createdOn: day(-30),
      permissions: pick(scope, (id) => /hunt|logs|detect\.view/.test(id)),
    },
    {
      id: `${scope}-end-user`,
      scope,
      name: 'End User',
      userLabel: 'End User',
      type: 'Custom' as const,
      purpose: 'Business users who follow cases and open support tickets.',
      createdBy: 'Khaled Aymen',
      createdOn: day(-12),
      permissions: pick(scope, (id) => /detect\.view|support/.test(id)),
    },
    {
      id: `${scope}-founder`,
      scope,
      name: 'Founder',
      userLabel: 'Founder',
      type: 'Custom' as const,
      purpose: 'Executive overview: dashboards, subscription and reports, no configuration.',
      createdBy: 'Sami Ahmed',
      createdOn: day(-4),
      permissions: pick(scope, (id) => /view/.test(id)),
    },
  ])
  return [...managedFor('client'), ...managedFor('mssp'), ...managedFor('super'), ...customs]
}

// ---------------------------------------------------------------- Permissions matrix (managed roles)

export type MatrixAction = 'View' | 'Edit' | 'Add' | 'Delete'
export interface MatrixRow {
  module: string
  /** Per managed role label (Admin, Responder, Analyst, Auditor): allowed actions. */
  access: Record<string, MatrixAction[]>
}

const ALL: MatrixAction[] = ['View', 'Edit', 'Add', 'Delete']
const row = (module: string, admin: MatrixAction[], responder: MatrixAction[], analyst: MatrixAction[], auditor: MatrixAction[]): MatrixRow => ({
  module,
  access: { Admin: admin, Responder: responder, Analyst: analyst, Auditor: auditor },
})

const clientRows = (orgLabel: string, usersLabel: string): MatrixRow[] => [
  row(orgLabel, ALL, ['View'], ['View'], ['View']),
  row(usersLabel, ALL, ['View', 'Edit', 'Add'], ['View', 'Add'], ['View']),
  row('Managing Hunt', ALL, ALL, ALL, ['View']),
  row('Managing Detection', ['View'], ['View'], ['View'], ['View']),
  row('Managing Subscription', ['View', 'Edit'], [], [], ['View']),
  row('Support Portal', ['View'], ['View'], ['View'], ['View']),
  row('Log Discovery', ['View'], ['View'], ['View'], ['View']),
]

/** Figma: "Permissions matrix" Client (107:31192) / MSSP (107:31910) / Super (107:32358). */
export const permissionMatrix: Record<RoleScope, MatrixRow[]> = {
  client: clientRows('Managing Client Organization', 'Managing Client Users'),
  mssp: [
    row('Managing MSSP Organization', ALL, ['View'], ['View'], ['View']),
    row('Managing MSSP Users', ALL, ['View', 'Edit', 'Add'], ['View', 'Add'], ['View']),
    row('Switch Organization', ['View'], ['View'], ['View'], ['View']),
    ...clientRows('Managing Client Organizations', 'Managing Clients Users'),
  ],
  super: [
    row('Managing MSSP Organizations', ALL, ['View'], ['View'], ['View']),
    row('Managing Platform Users', ALL, ['View', 'Edit', 'Add'], ['View'], ['View']),
    row('Managing Sensors', ALL, ['View', 'Edit'], ['View'], ['View']),
    ...clientRows('Managing Client Organizations', 'Managing Clients Users'),
    row('Audit Logs', ['View'], ['View'], [], ['View']),
  ],
}
