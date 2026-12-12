import { useCallback, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert02Icon, ArrowDown01Icon, ArrowUp01Icon, LinkSquare02Icon, Notification03Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tabs } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { capabilityMeta, coverageOf, type Asset } from '@/mocks/discover/assets'
import { CopyButton, CriticalityPicker, DepartmentEdit, StatusPicker, TagsEditor, TypeEdit, UsersPager, type UpdateFn } from './editors'
import { DateValue, ThreatsLink, VulnLink } from './insights'
import { AssetActionsMenu } from './menus'
import { AgentStatusBadge, Anchored, CoverageBadge, MonitorBadge, timeAgo } from './parts'
import { SecurityCoverage } from './SecurityCoverage'

export type AssetTab = 'details' | 'insights' | 'coverage'
export const assetTabs: { id: AssetTab; label: string }[] = [
  { id: 'details', label: 'Asset details' },
  { id: 'insights', label: 'Asset insights' },
  { id: 'coverage', label: 'Security coverage' },
]

/** Figma: "Section · Identification" (408:317671) — collapsible DS section card. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 w-full items-center justify-between px-4 text-left text-sm font-medium hover:bg-hover-wash"
      >
        {title}
        <Icon icon={open ? ArrowUp01Icon : ArrowDown01Icon} size={16} className="text-fg-secondary" />
      </button>
      {open && <div className="animate-fade flex flex-col gap-4 border-t border-line p-4">{children}</div>}
    </section>
  )
}

export function Row({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-6 items-start gap-4">
      <span className="w-[140px] shrink-0 pt-0.5 text-sm text-fg-muted">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fg">{children}</div>
      {action}
    </div>
  )
}

/**
 * Figma: "Pattern / Assets / Asset panel" — Assets Management [5] (268:11629) and states:
 * [5.1] Asset insights (268:14560) · [5.2]–[5.4] Security coverage per asset type (268:15110 · 268:15679 · 268:16184)
 * · [5.5] Actions unavailable (268:16637) · [5.6] Loading (268:17302) · [5.7] Error (268:17749).
 * The header comes from the list row (shown at once); the tab content loads the full record.
 */
