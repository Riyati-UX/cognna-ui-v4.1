/**
 * Fake API for Manage Users, View Organization › Users and Roles & Permissions (`api.users`).
 * Reads honour ?state=loading|empty|error and ?delay=. Writes go through mutate():
 *   ?save=error      every user / role write fails (form submitting → error banner / toast)
 *   ?limit=reached   the plan's user limit is reached (New User → "User Limit Reached")
 * Writes update the in-memory data so the UI reflects them until reload.
 */
import { organizations } from '../data/organizations'
import { mutate, param, respond } from '../respond'
import { currentRole, currentUser } from '../session'
import {
  homeOrg,
  OTHER_POSITION,
  permissionGroups,
  permissionMatrix,
  positions,
  dialCodes,
  seedOrgUsers,
  seedRoles,
  seedUsers,
  visibleOrgs,
  type ManagedUser,
  type RoleRecord,
  type RoleScope,
  type UserStatus,
} from './usersData'

export type { ManagedUser, RoleRecord, RoleScope, UserStatus } from './usersData'
export type { MatrixAction, MatrixRow, Permission, PermissionGroup, RoleType } from './usersData'
export { OTHER_POSITION } from './usersData'

let users: ManagedUser[] = seedUsers()
let roles: RoleRecord[] = seedRoles()

const PLAN_LIMIT = 60

export interface UserInput {
  name: string
  username: string
  email: string
  phoneCode: string
  phone: string
  orgId: string
  position: string
  role: string
}

export interface UserFormOptions {
  organizations: { value: string; label: string }[]
  positions: string[]
  roles: { value: string; label: string; type: 'Managed' | 'Custom' }[]
  dialCodes: { value: string; label: string }[]
}

/** Error with a field so forms can show it under the right input. */
export class FieldError extends Error {
  field: keyof UserInput
  constructor(field: keyof UserInput, message: string) {
    super(message)
    this.field = field
  }
}

const scope = (): RoleScope => currentRole()

/** Users of one org; orgs without seeded users get a deterministic set on first visit. */
function orgUsers(orgId: string) {
  if (!users.some((u) => u.orgId === orgId) && organizations.some((o) => o.id === orgId)) {
    users = [...users, ...seedOrgUsers(orgId, 5, Number(orgId.replace(/\D/g, '')) * 3)]
  }
  return users.filter((u) => u.orgId === orgId)
}

function visibleUsers(orgId?: string) {
  if (orgId) return orgUsers(orgId)
  const orgs = visibleOrgs[scope()]
  const list = orgs ? users.filter((u) => orgs.includes(u.orgId)) : users
  // "Yourself" is the record in the signed-in role's home org (Super User sees the MSSP one).
  const home = homeOrg[scope()] ?? 'org-1'
  return list.map((u) => (u.self && u.orgId !== home ? { ...u, self: false } : u))
}

const find = (id: string) => {
  const u = users.find((x) => x.id === id)
  if (!u) throw new Error('This user no longer exists. Refresh the list and try again.')
  return u
}
const patch = (id: string, p: Partial<ManagedUser>) => {
  users = users.map((u) => (u.id === id ? { ...u, ...p } : u))
  return find(id)
}

function checkUnique(input: UserInput, id?: string) {
  const email = input.email.trim().toLowerCase()
  if (users.some((u) => u.id !== id && u.email.toLowerCase() === email))
    throw new FieldError('email', 'A user with this email already exists.')
  const un = input.username.trim().toLowerCase()
  if (users.some((u) => u.id !== id && u.username.toLowerCase() === un))
    throw new FieldError('username', 'This username is taken. Try another one.')
}

const orgName = (id: string) => organizations.find((o) => o.id === id)?.name ?? ''

