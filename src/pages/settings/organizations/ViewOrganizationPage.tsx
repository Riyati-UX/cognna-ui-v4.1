import { useCallback, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Alert02Icon, Refresh01Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { DeleteOrganizationModal } from '@/patterns/organizations/DeleteOrganizationModal'
import { EscalationMatrix } from '@/patterns/organizations/EscalationMatrix'
import { OrgInformation } from '@/patterns/organizations/OrgInformation'
import { SlaPolicy } from '@/patterns/organizations/SlaPolicy'
import { OrgAssetsTab } from '@/patterns/organizations/tabs/OrgAssetsTab'
import { OrgClientsTab } from '@/patterns/organizations/tabs/OrgClientsTab'
import { OrgConsumptionTab } from '@/patterns/organizations/tabs/OrgConsumptionTab'
import { OrgIntegrationsTab } from '@/patterns/organizations/tabs/OrgIntegrationsTab'
import { OrgMarketplaceTab } from '@/patterns/organizations/tabs/OrgMarketplaceTab'
import { UsersTable } from '@/patterns/users/UsersTable'
import { useSettingsCrumbs } from '../settingsCrumbs'
import { OrgNotFound } from './OrganizationFormPages'
import { useOrgNav } from './orgNav'

type TabId = 'users' | 'escalation' | 'clients' | 'assets' | 'integrations' | 'consumption' | 'marketplace' | 'sla'

/**
 * Figma: "Pattern / Organizations / View" — View Organization (58:31435, Users tab default).
 * Org information cards → pill Tabs (synced with ?tab=) → tab content → Delete Organization
 * (confirm 60:57520 · submitting 60:58694 · done 60:59872 → list + toast). Org. clients only for MSSP orgs.
 * Super User and MSSP both manage the org, so Escalation Matrix / SLA Policy open in 'edit' mode.
 */
export function ViewOrganizationPage() {
  const { orgId = '' } = useParams()
  useSettingsCrumbs([{ label: 'Details' }])
  const go = useOrgNav()
  const [params, setParams] = useSearchParams()
  const fetch = useCallback(() => api.orgAdmin.get(orgId), [orgId])
  const q = useMockQuery(fetch)
  const [deleting, setDeleting] = useState(false)

  if (q.status === 'error')
    return (
      <div className="rounded-2xl border border-line bg-card">
        <StateMessage
          tone="error"
          icon={Alert02Icon}
          title="Couldn’t load this organization"
          body="Something went wrong while fetching data. Try again."
          action={
            <Button variant="secondary" size="sm" leftIcon={<Icon icon={Refresh01Icon} size={16} />} onClick={q.refetch}>
              Retry
            </Button>
          }
        />
      </div>
    )
  if (q.status === 'success' && !q.data) return <OrgNotFound onBack={() => go('')} />

  const org = q.data ?? undefined
  const tabs: TabItem<TabId>[] = [
    { id: 'users', label: 'Users' },
    { id: 'escalation', label: 'Escalation Matrix', badge: 'New' },
    ...(org?.type === 'MSSP' ? [{ id: 'clients' as const, label: 'Org. clients' }] : []),
    { id: 'assets', label: 'Assets list' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'consumption', label: 'Consumption' },
    { id: 'marketplace', label: 'MarketPlace' },
    { id: 'sla', label: 'SLA Policy' },
  ]
  const raw = params.get('tab') as TabId | null
  const tab: TabId = raw && tabs.some((t) => t.id === raw) ? raw : 'users'
  const setTab = (t: TabId) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (t === 'users') n.delete('tab')
        else n.set('tab', t)
        return n
      },
      { replace: true },
    )

  return (
    <div className="flex flex-col gap-6">
      <OrgInformation org={org} onEdit={org ? () => go(`${org.id}/edit`, { state: { from: 'view' } }) : undefined} />

      <Tabs label="Organization details" items={tabs} value={tab} onChange={setTab} />

      <div role="tabpanel" aria-label={tabs.find((t) => t.id === tab)?.label as string} key={tab} className="animate-fade">
        {!org ? (
          <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-alpha-50 p-5" aria-busy="true" aria-label="Loading">
            <span className="skeleton block h-4 w-32 !rounded-sm" />
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="skeleton block h-10 !rounded-md" />
            ))}
          </div>
        ) : (
          <>
            {tab === 'users' && <UsersTable orgId={org.id} orgName={org.name} />}
            {tab === 'escalation' && <EscalationMatrix orgId={org.id} mode="edit" />}
            {tab === 'clients' && <OrgClientsTab orgId={org.id} />}
            {tab === 'assets' && <OrgAssetsTab orgId={org.id} />}
            {tab === 'integrations' && <OrgIntegrationsTab orgId={org.id} orgName={org.name} />}
            {tab === 'consumption' && <OrgConsumptionTab orgId={org.id} />}
            {tab === 'marketplace' && <OrgMarketplaceTab orgId={org.id} />}
            {tab === 'sla' && <SlaPolicy orgId={org.id} mode="edit" />}
          </>
        )}
      </div>

      {org && (
        <div className="flex justify-end">
          <Button variant="danger" size="lg" onClick={() => setDeleting(true)}>
            Delete Organization
          </Button>
        </div>
      )}

      {deleting && org && (
        <DeleteOrganizationModal org={org} onClose={() => setDeleting(false)} onDeleted={() => go('', { replace: true })} />
      )}
    </div>
  )
}
