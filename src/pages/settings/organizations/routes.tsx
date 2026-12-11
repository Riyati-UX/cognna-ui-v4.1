import { Route, Routes } from 'react-router-dom'
import { currentRole } from '@/mocks/session'
import { OrganizationsList } from '@/patterns/organizations/OrganizationsList'
import { EditOrganizationPage, NewOrganizationPage } from './OrganizationFormPages'
import { ViewOrganizationPage } from './ViewOrganizationPage'
import { useOrgNav } from './orgNav'

/**
 * Settings › Manage Organizations (Figma section 46:13429). Super User sees every org; MSSP (?role=mssp)
 * sees the orgs it manages.
 *
 *   /settings/organizations              list (46:13430 · MSSP 53:25051)
 *   /settings/organizations/new          New Organization page (MSSP 53:25763 · Super User 63:66029)
 *   /settings/organizations/:id          View Organization, crumb "Details" (58:31435), ?tab=users|escalation|
 *                                        clients|assets|integrations|consumption|marketplace|sla
 *   /settings/organizations/:id/edit     Edit Organization (Super User 53:23616 · MSSP 53:29340)
 *
 * URL flags: ?role=super|mssp · ?state=loading|empty|error (empty on a detail page = not found) · ?delay=ms
 *            ?save=error (add / save fails) · ?delete=error (delete fails) · ?tags=error (card tag change fails)
 */
export function OrganizationsRoutes() {
  return (
    <Routes>
      <Route index element={<OrganizationsListPage />} />
      <Route path="new" element={<NewOrganizationPage />} />
      <Route path=":orgId" element={<ViewOrganizationPage />} />
      <Route path=":orgId/edit" element={<EditOrganizationPage />} />
      <Route path="*" element={<OrganizationsListPage />} />
    </Routes>
  )
}

function OrganizationsListPage() {
  const go = useOrgNav()
  return (
    <OrganizationsList
      variant={currentRole() === 'mssp' ? 'mssp' : 'super'}
      onNew={() => go('new')}
      onView={(o) => go(o.id)}
      onEdit={(o) => go(`${o.id}/edit`)}
    />
  )
}
