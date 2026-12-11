/**
 * Settings › Plan and Billing (client + MSSP — MSSPs see their own organization's plan).
 *
 * Routes
 *   /settings/billing            Consumptions tab
 *   /settings/billing/add-ons    Add-ons tab
 *   /settings/billing/info       Billing Info tab
 *   /settings/billing/compare    Compare Plans (crumb "Compare Plans")
 *   /settings/billing/emails     Upgrade Request email preview
 *
 * URL flags (mock api.billing, see src/mocks/settings/billing.ts):
 *   ?state=loading|empty|error   every query · ?delay=ms
 *   ?plan=starter|business|advanced|enterprise   current plan (default advanced)
 *   ?sub=trial|cancelled|expired                 Free Trial / Cancelled / Expired summary + banner
 *   ?pending=1        upgrade requested: "Upgrade requested" button, info banner, Compare cards locked
 *   ?viewonly=1       non-Administrator: view-only banner, no Change Plan / Request / Edit
 *   ?addons=requested|active|almost|limit|adjusting|adjusted   add-on rows
 *   ?features=1       All features panel open
 *   ?edit=1           Billing Info edit form · ?errors=1 with validation shown
 *   ?submit=error     add-on / adjust request fails · ?change=error plan change fails · ?save=error save fails
 *   ?modal=addon|adjust|adjust-custom|trial-expired|user-limit|edit-feature|discard
 *     (edit-feature = MSSP "Edit the feature value" — normally opened from View Organization)
 */
import { useCallback, useEffect, useState } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Notification01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { param } from '@/mocks/respond'
import { currentRole } from '@/mocks/session'
import { allFeatures, planDefs, planOrder, type Addon, type BillingInfo, type PlanId } from '@/mocks/settings/billingData'
import { AddonItem } from '@/patterns/billing/AddonItem'
import {
  AdjustVolumeModal,
  DiscardChangesModal,
  EditFeatureValueModal,
  FreeTrialExpiredModal,
  RequestAddonModal,
  UserLimitModal,
} from '@/patterns/billing/BillingModals'
import { BillingInfoForm, BillingInfoSkeleton, BillingInfoView } from '@/patterns/billing/BillingInfo'
import { CompareTable, PlanCard, PlanCardSkeleton, type PlanCardState } from '@/patterns/billing/ComparePlans'
import { AllFeaturesPanel, PlanSummary } from '@/patterns/billing/PlanSummary'
import { UsageBar, UsageItem, UsageItemSkeleton } from '@/patterns/billing/UsageItem'
import { UpgradeRequestEmail } from '@/patterns/billing/emails/UpgradeRequestEmail'
import { useSettingsCrumbs } from '../settingsCrumbs'

type TabId = 'consumptions' | 'add-ons' | 'info'

export function BillingRoutes() {
  return (
    <Routes>
      <Route path="compare" element={<ComparePage />} />
      <Route path="emails" element={<BillingEmailsPage />} />
      <Route path="*" element={<BillingHome />} />
    </Routes>
  )
}

const overviewFn = () => api.billing.overview()

function useOverview() {
  return useMockQuery(overviewFn)
}

