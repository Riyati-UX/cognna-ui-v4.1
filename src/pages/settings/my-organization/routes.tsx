/**
 * Settings › My Organization (client + MSSP; Figma section 94:2345, MSSP escalation/SLA 78:90026).
 *   /settings/my-organization             Org information (94:2349)
 *   /settings/my-organization/escalation  Escalation Matrix, editable (94:4215)
 *   /settings/my-organization/sla         SLA Policy — client read-only (94:6652), MSSP editable (79:114546)
 *   /settings/my-organization/edit        Edit Organization Information (94:3707) + discard warning (95:6954)
 *
 * URL flags (with ?role=client|mssp):
 *   ?state=loading|empty|error   page data (empty on escalation = "Set up the escalation matrix")
 *   ?orgSave=error               Edit organization save fails
 *   ?contactSave=error           add / edit / remove escalation contact fails
 *   ?slaSave=error               SLA save fails (error in the confirm modal)
 *   ?escalation=readonly         review the read-only matrix · ?sla=readonly|edit|no-access   override the SLA mode
 *   ?delay=1500                  slower mock network
 */
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Tabs } from '@/components/ui/Tabs'
import { param } from '@/mocks/respond'
import { currentRole } from '@/mocks/session'
import { EscalationMatrix } from '@/patterns/organizations/EscalationMatrix'
import { SlaPolicy } from '@/patterns/organizations/SlaPolicy'
import { EditOrgInfoPage } from './EditOrgInfoPage'
import { OrgInfoPage } from './OrgInfoPage'

type TabId = 'info' | 'escalation' | 'sla'
const paths: Record<TabId, string> = { info: '', escalation: '/escalation', sla: '/sla' }

/** Figma: "Pattern / Organizations / My Organization" — tabs Org information · Escalation Matrix (New) · SLA Policy. */
function MyOrgTabs({ value }: { value: TabId }) {
  const nav = useNavigate()
  const { search } = useLocation()
  return (
    <Tabs
      label="My organization"
      items={[
        { id: 'info', label: 'Org information' },
        { id: 'escalation', label: 'Escalation Matrix', badge: 'New' },
        { id: 'sla', label: 'SLA Policy' },
      ]}
      value={value}
      onChange={(id) => nav(`/settings/my-organization${paths[id]}${search}`)}
    />
  )
}

export function MyOrganizationRoutes() {
  const role = currentRole()
  const escMode = param('escalation') === 'readonly' ? 'readonly' : 'edit'
  const slaParam = param('sla')
  const slaMode =
    slaParam === 'readonly' || slaParam === 'edit' || slaParam === 'no-access' ? slaParam : role === 'client' ? 'readonly' : 'edit'
  return (
    <Routes>
      <Route
        index
        element={
          <>
            <MyOrgTabs value="info" />
            <OrgInfoPage />
          </>
        }
      />
      <Route
        path="escalation"
        element={
          <>
            <MyOrgTabs value="escalation" />
            <EscalationMatrix orgId="my-org" mode={escMode} />
          </>
        }
      />
      <Route
        path="sla"
        element={
          <>
            <MyOrgTabs value="sla" />
            <SlaPolicy orgId="my-org" mode={slaMode} />
          </>
        }
      />
      <Route path="edit" element={<EditOrgInfoPage />} />
      <Route path="*" element={<Navigate to="/settings/my-organization" replace />} />
    </Routes>
  )
}
