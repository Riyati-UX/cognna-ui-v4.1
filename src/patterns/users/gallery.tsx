import type { ReactNode } from 'react'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { RowActionsVariant } from '@/patterns/menus/rowActions'
import { CustomRoleForm } from './CustomRoleForm'
import { PermissionsMatrix } from './PermissionsMatrix'
import { RolesTable } from './RolesTable'
import { StatusBadge, UserRowMenu, UsersTable } from './UsersTable'

/**
 * Pattern gallery for /patterns — Users patterns: Table (Manage Users + org-scoped), row menus,
 * status badges, Roles table, Permissions matrix, Custom role form. The user form modal, confirm and
 * owner-transfer modals open from the table's actions.
 */
function S({ title, node, children }: { title: string; node: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-6">
      <header className="flex items-baseline justify-between">
        <h2 className="text-lg font-medium">{title}</h2>
        <span className="text-xs text-fg-muted">Figma {node}</span>
      </header>
      {children}
    </section>
  )
}
function V({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

const variants: RowActionsVariant[] = ['User · Active', 'User · Invited', 'User · Inactive', 'User · Owner']

export function UsersGallery() {
  const matrix = useMockQuery(api.users.permissionMatrix)
  const groups = useMockQuery(api.users.permissionGroups)
  const roles = useMockQuery(api.users.roleOptions)
  return (
    <div className="flex flex-col gap-6">
      <S title="Users / Table — Manage Users" node="107:10664 · 107:10672 · 107:10680">
        <UsersTable />
      </S>
      <S title="Users / Table — View Organization (org-scoped)" node="58:31435">
        <UsersTable orgId="org-2" orgName="Organization 2" />
      </S>
      <S title="Users / Row actions + status" node="107:24346 · 198:28188 · 199:48625">
        <div className="flex flex-wrap items-start gap-6">
          {variants.map((v) => (
            <V key={v} name={v}>
              <UserRowMenu variant={v} suspendLabel={v === 'User · Invited' ? undefined : 'Deactivate'} />
            </V>
          ))}
          <V name="Status">
            <div className="flex gap-2">
              <StatusBadge status="Active" />
              <StatusBadge status="Invited" />
              <StatusBadge status="Inactive" />
            </div>
          </V>
        </div>
      </S>
      <S title="Users / Roles table" node="107:28220">
        <RolesTable />
      </S>
      <S title="Users / Permissions matrix" node="107:31192">
        <div className="overflow-hidden rounded-xl border border-line-brand bg-raised">{matrix.data && <PermissionsMatrix rows={matrix.data} />}</div>
      </S>
      <S title="Users / Custom role form" node="107:28226">
        {groups.data && roles.data && (
          <CustomRoleForm mode="new" groups={groups.data} roles={roles.data} onSubmit={() => new Promise(() => {})} onCancel={() => {}} />
        )}
      </S>
    </div>
  )
}