/** Figma: "Plan & Billing" (123:4746) — summary, pill tabs, tab content. */
function BillingHome() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const ov = useOverview()
  const [expanded, setExpanded] = useState(!!param('features'))
  const [modal, setModal] = useState(param('modal'))
  const plan = planDefs[api.billing.currentPlan()]
  const status = api.billing.currentStatus()
  const viewOnly = !!param('viewonly')
  const tab: TabId = pathname.endsWith('/add-ons') ? 'add-ons' : pathname.endsWith('/info') ? 'info' : 'consumptions'
  const toCompare = () => navigate(`/settings/billing/compare${search}`)
  const pending = ov.data?.pending
  const date = ov.data?.date ?? '…'

  return (
    <div className="flex flex-col gap-4">
      <PlanSummary
        plan={plan}
        status={status}
        date={date}
        expanded={expanded}
        onToggle={() => setExpanded((e) => !e)}
        onChangePlan={toCompare}
        pending={!!pending}
        canChange={!viewOnly}
      />
      {expanded && <AllFeaturesPanel groups={allFeatures(plan.id)} />}
      <Tabs<TabId>
        label="Plan and Billing"
        items={[
          { id: 'consumptions', label: 'Consumptions' },
          { id: 'add-ons', label: 'Add-ons' },
          { id: 'info', label: 'Billing Info' },
        ]}
        value={tab}
        onChange={(t) => navigate(`/settings/billing${t === 'consumptions' ? '' : `/${t}`}${search}`)}
      />
      {viewOnly && (
        <NotificationBanner
          tone="info"
          title="You can view this plan, but only Administrators can change it"
          icon={<Icon icon={Notification01Icon} size={20} className="shrink-0 text-fg-secondary" />}
          className="border-line-strong bg-control"
        >
          Ask an Administrator in your organization to change the plan, request add-ons or edit billing information.
        </NotificationBanner>
      )}
      {pending && (
        <NotificationBanner tone="info" title={`Upgrade to ${planDefs[pending.to].name} requested on ${pending.on}`}>
          A COGNNA representative will contact you shortly. You can send another request once this one is handled.
        </NotificationBanner>
      )}
      {!pending && status === 'trial' && (
        <NotificationBanner tone="info" title={`Your free trial ends on ${date}`} action={!viewOnly && <Button size="sm" onClick={toCompare}>Choose a plan</Button>}>
          Choose a plan before then to keep your data, detections and integrations running.
        </NotificationBanner>
      )}
      {status === 'cancelled' && (
        <NotificationBanner tone="warning" title={`Your subscription is cancelled — access until ${date}`} action={!viewOnly && <Button size="sm" onClick={toCompare}>Renew plan</Button>}>
          After that date, monitoring stops and your users can’t sign in. Renew to keep your current settings.
        </NotificationBanner>
      )}
      {status === 'expired' && (
        <NotificationBanner tone="error" title={`Your plan expired on ${date}`} action={!viewOnly && <Button size="sm" onClick={toCompare}>Renew plan</Button>}>
          Monitoring is paused. Contact support@cognna.com or renew your plan to restore access.
        </NotificationBanner>
      )}
      <Routes>
        <Route path="add-ons" element={<AddonsTab canEdit={!viewOnly} initialModal={modal} />} />
        <Route path="info" element={<InfoTab canEdit={!viewOnly} />} />
        <Route path="*" element={<ConsumptionsTab q={ov} />} />
      </Routes>
      {modal === 'trial-expired' && <FreeTrialExpiredModal onClose={() => setModal(null)} />}
      {modal === 'user-limit' && <UserLimitModal onClose={() => setModal(null)} onUpgrade={toCompare} />}
      {modal === 'discard' && <DiscardChangesModal onKeep={() => setModal(null)} onDiscard={() => setModal(null)} />}
      {modal === 'edit-feature' && currentRole() === 'mssp' && <EditFeatureDemo onClose={() => setModal(null)} />}
    </div>
  )
}

function ErrorState({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <NotificationBanner tone="error" title={`Couldn’t load ${what}`} action={<Button size="sm" variant="secondary" onClick={onRetry}>Retry</Button>}>
      Check your connection and try again.
    </NotificationBanner>
  )
}

function EmptyState({ title, children }: { title: string; children: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-line-brand bg-alpha-50 px-6 py-12 text-center">
      <p className="text-base font-medium">{title}</p>
      <p className="max-w-md text-sm text-fg-muted">{children}</p>
    </div>
  )
}

/** Figma: "Plan & Billing · Consumptions" (123:4747) and almost-limit / limit states (bs1). */
function ConsumptionsTab({ q }: { q: ReturnType<typeof useOverview> }) {
  if (q.status === 'loading')
    return (
      <div className="flex flex-col gap-4" aria-busy aria-label="Loading consumptions">
        {[0, 1, 2, 3].map((i) => (
          <UsageItemSkeleton key={i} />
        ))}
      </div>
    )
  if (q.status === 'error') return <ErrorState what="consumptions" onRetry={q.refetch} />
  if (!q.data.consumptions.length)
    return <EmptyState title="No usage to show yet">Consumption appears here once your plan’s features start being used.</EmptyState>
  return (
    <div className="flex flex-col gap-4">
      {q.data.consumptions.map((c, i) => (
        <UsageItem key={c.id} title={c.title} description={c.description} index={i}>
          <UsageBar used={c.used} limit={c.limit} unit={c.unit} reserved={c.reserved} />
        </UsageItem>
      ))}
    </div>
  )
}