export const usersApi = {
  // ------------------------------------------------------------ users
  listUsers: (orgId?: string) => respond(visibleUsers(orgId), []),

  /** Plan seats: used / limit. ?limit=reached makes the limit equal to the users count. */
  userLimit: (orgId?: string) => {
    const used = visibleUsers(orgId).filter((u) => u.status !== 'Inactive').length
    return Promise.resolve({ used, limit: param('limit') === 'reached' ? used : PLAN_LIMIT })
  },

  formOptions: (): Promise<UserFormOptions> => {
    const orgs = visibleOrgs[scope()]
    const list = orgs ? organizations.filter((o) => orgs.includes(o.id)) : organizations
    const s = scope()
    return Promise.resolve({
      organizations: list.map((o) => ({ value: o.id, label: o.name })),
      positions: [...positions, OTHER_POSITION],
      roles: roles
        .filter((r) => r.scope === s)
        .map((r) => ({ value: r.userLabel, label: r.userLabel, type: r.type })),
      dialCodes,
    })
  },

  /** Default org for a new user when the form hides the Organization field. */
  defaultOrg: (orgId?: string) => orgId ?? homeOrg[scope()] ?? 'org-1',

  createUser: (input: UserInput) =>
    mutate(() => {
      checkUnique(input)
      const u: ManagedUser = {
        id: `usr-new-${Date.now()}`,
        ...input,
        name: input.name.trim(),
        email: input.email.trim(),
        orgName: orgName(input.orgId),
        status: 'Invited',
        addedBy: currentUser.fullName,
        createdOn: new Date().toISOString(),
        lastSeen: null,
      }
      users = [u, ...users]
      return u
    }),

  updateUser: (id: string, input: UserInput) =>
    mutate(() => {
      checkUnique(input, id)
      return patch(id, { ...input, name: input.name.trim(), orgName: orgName(input.orgId) })
    }),

  /** Suspend / deactivate (Inactive) or activate (Active). */
  setStatus: (id: string, status: Exclude<UserStatus, 'Invited'>) => mutate(() => patch(id, { status })),

  resendInvite: (id: string) => mutate(() => patch(id, { createdOn: new Date().toISOString() })),

  cancelInvite: (id: string) =>
    mutate(() => {
      const u = find(id)
      users = users.filter((x) => x.id !== id)
      return u
    }),

  deleteUser: (id: string) =>
    mutate(() => {
      const u = find(id)
      users = users.filter((x) => x.id !== id)
      return u
    }),

  /**
   * Owner flows: hand ownership to `newOwnerId` (old owner becomes Admin), then optionally
   * suspend or delete the old owner.
   */
  transferOwnership: (ownerId: string, newOwnerId: string, then: 'keep' | 'suspend' | 'delete' = 'keep') =>
    mutate(() => {
      const owner = find(ownerId)
      patch(newOwnerId, { role: 'Owner' })
      if (then === 'delete') users = users.filter((x) => x.id !== ownerId)
      else patch(ownerId, { role: 'Admin', status: then === 'suspend' ? 'Inactive' : owner.status })
      return find(newOwnerId)
    }),

  // ------------------------------------------------------------ roles
  listRoles: () => respond(roles.filter((r) => r.scope === scope()), []),

  getRole: (id: string) => {
    const r = roles.find((x) => x.id === id && x.scope === scope())
    return r ? respond(r, r) : Promise.reject(new Error('This role doesn’t exist or was deleted.'))
  },

  /** Roles the "Clone from" select offers. */
  roleOptions: () => Promise.resolve(roles.filter((r) => r.scope === scope())),

  permissionGroups: () => respond(permissionGroups[scope()], []),

  permissionMatrix: (s: RoleScope = scope()) => Promise.resolve(permissionMatrix[s]),

  createRole: (input: { name: string; purpose: string; permissions: string[] }) =>
    mutate(() => {
      const name = input.name.trim()
      if (roles.some((r) => r.scope === scope() && r.name.toLowerCase() === name.toLowerCase()))
        throw new FieldError('name', 'A role with this name already exists.')
      const r: RoleRecord = {
        id: `${scope()}-custom-${Date.now()}`,
        scope: scope(),
        name,
        userLabel: name,
        type: 'Custom',
        purpose: input.purpose.trim(),
        createdBy: currentUser.fullName,
        createdOn: new Date().toISOString(),
        permissions: input.permissions,
      }
      roles = [...roles, r]
      return r
    }),

  updateRole: (id: string, input: { name: string; purpose: string; permissions: string[] }) =>
    mutate(() => {
      const name = input.name.trim()
      if (roles.some((r) => r.id !== id && r.scope === scope() && r.name.toLowerCase() === name.toLowerCase()))
        throw new FieldError('name', 'A role with this name already exists.')
      const old = roles.find((r) => r.id === id)
      roles = roles.map((r) => (r.id === id ? { ...r, name, userLabel: name, purpose: input.purpose.trim(), permissions: input.permissions } : r))
      if (old && old.userLabel !== name) users = users.map((u) => (u.role === old.userLabel ? { ...u, role: name } : u))
      return roles.find((r) => r.id === id)!
    }),

  /** Users holding the role move to the managed Analyst role. */
  deleteRole: (id: string) =>
    mutate(() => {
      const r = roles.find((x) => x.id === id)
      if (!r) throw new Error('This role no longer exists.')
      roles = roles.filter((x) => x.id !== id)
      users = users.map((u) => (u.role === r.userLabel ? { ...u, role: 'Analyst' } : u))
      return r
    }),

  /** How many users hold a role label (delete copy). */
  roleUsage: (label: string) => users.filter((u) => u.role === label).length,
}
