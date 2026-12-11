import { useCallback, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown01Icon, Calendar04Icon, Download04Icon, FileNotFoundIcon, LinkCircleIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Popover } from '@/components/ui/Popover'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Compliance, Offer } from '@/mocks/settings/marketplace'
import { GapControlsTable, GapDashboard, GapDashboardSkeleton } from '@/patterns/marketplace/GapReport'
import { VaReport, VaReportSkeleton } from '@/patterns/marketplace/VaReport'

/**
 * /marketplace/offers/:id/report — the report of a completed service.
 *  - vulnerability-assessment → "[3.2]. Vulnerability Assessment (VA) · Report" (246:11242)
 *  - gap-assessment → "[3.4]. Gap Assessment · Report · Dashboard" (246:13522) and
 *    "[3.5]. … · Gap Assessment tab" (246:14639): ?tab=gap, ?framework=SAMA%20MVC, ?status=non
 * Flags: ?state=loading|error · ?export=error.
 */
export function OfferReportPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const fetchOffer = useCallback(() => api.marketplace.getOffer(id), [id])
  const { status, data, refetch } = useMockQuery(fetchOffer)

  if (status === 'loading')
    return (
      <>
        <Breadcrumb items={[{ label: 'Home' }, { label: 'MarketPlace' }, { label: 'Report' }]} />
        <VaReportSkeleton />
      </>
    )
  if (status === 'error')
    return (
      <>
        <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: 'MarketPlace', to: withFlags('/marketplace') }, { label: 'Report' }]} />
        <ReportError onRetry={refetch} />
      </>
    )
  if (!data || data.status !== 'completed' || !data.report)
    return (
      <>
        <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: 'MarketPlace', to: withFlags('/marketplace') }, { label: 'Report' }]} />
        <StateMessage
          icon={FileNotFoundIcon}
          title="This report isn’t available yet"
          body="Reports open here once the service is completed. Check the offer for its current status."
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate(withFlags('/marketplace'))}>
              Back to Marketplace
            </Button>
          }
        />
      </>
    )
  return data.report === 'va' ? <VaReportView offer={data} /> : <GapReportView offer={data} />
}

function ReportError({ onRetry }: { onRetry: () => void }) {
  return (
    <NotificationBanner tone="error" title="Couldn’t load this report" className="animate-fade">
      <p>The report service didn’t respond. Retry, or come back in a few minutes.</p>
      <Button size="sm" className="mt-2" onClick={onRetry}>
        Retry
      </Button>
    </NotificationBanner>
  )
}

function useExport(offer: Offer) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (label: string) => {
    setBusy(true)
    try {
      await api.marketplace.exportReport(offer.id, label)
      toast({ tone: 'success', title: 'Export ready', body: `${label} of ${offer.name} was downloaded.` })
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t export the report', body: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

/* ---------- VA report ---------- */
function VaReportView({ offer }: { offer: Offer }) {
  const [version, setVersion] = useState('3.1')
  const fetch = useCallback(() => api.marketplace.getVaReport(offer.id, version), [offer.id, version])
  const { status, data, refetch } = useMockQuery(fetch)
  const versions = data?.versions ?? ['3.1', '3.0', '2.4']

  return (
    <>
      <div className="flex items-center justify-between gap-6">
        <Breadcrumb
          items={[
            { label: 'Home', to: withFlags('/') },
            { label: 'MarketPlace', to: withFlags('/marketplace') },
            { label: `VAPT ( v ${version})` },
          ]}
        />
        {/* Figma: report meta container (404:297062) — Last update · Export version ▾ */}
        <div className="flex h-[70px] items-center gap-4 rounded-2xl border border-line-brand bg-alpha-50 px-4">
          <span className="flex items-center gap-2 text-sm">
            <Icon icon={Calendar04Icon} size={20} />
            Last update:{' '}
            {data ? <span className="text-[var(--text-link)]">{data.lastUpdate}</span> : <span className="skeleton inline-block h-3 w-20" />}
          </span>
          <span aria-hidden className="h-8 w-px bg-line" />
          <Popover
            align="end"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
                className={cn('flex h-8 items-center gap-2 rounded-md px-3 text-sm hover:bg-control-hover', open && 'bg-control-hover')}
              >
                <Icon icon={LinkCircleIcon} size={20} />
                Export version: <span className="text-[var(--text-link)]">{version}</span>
                <Icon icon={ArrowDown01Icon} size={14} className={cn('transition-transform', open && 'rotate-180')} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={220} label="Report version" className="animate-pop origin-top-right">
                {versions.map((v, i) => (
                  <DropListItem
                    key={v}
                    label={`Version ${v}${i === 0 ? ' (latest)' : ''}`}
                    active={v === version}
                    trailing={v === version ? <Icon icon={Tick02Icon} size={16} /> : undefined}
                    onSelect={() => {
                      close()
                      setVersion(v)
                    }}
                  />
                ))}
              </DropListPanel>
            )}
          </Popover>
        </div>
      </div>
      {status === 'loading' && <VaReportSkeleton />}
      {status === 'error' && <ReportError onRetry={refetch} />}
      {status === 'success' && <VaReport key={version} report={data} />}
    </>
  )
}