const addonsFn = () => api.billing.addons()

/** Figma: "Plan & Billing · Add-ons" (123:6610) + request / adjust flows. */
function AddonsTab({ canEdit, initialModal }: { canEdit: boolean; initialModal: string | null }) {
  const toast = useToast()
  const q = useMockQuery(addonsFn)
  const [list, setList] = useState<Addon[] | null>(null)
  const [overlay, setOverlay] = useState<{ kind: 'addon' | 'adjust'; id: string; custom?: boolean } | null>(() =>
    initialModal === 'addon' ? { kind: 'addon', id: 'va' } : initialModal?.startsWith('adjust') ? { kind: 'adjust', id: 'va', custom: initialModal === 'adjust-custom' } : null,
  )
  const rows = list ?? q.data ?? []
  const target = overlay && rows.find((a) => a.id === overlay.id)

  const fail = (title: string, e: unknown) => {
    toast({ tone: 'error', title, body: (e as Error).message })
    throw e
  }

  if (q.status === 'loading')
    return (
      <div className="flex flex-col gap-4" aria-busy aria-label="Loading add-ons">
        <UsageItemSkeleton />
        <UsageItemSkeleton />
      </div>
    )
  if (q.status === 'error') return <ErrorState what="add-ons" onRetry={q.refetch} />
  if (!rows.length) return <EmptyState title="No add-ons available for your plan">Add-ons for your plan will appear here when they become available.</EmptyState>

  return (
    <div className="flex flex-col gap-4">
      {rows.map((a, i) => (
        <AddonItem
          key={a.id}
          addon={a}
          index={i}
          canEdit={canEdit}
          onRequest={() => setOverlay({ kind: 'addon', id: a.id })}
          onAdjust={() => setOverlay({ kind: 'adjust', id: a.id })}
        />
      ))}
      {overlay?.kind === 'addon' && target && (
        <RequestAddonModal
          addon={target.title.replace(/ \(.*\)$/, '')}
          onClose={() => setOverlay(null)}
          onSubmit={async () => {
            try {
              setList(await api.billing.requestAddon(target.id))
              setOverlay(null)
              toast({ tone: 'success', title: 'Request has been sent successfully', body: `We’ll contact you shortly to activate ${target.title}.` })
            } catch (e) {
              fail('Request not sent', e)
            }
          }}
        />
      )}
      {overlay?.kind === 'adjust' && target && (
        <AdjustVolumeModal
          name={target.title.replace(/ \(.*\)$/, '')}
          unit={target.unit}
          initialCustom={overlay.custom ? 5 : undefined}
          onClose={() => setOverlay(null)}
          onSubmit={async (extra) => {
            try {
              setList(await api.billing.adjustVolume(target.id, extra))
              setOverlay(null)
              toast({ tone: 'success', title: 'Request has been sent successfully', body: `+${extra} ${target.unit} requested for ${target.title}.` })
            } catch (e) {
              fail('Request not sent', e)
            }
          }}
        />
      )}
    </div>
  )
}

const infoFn = () => api.billing.billingInfo()

