import { OrgSensorsSection } from '../OrgSensorsSection'
import { OrgAssetsTab } from './OrgAssetsTab'
import { OrgClientsTab } from './OrgClientsTab'
import { OrgConsumptionTab } from './OrgConsumptionTab'
import { OrgIntegrationsTab } from './OrgIntegrationsTab'
import { OrgMarketplaceTab } from './OrgMarketplaceTab'

/** /patterns gallery: every View Organization tab + the Edit Organization sensors section (dummy org "gallery-org"). */
export function OrgTabsGallery() {
  const orgId = 'gallery-org'
  const block = (title: string, node: React.ReactNode) => (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-fg-muted">{title}</h3>
      {node}
    </section>
  )
  return (
    <div className="flex flex-col gap-10">
      {block('Org. clients', <OrgClientsTab orgId={orgId} />)}
      {block('Assets list', <OrgAssetsTab orgId={orgId} />)}
      {block('Integrations', <OrgIntegrationsTab orgId={orgId} />)}
      {block('Consumption', <OrgConsumptionTab orgId={orgId} />)}
      {block('MarketPlace', <OrgMarketplaceTab orgId={orgId} />)}
      {block('Edit Organization › Sensors', <div className="rounded-2xl border border-line bg-card p-6"><OrgSensorsSection orgId={orgId} /></div>)}
    </div>
  )
}
