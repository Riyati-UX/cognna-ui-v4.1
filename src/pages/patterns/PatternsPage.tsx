import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { TableHeaderCell } from '@/components/blocks/TableHeaderCell'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { rowActions, type RowActionsVariant } from '@/patterns/menus/rowActions'
import { OrganizationCard } from '@/patterns/organizations/OrganizationCard'
import {
  OrganizationsFilterMenu,
  type OrgFilters,
} from '@/patterns/organizations/OrganizationsFilterMenu'
import { addedByUsers, organizations, sectors, tags } from '@/mocks/data/organizations'
import { patternStatus } from './patternStatus'
import { ApiGallery } from '@/patterns/api/gallery'
import { AssetsGallery } from '@/patterns/assets/gallery'
import { CasesGallery } from '@/patterns/cases/gallery'
import { DiscoverVulnerabilityGallery } from '@/patterns/discover-vulnerability/gallery'
import { HuntResultsGallery } from '@/patterns/hunt-results/gallery'
import { LogDiscoveryGallery } from '@/patterns/log-discovery/gallery'
import { DetectExtrasGallery } from '@/patterns/threat-intel/gallery'
import { BillingGallery } from '@/patterns/billing/gallery'
import { IntegrationsGallery } from '@/patterns/integrations/gallery'
import { MarketplaceGallery } from '@/patterns/marketplace/gallery'
import { EscalationSlaGallery } from '@/patterns/organizations/EscalationGallery'
import { OrgTabsGallery } from '@/patterns/organizations/tabs/gallery'
import { SensorsGallery } from '@/patterns/sensors/gallery'
import { UsersGallery } from '@/patterns/users/gallery'
import { VulnerabilityGallery } from '@/patterns/vulnerability/gallery'
import { HealthRadar, HealthRadarEmpty, HealthRadarLoading } from '@/components/charts/HealthRadar'
import { HomeKpiCard, HomeKpiCardError, HomeKpiCardSkeleton } from '@/patterns/home/HomeKpiCard'
import { InsightCard, InsightCardSkeleton, InsightViewAllCard } from '@/patterns/home/InsightCard'
import { AskAiBar } from '@/patterns/home/AskAiBar'
import { OrgRiskChart } from '@/patterns/home/OrgRiskChart'
import { homeKpis, insights, orgRisk } from '@/mocks/data/home'
import { WidgetCard } from '@/patterns/dashboard/WidgetCard'
import { AiPromptBar } from '@/patterns/dashboard/builder/AiPromptBar'
import { DashboardSettingsPanel, MyDashboardsPanel, WidgetSettingsPanel } from '@/patterns/dashboard/builder/BuilderPanels'
import { WidgetLibrary } from '@/patterns/dashboard/builder/WidgetLibrary'
import { NotificationItem } from '@/patterns/notifications/NotificationItem'
import { NotificationList } from '@/patterns/notifications/NotificationList'
import { aiPromptSuggestions, seedDashboards } from '@/mocks/data/dashboard'
import { useNotifications } from '@/mocks/notifications'

/**
 * Pattern gallery — every implemented Product Pattern with its variants, side by side,
 * to review against the Figma "❖ Product Patterns" page (Dashboard UI v4, 41:2).
 */
function NotificationVariants() {
  const { items } = useNotifications()
  return (
    <div className="flex w-[600px] flex-col rounded-2xl border border-line-brand bg-alpha-50">
      {items.slice(0, 4).map((n, i) => (
        <NotificationItem key={n.id} n={n} layout="page" index={i} />
      ))}
    </div>
  )
}

const noop = () => {}

function Section({ title, node, children }: { title: string; node: string; children: ReactNode }) {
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

function Variant({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }))
const roleOptions = opts(['Owner', 'Admin', 'Analyst', 'Responder', 'Auditor'])