/** Figma: "Plan & Billing · Billing Info" (123:6874) view / edit / validation / saving. */
function InfoTab({ canEdit }: { canEdit: boolean }) {
  const toast = useToast()
  const q = useMockQuery(infoFn)
  const [info, setInfo] = useState<BillingInfo | null>(null)
  const [editing, setEditing] = useState(!!param('edit') && canEdit)
  const data = info ?? q.data
  if (q.status === 'loading') return <BillingInfoSkeleton />
  if (q.status === 'error' || !data) return <ErrorState what="billing information" onRetry={q.refetch} />
  if (!data.firstName && !editing)
    return <EmptyState title="No billing information yet">{canEdit ? 'Add your billing details so invoices reach the right person.' : 'An Administrator hasn’t added billing details yet.'}</EmptyState>
  return editing ? (
    <BillingInfoForm
      initial={data}
      showErrors={!!param('errors')}
      onCancel={() => setEditing(false)}
      onSave={async (v) => {
        try {
          setInfo(await api.billing.saveBillingInfo(v))
          setEditing(false)
          toast({ tone: 'success', title: 'Billing information saved', body: 'New invoices will use these details.' })
        } catch (e) {
          toast({ tone: 'error', title: 'Changes not saved', body: (e as Error).message })
          throw e
        }
      }}
    />
  ) : (
    <BillingInfoView info={data} canEdit={canEdit} onEdit={() => setEditing(true)} />
  )
}

/** MSSP demo of "Edit the feature value" (lives in View Organization › Consumption). */
function EditFeatureDemo({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  return (
    <EditFeatureValueModal
      feature="Custom Detection Requests"
      current={param('value') ? Number(param('value')) : 8}
      capacity={20}
      onClose={onClose}
      onSave={async (n) => {
        try {
          await api.billing.setFeatureLimit('detections', n)
          onClose()
          toast({ tone: 'success', title: 'Feature value updated', body: `Custom Detection Requests limit is now ${n}.` })
        } catch (e) {
          toast({ tone: 'error', title: 'Feature value not saved', body: (e as Error).message })
          throw e
        }
      }}
    />
  )
}

/**
 * Figma: "Compare Plans" (123:6466), "· Request sent" (c-sent), "· Request failed" (c-fail).
 * Change Plan → busy → toast; the requested card shows Pending + Request Sent and the rest lock.
 */
function ComparePage() {
  useSettingsCrumbs([{ label: 'Compare Plans' }])
  const toast = useToast()
  const ov = useOverview()
  const [busy, setBusy] = useState<PlanId | null>(null)
  const [pending, setPending] = useState<PlanId | null>(null)
  const viewOnly = !!param('viewonly')
  useEffect(() => {
    if (ov.data?.pending) setPending(ov.data.pending.to)
  }, [ov.data])

  const change = useCallback(
    async (to: PlanId) => {
      setBusy(to)
      try {
        await api.billing.requestPlanChange(to)
        setPending(to)
        toast({ tone: 'success', title: 'Request has been sent successfully', body: `A COGNNA representative will contact you about ${planDefs[to].name}.` })
      } catch (e) {
        toast({ tone: 'error', title: 'Request not sent', body: `${(e as Error).message} Try again.` })
      } finally {
        setBusy(null)
      }
    },
    [toast],
  )

  const current = ov.data?.plan
  const stateOf = (p: PlanId): PlanCardState =>
    p === current ? 'current' : p === pending ? 'requested' : busy === p ? 'submitting' : busy || pending || viewOnly ? 'locked' : 'available'

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col items-center gap-3 pt-2 text-center">
        <h1 className="text-3xl font-bold">Plan &amp; Billings</h1>
        <p className="text-base text-fg-secondary">Manage your subscription and select the package that you need</p>
      </header>
      {viewOnly && (
        <NotificationBanner tone="info" title="Only Administrators can change the plan">
          You can compare plans, but ask an Administrator in your organization to request a change.
        </NotificationBanner>
      )}
      {ov.status === 'error' ? (
        <ErrorState what="plans" onRetry={ov.refetch} />
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {ov.status === 'loading'
            ? planOrder.map((p) => <PlanCardSkeleton key={p} />)
            : planOrder.map((p, i) => (
                <PlanCard key={p} plan={planDefs[p]} index={i} state={stateOf(p)} expires="25 Feb, 2027" onChange={() => void change(p)} />
              ))}
        </div>
      )}
      <CompareTable current={current} />
    </div>
  )
}

function BillingEmailsPage() {
  useSettingsCrumbs([{ label: 'Email previews' }])
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">Upgrade request email</h1>
      <p className="text-sm text-fg-muted">Sent to Cognna Customer Success when a client requests a plan change.</p>
      <UpgradeRequestEmail />
    </div>
  )
}
