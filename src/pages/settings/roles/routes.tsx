import { Navigate, Route, Routes } from 'react-router-dom'
import { RolesTable } from '@/patterns/users/RolesTable'
import { RoleFormPage } from './RoleFormPage'

/**
 * Figma: RBACK (page 26:17867, section 107:28219). Mounted at settings/roles/* (MSSP + Client nav).
 *   /settings/roles                 Roles table (107:28220) · ?f_type=Custom → Filtered by Type (201:4096)
 *   /settings/roles/new             Add custom role (107:28226) · ?clone=client-admin preselects Clone from
 *   /settings/roles/:id             Managed role, view only (e.g. client-admin, mssp-responder)
 *   /settings/roles/:id/edit        Custom role (e.g. client-researcher)
 * Flags: ?role=mssp|client (role scope + matrix variant), ?state=loading|empty|error,
 *        ?save=error (save / delete fail), ?delay=2000 (submitting).
 * Permissions matrix (107:31192 Client / 107:31910 MSSP / 107:32358 Super) opens from the toolbar.
 */
export function RolesRoutes() {
  return (
    <Routes>
      <Route index element={<RolesTable />} />
      <Route path="new" element={<RoleFormPage mode="new" />} />
      <Route path=":id" element={<RoleFormPage mode="view" />} />
      <Route path=":id/edit" element={<RoleFormPage mode="edit" />} />
      <Route path="*" element={<Navigate to="/settings/roles" replace />} />
    </Routes>
  )
}
