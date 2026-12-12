import type { ReactNode } from 'react'
import { ArrowDown01Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { TableBlock } from '@/components/blocks'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tabs } from '@/components/ui/Tabs'
import { capabilityMeta, coverageOf, type AgentCoverage, type Asset } from '@/mocks/discover/assets'
import type { AssetTab } from './AssetPanel'
import { CopyButton, CriticalityPicker, DepartmentEdit, TagsEditor, TypeEdit, UsersPager, type UpdateFn } from './editors'
import { DateValue, ThreatsLink, VulnLink } from './insights'
import { AssetActionsMenu } from './menus'
import { AgentStatusBadge, Anchored, AssetStatusBadge, CoverageBadge, MonitorBadge, timeAgo } from './parts'
import { SecurityCoverage } from './SecurityCoverage'

const pageTabs: { id: AssetTab; label: string }[] = [
  { id: 'details', label: 'Asset Details' },
  { id: 'insights', label: 'Asset Insights' },
  { id: 'coverage', label: 'Security Coverage' },
]

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-xs font-medium text-fg-secondary">{label}</span>
      <div className="flex items-center gap-2 text-sm text-fg">{children}</div>
    </div>
  )
}

/**
 * Figma: "Pattern / Assets / Asset details page" — Asset details [1] Asset Details tab (278:6),
 * [1.1] Asset Insights (278:1143), [1.2] Security Coverage (278:1748), [1.3] Loading (278:2672);
 * overlays [2] Actions menu (278:3669), [2.1] Change severity (278:3807).
 */
export function AssetDetailsView({
  asset,
  tab,
  onTab,
  update,
  onAction,
}: {
  asset: Asset
  tab: AssetTab
  onTab: (t: AssetTab) => void
  update: UpdateFn
  onAction: (a: 'contain' | 'delete') => void
}) {
  const cov = coverageOf(asset)
  const ro = asset.deleted
  return (
    <div className="flex flex-col gap-[30px]">
      <section
        className="animate-enter flex items-start gap-4 rounded-[20px] border border-line-brand bg-alpha-50 px-6 py-7"
        style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}
      >
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-lg font-bold">{asset.hostname}</h1>
          <span className="text-sm text-fg-secondary">
            {asset.mac} &nbsp;|&nbsp; {asset.privateIps[0]}
          </span>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <SeverityBadge level={asset.criticality} />
            {asset.deleted ? (
              <span className="inline-flex h-7 items-center rounded-md border border-[var(--tone-red-border)] bg-[var(--tone-red-bg)] px-2 text-xs font-medium text-[var(--tone-red-fg)]">
                Deleted
              </span>
            ) : (
              <AssetStatusBadge status={asset.status} />
            )}
            <CoverageBadge level={cov.level} />
            <MonitorBadge protected={cov.protected} />
          </div>
          {ro && (
            <p role="status" className="mt-3 flex items-center gap-2 text-sm text-fg-secondary">
              <Icon icon={Notification03Icon} size={18} /> This asset is marked as deleted. Actions and edits are unavailable until it
              reappears in a sync.
            </p>
          )}
        </div>
        <Anchored
          align="end"
          trigger={({ open, toggle, ref }) => (
            <span ref={ref} className="flex">
              <Button size="lg" disabled={ro} aria-haspopup="menu" aria-expanded={open} onClick={toggle} rightIcon={<Icon icon={ArrowDown01Icon} size={20} />}>
                Actions
              </Button>
            </span>
          )}
        >
          {({ close }) => (
            <AssetActionsMenu
              onAction={(a) => {
                close()
                onAction(a)
              }}
            />
          )}
        </Anchored>
      </section>

      <section className="animate-enter overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50" style={{ ['--i' as string]: 1 }}>
        <Tabs variant="line" label="Asset sections" items={pageTabs} value={tab} onChange={onTab} className="h-[52px] px-6 [&>button]:h-[52px] [&>button]:px-6" />
        <div key={tab} className="animate-fade">
          {tab === 'details' && (
            <div className="grid grid-cols-5 gap-x-6 gap-y-10 px-6 py-8">
              <Field label="Asset Type">
                {asset.type}
                {!ro && <TypeEdit asset={asset} update={update} />}
              </Field>
              <Field label="Asset OS">{asset.osName}</Field>
              <Field label="OS Variant">{asset.os}</Field>
              <Field label="Department">
                {asset.department ?? <span className="text-fg-muted">Not set</span>}
                {!ro && <DepartmentEdit asset={asset} update={update} />}
              </Field>
              <div className="row-span-1">
                <Field label="Users">
                  <UsersPager users={asset.users} />
                </Field>
              </div>
              <Field label="Organization">{asset.organization}</Field>
              <Field label="Private IP(s)">
                <span className="truncate">{asset.privateIps.join(', ')}</span>
                <CopyButton value={asset.privateIps.join(', ')} label="Private IP" />
              </Field>
              <Field label="Public IP(s)">
                {asset.publicIp ?? <span className="text-fg-muted">None</span>}
                {asset.publicIp && <CopyButton value={asset.publicIp} label="Public IP" />}
              </Field>
              <Field label="Severity">
                {ro ? <SeverityBadge level={asset.criticality} /> : <CriticalityPicker asset={asset} update={update} chevron={false} size={28} />}
              </Field>
              <Field label="Tags">{ro ? asset.tags.join(', ') || '—' : <TagsEditor asset={asset} update={update} />}</Field>
            </div>
          )}
          {tab === 'insights' && (
            <div className="grid grid-cols-5 gap-x-6 gap-y-6 px-6 py-8">
              <Field label="First Seen">
                <DateValue iso={asset.firstSeen} />
              </Field>
              <Field label="Last Seen">
                <DateValue iso={asset.lastSeen} />
              </Field>
              <Field label="Last Login">
                <DateValue iso={asset.lastLogin} />
              </Field>
              <Field label="Last Login User">{asset.lastLoginUser ?? <span className="text-fg-muted">—</span>}</Field>
              <Field label="Last Seen User">{asset.lastSeenUser ?? <span className="text-fg-muted">—</span>}</Field>
              <Field label="Last Vulnerability Scan">
                <DateValue iso={asset.lastVulnScan} />
              </Field>
              <Field label="Assoc. Vulnerabilities">
                <VulnLink asset={asset} />
              </Field>
              <Field label="Related Threats">
                <ThreatsLink asset={asset} />
              </Field>
            </div>
          )}
          {tab === 'coverage' && (
            <>
              <SecurityCoverage enabled={cov.enabled} total={cov.total} level={cov.level} />
              <CoverageTable agents={asset.agents} />
            </>
          )}
        </div>
      </section>
    </div>
  )
}

