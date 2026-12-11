import type { ReactNode } from 'react'
import { buildGapReport, buildVaReport, offersSeed, type Offer } from '@/mocks/settings/marketplace'
import { Catalog } from './Catalog'
import { ComplianceBadge } from './ComplianceBadge'
import { OfferCard, OfferCardSkeleton } from './OfferCard'
import { OfferDetails } from './OfferDetails'
import { SeverityCounts } from './SeverityCounts'
import { GapDashboard } from './GapReport'
import { VaReport } from './VaReport'

/** Pattern gallery for /patterns — every Marketplace pattern variant side by side. */
const noop = () => {}
const byId = (id: string) => offersSeed.find((o) => o.id === id)!
const as = (o: Offer, status: Offer['status']): Offer => ({ ...o, status, requestedBy: o.requestedBy ?? 'Ahmed S.', requestedOn: o.requestedOn ?? '12 Nov 2026' })

function V({ name, children, w }: { name: string; children: ReactNode; w?: number }) {
  return (
    <figure className="flex flex-col gap-2" style={{ width: w }}>
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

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

export function MarketplaceGallery() {
  const pt = byId('penetration-testing')
  const va = buildVaReport('vulnerability-assessment', '3.1')
  return (
    <div className="flex flex-col gap-6">
      <S title="Marketplace / Offer card" node="236:38870">
        <div className="grid grid-cols-4 gap-6">
          <V name="Available">
            <OfferCard offer={pt} onOpen={noop} />
          </V>
          <V name="Requested">
            <OfferCard offer={as(pt, 'requested')} onOpen={noop} />
          </V>
          <V name="Active">
            <OfferCard offer={byId('audit')} onOpen={noop} />
          </V>
          <V name="Completed">
            <OfferCard offer={byId('vulnerability-assessment')} onOpen={noop} />
          </V>
          <V name="Loading">
            <OfferCardSkeleton />
          </V>
        </div>
      </S>
      <S title="Marketplace / Catalog" node="242:192292">
        <V name="Category · Security Testing">
          <Catalog status="success" offers={offersSeed} category="testing" query="" onCategory={noop} onQuery={noop} onOpen={noop} />
        </V>
        <V name="No results">
          <Catalog status="success" offers={offersSeed} category="all" query="SIEM" onCategory={noop} onQuery={noop} onOpen={noop} />
        </V>
        <V name="Error">
          <Catalog status="error" category="all" query="" onCategory={noop} onQuery={noop} onOpen={noop} onRetry={noop} />
        </V>
      </S>
      <S title="Marketplace / Offer details" node="239:39976">
        <div className="flex flex-wrap gap-6">
          {(['available', 'requested', 'active', 'completed'] as const).map((s) => (
            <V key={s} name={s} w={750}>
              <div className="rounded-xl border border-line-brand bg-raised p-6">
                <OfferDetails offer={s === 'active' ? byId('audit') : s === 'completed' ? byId('vulnerability-assessment') : as(pt, s)} />
              </div>
            </V>
          ))}
        </div>
      </S>
      <S title="Marketplace / Severity counts" node="246:11242">
        <div className="flex w-[520px] rounded-2xl border border-line-brand">
          <SeverityCounts counts={va.severity} />
        </div>
        <div className="flex gap-2">
          {(['compliant', 'partial', 'non', 'na', 'not-assessed'] as const).map((c) => (
            <ComplianceBadge key={c} status={c} />
          ))}
        </div>
      </S>
      <S title="Marketplace / Offer report" node="246:11512 · 246:13792">
        <V name="VAPT">
          <VaReport report={va} />
        </V>
        <V name="Gap Assessment · Dashboard">
          <GapDashboard report={buildGapReport('gap-assessment')} onViewControls={noop} />
        </V>
      </S>
    </div>
  )
}