export function PatternsPage() {
  const [role, setRole] = useState<string[]>(['Responder'])
  const [addedBy, setAddedBy] = useState<string[]>(['Mohammed Rami'])
  const [status, setStatus] = useState<string[]>(['Active'])
  const [org, setOrg] = useState<string[]>(['Sahra Energy Company'])
  const [orgFilters, setOrgFilters] = useState<OrgFilters>({
    sector: ['Bank', 'Education'],
    addedBy: [],
    tags: ['GPO', 'Intune'],
  })

  const done = patternStatus.filter((p) => p.status === 'done').length
  const link = 'text-link hover:underline'

  return (
    <>
      <PageHeader
        title="Product patterns"
        description={`${done} of ${patternStatus.length} patterns implemented. Variants render live with dummy data.`}
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Product patterns' }]}
      />

      <Section title="Pattern / Settings / Page" node="43:6963">
        <p className="text-sm text-fg-secondary">
          Live in the app:{' '}
          <Link className={link} to="/settings/organizations?role=super">
            Super User
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=mssp">
            MSSP
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/users?role=client">
            Client
          </Link>
        </p>
      </Section>

      <Section title="Pattern / Organizations / List" node="46:4707">
        <p className="text-sm text-fg-secondary">
          States:{' '}
          <Link className={link} to="/settings/organizations?role=super">
            Default
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=loading">
            Loading
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=empty">
            Empty
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=error">
            Error
          </Link>
          . No results, Search results and Filtered: type in the search or use Filter on the Default
          list.
        </p>
      </Section>

      <Section title="Pattern / Organizations / Card" node="45:1666">
        <div className="grid grid-cols-2 gap-6">
          <Variant name="MSSP · client count">
            <OrganizationCard org={organizations[0]} />
          </Variant>
          <Variant name="MSSP · Expired">
            <OrganizationCard org={organizations[1]} />
          </Variant>
          <Variant name="Client">
            <OrganizationCard org={organizations[2]} />
          </Variant>
        </div>
      </Section>

      <Section title="Pattern / Table / Header cell" node="53:30252">
        <table className="w-fit border-separate border-spacing-x-10">
          <thead>
            <tr>
              <TableHeaderCell label="Role" width={180} />
              <TableHeaderCell
                label="Role (hover me)"
                width={180}
                filterMenu={() => (
                  <MultiSelectMenu
                    width={220}
                    options={roleOptions}
                    value={role}
                    onChange={setRole}
                    footer="apply"
                    footerLayout="fill"
                  />
                )}
              />
              <TableHeaderCell
                label="Role · filter applied"
                width={180}
                active
                filterMenu={() => (
                  <MultiSelectMenu
                    width={220}
                    options={roleOptions}
                    value={role}
                    onChange={setRole}
                    footer="apply"
                    footerLayout="fill"
                  />
                )}
              />
            </tr>
          </thead>
        </table>
        <p className="text-xs text-fg-muted">
          Filter=None · Hover (filter button) · Active (filter applied). Click the icon to open the
          column filter.
        </p>
      </Section>

      <Section title="Pattern / Organizations / Filter menu" node="46:6019">
        <div className="flex flex-wrap items-start gap-10">
          <Variant name="Filter by (click a row to open its submenu)">
            <OrganizationsFilterMenu
              value={orgFilters}
              onChange={setOrgFilters}
              options={{
                sector: opts(sectors.slice(0, 6)),
                addedBy: addedByUsers.map((u) => ({
                  value: u.email,
                  label: u.name,
                  description: u.email,
                })),
                tags: opts(tags),
              }}
            />
          </Variant>
          <Variant name="Tags · Create (type “Sales”)">
            <MultiSelectMenu
              width={260}
              options={opts(tags)}
              value={[]}
              onChange={() => {}}
              search="Search ..."
              creatable
              footer="reset"
            />
          </Variant>
          <Variant name="Column · Role">
            <MultiSelectMenu
              width={220}
              options={roleOptions}
              value={role}
              onChange={setRole}
              footer="apply"
              footerLayout="fill"
            />
          </Variant>
          <Variant name="Column · Added by">
            <MultiSelectMenu
              width={260}
              options={opts([
                'Mohammed Rami',
                'Khaled Aymen',
                'Sameer Ahmed',
                'Nahal Ahmed',
                'Saber Ibraheem',
                'Jamal Yasser',
              ])}
              value={addedBy}
              onChange={setAddedBy}
              search="Search by user name"
              footer="apply"
            />
          </Variant>
          <Variant name="Column · Status">
            <MultiSelectMenu
              width={220}
              options={opts(['Active', 'Inactive', 'Invited'])}
              value={status}
              onChange={setStatus}
              footer="apply"
            />
          </Variant>
          <Variant name="Column · Organization">
            <MultiSelectMenu
              width={260}
              options={opts(['Sahra Energy Company', 'Mamlaka-Corp', 'Futureminds academy'])}
              value={org}
              onChange={setOrg}
              search="Search by organization name"
              footer="apply"
            />
          </Variant>
        </div>
      </Section>

      <Section title="Pattern / Menus / Row actions" node="46:31590">
        <div className="flex flex-wrap items-start gap-6">
          {(Object.keys(rowActions) as RowActionsVariant[]).map((v) => (
            <Variant key={v} name={v}>
              <RowActionsMenu variant={v} />
            </Variant>
          ))}
        </div>
      </Section>

      <Section title="Pattern / Home / Overview" node="220:2">
        <div className="flex flex-col gap-8">
          <Variant name="Ask AI bar">
            <AskAiBar placeholder="Ask COGNNA AI …" onAsk={() => {}} onOpen={() => {}} />
          </Variant>
          <div className="flex flex-wrap items-start gap-6">
            <Variant name="KPI card · default">
              <div className="w-[360px]">
                <HomeKpiCard kpi={homeKpis[0]} index={0} open={false} onToggle={() => {}} />
              </div>
            </Variant>
            <Variant name="KPI card · open">
              <div className="w-[360px]">
                <HomeKpiCard kpi={homeKpis[1]} index={1} open onToggle={() => {}} />
              </div>
            </Variant>
            <Variant name="KPI card · loading">
              <div className="w-[360px]">
                <HomeKpiCardSkeleton kpi={homeKpis[2]} />
              </div>
            </Variant>
            <Variant name="KPI card · error">
              <div className="w-[360px]">
                <HomeKpiCardError kpi={homeKpis[3]} />
              </div>
            </Variant>
          </div>
          <div className="flex flex-wrap items-start gap-6">
            {(['low', 'medium', 'high', 'critical'] as const).map((l, i) => (
              <Variant key={l} name={`Cognna score · ${l}`}>
                <HealthRadar score={[9, 30, 60, 82][i]} delta={-5.14} />
              </Variant>
            ))}
            <Variant name="Cognna score · empty">
              <HealthRadarEmpty />
            </Variant>
            <Variant name="Cognna score · loading">
              <HealthRadarLoading />
            </Variant>
            <Variant name="Organizations risk (MSSP)">
              <div className="w-[455px]">
                <OrgRiskChart data={orgRisk} period="last 7 days" animateKey="patterns" />
              </div>
            </Variant>
          </div>
          <div className="grid grid-cols-3 gap-6">
            {insights.slice(0, 4).map((ins, i) => (
              <Variant key={ins.id} name={`Insight card · ${ins.impact}`}>
                <InsightCard insight={ins} index={i} />
              </Variant>
            ))}
            <Variant name="Insight card · view all">
              <InsightViewAllCard onViewAll={() => {}} />
            </Variant>
            <Variant name="Insight card · loading">
              <InsightCardSkeleton />
            </Variant>
          </div>
        </div>
      </Section>

      <Section title="Pattern / Home / Dashboard · Custom dashboards" node="1:15488 · 1:15489">
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-2 gap-6">
            <Variant name="Widget card · default">
              <WidgetCard widget="threats-by-severity" range="7d" compact />
            </Variant>
            <Variant name="Widget card · converted to donut">
              <WidgetCard widget="cases-by-status" range="7d" viz="donut" compact />
            </Variant>
          </div>
          <Variant name="AI prompt bar · default">
            <AiPromptBar suggestions={aiPromptSuggestions} onSubmit={noop} onStop={noop} busy={false} />
          </Variant>
          <Variant name="AI prompt bar · limit reached">
            <AiPromptBar suggestions={aiPromptSuggestions} onSubmit={noop} onStop={noop} busy={false} disabled disabledReason="Delete or archive a dashboard to build a new one" />
          </Variant>
          <div className="flex flex-wrap items-start gap-6">
            <Variant name="Widget library">
              <div className="h-[560px]">
                <WidgetLibrary className="h-full" onAdd={noop} onAsk={noop} asking={false} onDragState={noop} />
              </div>
            </Variant>
            <Variant name="My dashboards · 3 of 10">
              <MyDashboardsPanel status="success" list={seedDashboards} used={3} onRetry={noop} onOpen={noop} onEdit={noop} onAction={noop} onCreate={noop} />
            </Variant>
            <Variant name="My dashboards · 10 of 10">
              <MyDashboardsPanel status="success" list={seedDashboards.slice(0, 2)} used={10} onRetry={noop} onOpen={noop} onEdit={noop} onAction={noop} onCreate={noop} />
            </Variant>
            <Variant name="My dashboards · loading">
              <MyDashboardsPanel status="loading" list={[]} used={0} onRetry={noop} onOpen={noop} onEdit={noop} onAction={noop} onCreate={noop} />
            </Variant>
            <Variant name="My dashboards · error">
              <MyDashboardsPanel status="error" list={[]} used={0} onRetry={noop} onOpen={noop} onEdit={noop} onAction={noop} onCreate={noop} />
            </Variant>
            <Variant name="Widget settings">
              <WidgetSettingsPanel item={{ uid: 'p', widget: 'cases-by-status', viz: 'bar' }} range="7d" onChange={noop} onApplyAi={async () => null} onDelete={noop} onClose={noop} />
            </Variant>
            <Variant name="Dashboard settings">
              <DashboardSettingsPanel name="Executive threat report" description={seedDashboards[0].description} isDefault onChange={noop} onSave={noop} saving={false} dirty onAction={noop} />
            </Variant>
          </div>
        </div>
      </Section>

      <Section title="Pattern / Notifications" node="1:15490">
        <div className="flex flex-wrap items-start gap-6">
          <Variant name="Notification center (dropdown)">
            <div className="w-[420px] rounded-2xl border border-line-overlay bg-raised">
              <NotificationList layout="dropdown" />
            </div>
          </Variant>
          <Variant name="Notification items (page)">
            <NotificationVariants />
          </Variant>
        </div>
      </Section>

      <Section title="Pattern / Users · Roles & Permissions" node="1:15482 · 26:17867">
        <UsersGallery />
      </Section>

      <Section title="Pattern / Organizations / View tabs" node="67:70483 · 78:90026">
        <OrgTabsGallery />
      </Section>

      <Section title="Pattern / Organizations / Escalation matrix · SLA policy" node="94:2345 · 79:107479">
        <EscalationSlaGallery />
      </Section>

      <Section title="Pattern / Sensors" node="87:3016">
        <SensorsGallery />
      </Section>

      <Section title="Pattern / Integrations" node="129:22674">
        <IntegrationsGallery />
      </Section>

      <Section title="Pattern / Vulnerability Management" node="144:2541">
        <VulnerabilityGallery />
      </Section>

      <Section title="Pattern / API Access" node="139:9318">
        <ApiGallery />
      </Section>

      <Section title="Pattern / Billing" node="123:4746">
        <BillingGallery />
      </Section>

      <Section title="Pattern / Marketplace" node="242:191204">
        <MarketplaceGallery />
      </Section>

      <Section title="Pattern / Assets" node="1:15492 · 1:15493">
        <AssetsGallery />
      </Section>

      <Section title="Pattern / Discover / Vulnerability Management" node="1:15496">
        <DiscoverVulnerabilityGallery />
      </Section>

      <Section title="Pattern / Detect · Custom detections · CVEs · Threat intelligence" node="1:15502 · 1:15503 · 1:15505">
        <DetectExtrasGallery />
      </Section>

      <Section title="Pattern / Investigate / Log Discovery" node="1:15507">
        <LogDiscoveryGallery />
      </Section>

      <Section title="Pattern / Investigate / Hunt results" node="1:15508 · 1:15509">
        <HuntResultsGallery />
      </Section>

      <Section title="Pattern / Respond / Case management" node="1:15523">
        <CasesGallery />
      </Section>

      <Section title="All patterns" node="41:2">
        <ul className="grid grid-cols-3 gap-x-8 gap-y-1 text-sm">
          {patternStatus.map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span
                aria-hidden
                className={p.status === 'done' ? 'text-[var(--tone-green-fg)]' : 'text-fg-disabled'}
              >
                {p.status === 'done' ? '●' : '○'}
              </span>
              <span className={p.status === 'done' ? 'text-fg' : 'text-fg-muted'}>{p.name}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
