import { useState, type ReactNode } from 'react'
import { addons, allFeatures, billingInfo, consumptionsFor, planDefs, planOrder } from '@/mocks/settings/billingData'
import { AddonItem } from './AddonItem'
import { RequestAddonModal } from './BillingModals'
import { BillingInfoSkeleton, BillingInfoView } from './BillingInfo'
import { CompareTable, PlanCard, PlanCardSkeleton, type PlanCardState } from './ComparePlans'
import { AllFeaturesPanel, PlanSummary } from './PlanSummary'
import { UsageBar, UsageItem, UsageItemSkeleton } from './UsageItem'
import { UpgradeRequestEmail } from './emails/UpgradeRequestEmail'

/** Pattern gallery for /patterns — Plan and Billing patterns and their variants. */
const noop = () => {}
const wait = () => new Promise<void>((r) => setTimeout(r, 900))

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

export function BillingGallery() {
  const [expanded, setExpanded] = useState(false)
  const [modal, setModal] = useState(false)
  const cardStates: PlanCardState[] = ['available', 'requested', 'current', 'locked']
  return (
    <div className="flex flex-col gap-6">
      <S title="Billing / Plan summary — Active · Free Trial · Cancelled · Expired · pending · view only" node="123:4747">
        <PlanSummary plan={planDefs.advanced} status="active" date="25 February, 2027" expanded={expanded} onToggle={() => setExpanded((e) => !e)} onChangePlan={noop} />
        {expanded && <AllFeaturesPanel groups={allFeatures('advanced')} />}
        <PlanSummary plan={planDefs.starter} status="trial" date="25 December, 2026" expanded={false} onToggle={noop} onChangePlan={noop} pending />
        <PlanSummary plan={planDefs.business} status="cancelled" date="25 February, 2027" expanded={false} onToggle={noop} onChangePlan={noop} />
        <PlanSummary plan={planDefs.business} status="expired" date="25 October, 2026" expanded={false} onToggle={noop} onChangePlan={noop} canChange={false} />
      </S>
      <S title="Billing / Usage bar — ok · ≥ 90 % · limit · reserved" node="123:4747">
        <div className="flex flex-wrap gap-10">
          <UsageBar used={220} limit={499} />
          <UsageBar used={9} limit={10} />
          <UsageBar used={12} limit={12} />
          <UsageBar used={8} limit={20} reserved={2} />
          <UsageBar used={9} limit={15} unit="hrs" reserved={2} />
        </div>
      </S>
      <S title="Billing / Usage item — consumptions, add-ons, skeleton" node="123:6610">
        {consumptionsFor('advanced').slice(0, 2).map((c, i) => (
          <UsageItem key={c.id} title={c.title} description={c.description} index={i}>
            <UsageBar used={c.used} limit={c.limit} reserved={c.reserved} unit={c.unit} />
          </UsageItem>
        ))}
        <AddonItem addon={addons[0]} index={0} canEdit onRequest={() => setModal(true)} onAdjust={noop} />
        <AddonItem addon={{ ...addons[1], state: 'requested' }} index={1} canEdit onRequest={noop} onAdjust={noop} />
        <AddonItem addon={{ ...addons[0], state: 'active', used: 275, limit: 300 }} index={2} canEdit onRequest={noop} onAdjust={noop} />
        <AddonItem addon={{ ...addons[1], state: 'active', used: 140, limit: 300, adjustPending: 100 }} index={3} canEdit onRequest={noop} onAdjust={noop} />
        <AddonItem addon={addons[0]} index={4} canEdit={false} onRequest={noop} onAdjust={noop} />
        <UsageItemSkeleton />
      </S>
      <S title="Billing / Add-on request modal" node="127:21697">
        <button type="button" className="self-start text-sm text-link underline" onClick={() => setModal(true)}>
          Open Request Add-on modal
        </button>
        {modal && <RequestAddonModal addon="Vulnerability Assessment" onClose={() => setModal(false)} onSubmit={async () => { await wait(); setModal(false) }} />}
      </S>
      <S title="Billing / Plan card — available · requested · current · locked · submitting · skeleton" node="123:6466">
        <div className="grid grid-cols-4 gap-4">
          {planOrder.map((p, i) => (
            <PlanCard key={p} plan={planDefs[p]} state={cardStates[i]} expires="25 Feb, 2027" onChange={noop} index={i} />
          ))}
          <PlanCard plan={planDefs.business} state="submitting" onChange={noop} />
          <PlanCardSkeleton />
        </div>
      </S>
      <S title="Billing / Compare plans" node="123:6466">
        <CompareTable current="advanced" />
      </S>
      <S title="Billing / Billing info — view · loading" node="123:6874">
        <BillingInfoView info={billingInfo} onEdit={noop} />
        <BillingInfoSkeleton />
      </S>
      <S title="Upgrade Request email" node="127:23178">
        <UpgradeRequestEmail />
      </S>
    </div>
  )
}