export function AssetPanel({
  preview,
  id,
  tab,
  onTab,
  onClose,
  update,
  onAction,
}: {
  preview?: Asset
  id: string
  tab: AssetTab
  onTab: (t: AssetTab) => void
  onClose: () => void
  update: UpdateFn
  onAction: (a: 'contain' | 'delete', asset: Asset) => void
}) {
  const navigate = useNavigate()
  const fetchOne = useCallback(() => api.assets.get(id), [id])
  const q = useMockQuery(fetchOne)
  // Prefer the freshest copy (list row is patched optimistically by the page).
  const asset = preview ?? q.data
  const full = q.status === 'success' ? { ...q.data, ...preview } : undefined

  const unavailable = !!asset && (asset.deleted || (asset.status === 'Inactive' && coverageOf(asset).enabled === 0))
  const cov = asset ? coverageOf(asset) : null

  return (
    <SidePanel title={asset?.hostname ?? 'Asset'} onClose={onClose}>
      {asset && cov && (
        <div className="flex flex-col gap-4">
          <div className="-mt-2 flex items-center gap-2 text-xs text-fg-secondary">
            <span>{asset.mac.toLowerCase()}</span>
            <span aria-hidden>|</span>
            <span>{asset.privateIps[0]}</span>
            <button
              type="button"
              onClick={() => navigate(withFlags(`/discover/assets/${asset.id}`))}
              className="ml-auto inline-flex items-center gap-1 text-link hover:underline"
            >
              Open asset page <Icon icon={LinkSquare02Icon} size={14} />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {asset.deleted ? <SeverityBadge level={asset.criticality} size={32} /> : <CriticalityPicker asset={asset} update={update} />}
            {asset.deleted || asset.status === 'Quarantined' ? (
              <MonitorStatus asset={asset} />
            ) : (
              <StatusPicker asset={asset} update={update} />
            )}
            <CoverageBadge level={cov.level} size={32} />
            <MonitorBadge protected={cov.protected} size={32} />
          </div>
          {unavailable && (
            <div role="status" className="flex items-center gap-3 rounded-md border border-line-overlay bg-control px-4 py-3 text-sm text-fg-secondary">
              <Icon icon={Notification03Icon} size={20} />
              {asset.deleted
                ? 'This asset is marked as deleted — actions are unavailable until it reappears in a sync.'
                : 'All actions are currently unavailable for this asset'}
            </div>
          )}
          <div className="flex gap-3">
            <Button size="lg" className="flex-1" rightIcon={<Icon icon={LinkSquare02Icon} size={20} />} onClick={() => navigate(withFlags(`/discover/assets/${asset.id}`))}>
              View details
            </Button>
            <Anchored
              align="end"
              trigger={({ open, toggle, ref }) => (
                <span ref={ref} className="flex">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-[126px] border-line-brand"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  disabled={unavailable}
                  onClick={toggle}
                  rightIcon={<Icon icon={ArrowDown01Icon} size={20} />}
                >
                  Actions
                </Button>
                </span>
              )}
            >
              {({ close }) => (
                <AssetActionsMenu
                  onAction={(a) => {
                    close()
                    onAction(a, asset)
                  }}
                />
              )}
            </Anchored>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-10 -mx-5 mt-4 bg-page">
        <Tabs variant="line" label="Asset sections" items={assetTabs} value={tab} onChange={onTab} className="[&>button]:flex-1 [&>button]:justify-center" />
      </div>

      <div className="pt-4">
        {q.status === 'loading' && <PanelSkeleton />}
        {q.status === 'error' && (
          <div className="flex flex-col items-center gap-4 px-10 py-16 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-error-bg text-error">
              <Icon icon={Alert02Icon} size={24} />
            </span>
            <h3 className="text-base font-medium">Couldn’t load {asset?.hostname ?? 'this asset'}</h3>
            <p className="max-w-[380px] text-sm text-fg-muted">{q.error.message}</p>
            <Button variant="secondary" leftIcon={<Icon icon={RefreshIcon} size={18} />} onClick={q.refetch}>
              Retry
            </Button>
          </div>
        )}
        {full && (
          <div key={tab} className="animate-fade flex flex-col gap-4">
            {tab === 'details' && <DetailsTab asset={full} update={update} readOnly={full.deleted} />}
            {tab === 'insights' && <InsightsTab asset={full} />}
            {tab === 'coverage' && <CoverageTab asset={full} />}
          </div>
        )}
      </div>
    </SidePanel>
  )
}

function MonitorStatus({ asset }: { asset: Asset }) {
  const tone = asset.deleted ? 'red' : 'yellow'
  return (
    <span
      className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-sm font-medium"
      style={{ color: `var(--tone-${tone}-fg)`, borderColor: `var(--tone-${tone}-border)`, background: `var(--tone-${tone}-bg)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} aria-hidden />
      {asset.deleted ? 'Deleted' : asset.status}
    </span>
  )
}

function PanelSkeleton() {
  return (
    <div className="flex flex-col gap-3 py-2" aria-busy aria-label="Loading asset">
      <span className="skeleton h-3 w-12 rounded-sm" />
      <span className="skeleton h-3 w-full rounded-sm" />
      <span className="skeleton h-3 w-full rounded-sm" />
      <span className="skeleton h-3 w-24 rounded-sm" />
      <span className="skeleton mt-3 h-3 w-12 rounded-sm" />
      <span className="skeleton h-3 w-24 rounded-sm" />
      <span className="skeleton mt-3 h-3 w-12 rounded-sm" />
      <span className="skeleton h-3 w-24 rounded-sm" />
      <span className="skeleton mt-3 h-3 w-12 rounded-sm" />
      <span className="skeleton h-6 w-[68px] rounded-md" />
    </div>
  )
}

function DetailsTab({ asset, update, readOnly }: { asset: Asset; update: UpdateFn; readOnly?: boolean }) {
  return (
    <>
      <Section title="Identification">
        <Row label="Asset type" action={readOnly ? undefined : <TypeEdit asset={asset} update={update} />}>
          {asset.type}
        </Row>
        <Row label="Asset OS">{asset.osName}</Row>
        <Row label="OS Variant">{asset.os}</Row>
        <Row label="Department" action={readOnly ? undefined : <DepartmentEdit asset={asset} update={update} />}>
          {asset.department ?? <span className="text-fg-muted">Not set</span>}
        </Row>
        <Row label="Organization">{asset.organization}</Row>
        <Row label="Criticality">
          <SeverityBadge level={asset.criticality} />
        </Row>
        <Row label={`Users (${asset.users.length})`}>
          <UsersPager users={asset.users} />
        </Row>
        <Row label="Tags">
          {readOnly ? asset.tags.join(', ') || '—' : <TagsEditor asset={asset} update={update} />}
        </Row>
      </Section>
      <Section title="Network">
        <Row label="Private IP(s)">
          {asset.privateIps.join(' - ')}
          <CopyButton value={asset.privateIps.join(', ')} label="Private IP" />
        </Row>
        <Row label="Public IP">
          {asset.publicIp ?? <span className="text-fg-muted">None</span>}
          {asset.publicIp && <CopyButton value={asset.publicIp} label="Public IP" />}
        </Row>
        <Row label="MAC Address">
          {asset.mac.toLowerCase()}
          <CopyButton value={asset.mac} label="MAC address" />
        </Row>
      </Section>
    </>
  )
}

function InsightsTab({ asset }: { asset: Asset }) {
  return (
    <>
      <Section title="Timeline">
        <Row label="First Seen">
          <DateValue iso={asset.firstSeen} />
        </Row>
        <Row label="Last Seen">
          <DateValue iso={asset.lastSeen} />
        </Row>
        <Row label="Last Login">
          <DateValue iso={asset.lastLogin} />
        </Row>
        <Row label="Last Seen User">{asset.lastSeenUser ?? <span className="text-fg-muted">—</span>}</Row>
      </Section>
      <Section title="Threat Intelligence">
        <Row label="Assoc. Vulnerabilities">
          <VulnLink asset={asset} />
        </Row>
        <Row label="Related Threats">
          <ThreatsLink asset={asset} />
        </Row>
        <Row label="Last Vuln Scan">
          <DateValue iso={asset.lastVulnScan} />
        </Row>
      </Section>
    </>
  )
}

function CoverageTab({ asset }: { asset: Asset }) {
  const cov = coverageOf(asset)
  return (
    <>
      <SecurityCoverage enabled={cov.enabled} total={cov.total} level={cov.level} className="rounded-xl" />
      <Section title="Agents">
        <ul className="-my-4 flex flex-col">
          {asset.agents.map((g) => {
            const m = capabilityMeta[g.capability]
            const on = g.status === 'enabled'
            return (
              <li key={g.capability} className={cn('flex items-center gap-4 py-4', 'border-b border-line last:border-0')}>
                <span className="flex flex-1 flex-col gap-1">
                  <span className="text-sm font-medium">{m.panelLabel}</span>
                  <span className="text-xs text-fg-muted">
                    {m.source}
                    {on && g.version ? ` - v${g.version}` : ''}
                  </span>
                </span>
                {on && <span className="text-xs text-fg-muted">Last seen: {timeAgo(g.lastSeen)}</span>}
                <AgentStatusBadge enabled={on} />
              </li>
            )
          })}
        </ul>
      </Section>
    </>
  )
}