/* ---------- Gap Assessment report ---------- */
const gapTabs = [
  { id: 'dashboard' as const, label: 'Dashboard' },
  { id: 'gap' as const, label: 'Gap Assessment' },
]

function GapReportView({ offer }: { offer: Offer }) {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'gap' ? 'gap' : 'dashboard'
  const fetch = useCallback(() => api.marketplace.getGapReport(offer.id), [offer.id])
  const { status, data, refetch } = useMockQuery(fetch)
  const exp = useExport(offer)

  const go = (t: 'dashboard' | 'gap', f?: { framework?: string; status?: Compliance }) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.delete('framework')
      n.delete('status')
      if (t === 'gap') n.set('tab', 'gap')
      else n.delete('tab')
      if (f?.framework) n.set('framework', f.framework)
      if (f?.status) n.set('status', f.status)
      return n
    })

  const initialFilters: Record<string, string[]> = {}
  if (params.get('framework')) initialFilters.framework = [params.get('framework')!]
  if (params.get('status')) initialFilters.status = [params.get('status')!]

  return (
    <>
      <PageHeader
        breadcrumb={[
          { label: 'Home', to: withFlags('/') },
          { label: 'MarketPlace', to: withFlags('/marketplace') },
          { label: 'Gap Assessment report' },
        ]}
        title="Gap Assessment report"
        description={data?.description ?? `Compliance assessment, completed on ${offer.completedOn}.`}
        actions={
          <Popover
            align="end"
            trigger={({ open, toggle }) => (
              <Button
                variant="secondary"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
                loading={exp.busy}
                disabled={status !== 'success'}
                className="border-[var(--tone-blue-solid)]! bg-transparent"
                leftIcon={<Icon icon={Download04Icon} size={20} />}
                rightIcon={<Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />}
              >
                Export PDF
              </Button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={220} label="Export PDF" className="animate-pop origin-top-right">
                {['Full report (PDF)', 'Executive summary (PDF)'].map((l) => (
                  <DropListItem
                    key={l}
                    label={l}
                    onSelect={() => {
                      close()
                      exp.run(l)
                    }}
                  />
                ))}
              </DropListPanel>
            )}
          </Popover>
        }
      />
      <div className="flex flex-col gap-6">
        <Tabs variant="line" label="Report sections" items={gapTabs} value={tab} onChange={(t) => go(t)} className="[&>button]:h-[52px] [&>button]:px-6" />
        <p className="text-sm text-fg-secondary">
          {data ? `Last updated ${data.updated} · ${data.version}` : <span className="skeleton inline-block h-3 w-56" />}
        </p>
      </div>
      {status === 'error' && <ReportError onRetry={refetch} />}
      {tab === 'dashboard' && status === 'loading' && <GapDashboardSkeleton />}
      {tab === 'dashboard' && status === 'success' && <GapDashboard report={data} onViewControls={(f) => go('gap', f)} />}
      {tab === 'gap' && status !== 'error' && (
        <GapControlsTable
          key={JSON.stringify(initialFilters)}
          status={status}
          controls={data?.controls}
          onRetry={refetch}
          initialFilters={initialFilters}
          onExport={(f) => exp.run(`Gap assessment (${f})`)}
        />
      )}
    </>
  )
}