function CoverageTable({ agents }: { agents: AgentCoverage[] }) {
  return (
    <TableBlock
      className="rounded-none border-0 bg-transparent"
      noSearch
      rows={agents}
      status="success"
      rowKey={(g) => g.capability}
      columns={[
        { key: 'cap', header: 'Capability', width: '200px', cell: (g) => <span className="text-xs text-fg">{capabilityMeta[g.capability].label}</span> },
        {
          key: 'purpose',
          header: 'Purpose',
          width: '240px',
          cell: (g) => <span className="rounded-md bg-control px-2 py-1 text-xs font-medium text-fg">{capabilityMeta[g.capability].purpose}</span>,
          filter: { value: (g) => capabilityMeta[g.capability].purpose },
        },
        { key: 'source', header: 'Source', width: '200px', cell: (g) => <span className="text-xs text-fg">{capabilityMeta[g.capability].source}</span> },
        { key: 'desc', header: 'Description', cell: (g) => <span className="block max-w-[440px] text-xs text-fg">{capabilityMeta[g.capability].description}</span> },
        { key: 'seen', header: 'Last Seen', width: '150px', cell: (g) => <span className="text-xs text-fg-secondary">{timeAgo(g.lastSeen)}</span> },
        { key: 'version', header: 'Version', width: '130px', cell: (g) => <span className="text-xs text-fg-secondary">{g.version ?? 'N/A'}</span> },
        {
          key: 'status',
          header: 'Status',
          width: '220px',
          cell: (g) => <AgentStatusBadge enabled={g.status === 'enabled'} />,
          filter: { value: (g) => (g.status === 'enabled' ? 'Enabled' : 'Not Installed') },
        },
      ]}
    />
  )
}

/** Figma: [1.3] Asset details · State=Loading (278:2672). */
export function AssetDetailsSkeleton({ hostname }: { hostname?: string }) {
  return (
    <div className="flex flex-col gap-[30px]" aria-busy aria-label="Loading asset">
      <section className="flex items-start gap-4 rounded-[20px] border border-line-brand bg-alpha-50 px-6 py-7" style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}>
        <div className="flex flex-1 flex-col gap-2">
          {hostname ? <h1 className="text-lg font-bold">{hostname}</h1> : <span className="skeleton h-5 w-40 rounded-sm" />}
          <span className="skeleton h-3 w-56 rounded-sm" />
          <div className="mt-4 flex gap-3">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="skeleton h-7 w-24 rounded-md" />
            ))}
          </div>
        </div>
        <Button size="lg" disabled rightIcon={<Icon icon={ArrowDown01Icon} size={20} />}>
          Actions
        </Button>
      </section>
      <section className="overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50">
        <Tabs variant="line" label="Asset sections" items={pageTabs} value="details" onChange={() => {}} className="h-[52px] px-6 [&>button]:h-[52px] [&>button]:px-6" />
        <div className="grid grid-cols-5 gap-x-6">
          {['Asset Type', 'Asset OS', 'OS Variant', 'Department', 'Users'].map((l) => (
            <span key={l} className="border-b border-line px-0 py-4 pl-6 text-xs text-fg-secondary first:pl-6">
              {l}
            </span>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, r) => (
          <div key={r} className="grid grid-cols-5 gap-x-6 border-b border-line px-6 py-4 last:border-0">
            {[0, 1, 2, 3, 4].map((c) => (
              <span key={c} className={r % 3 === 2 ? 'skeleton h-6 w-16 rounded-md' : 'skeleton h-3 w-28 rounded-sm'} style={{ animationDelay: `${r * 80}ms` }} />
            ))}
          </div>
        ))}
      </section>
    </div>
  )
}
