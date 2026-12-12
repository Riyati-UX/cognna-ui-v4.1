import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { ruleTypes, type HitDetection, type HuntResult, type RuleType } from '@/mocks/investigate/huntResults'
import { HitDetectionsTable } from '@/patterns/hunt-results/HitDetectionsTable'
import { HitDetectionPanel, HuntResultHeader, HuntResultsSummary, Section } from '@/patterns/hunt-results/HuntDetails'
import { useReportDownload } from '@/patterns/hunt-results/HuntResultActions'
import { ScannedAssetsTable } from '@/patterns/hunt-results/ScannedAssetsTable'

/** Skeleton for the header + sections while the result loads ([1.1]). */
function DetailsSkeleton() {
  return (
    <div className="flex flex-col gap-[30px]" aria-busy="true" aria-label="Loading hunt result">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-3">
          <div className="skeleton h-10 w-[420px] rounded-md" />
          <div className="skeleton h-4 w-[620px] rounded-sm" />
          <div className="skeleton h-7 w-24 rounded-md" />
        </div>
        <div className="skeleton h-12 w-60 rounded-md" />
      </div>
      <div className="skeleton h-[131px] rounded-xl" />
    </div>
  )
}

/**
 * Figma: Investigate / Hunt results details (1:15509) — one page, five statuses:
 * Finished with error(s) [1] · Finished [2] · Failed [3] · In progress [4] · Canceled [5]; Loading [1.1];
 * Download Hunt Report toasts [6] [6.1] [6.2]; Export as [7]. Flags: see routes.tsx.
 */
export function HuntResultDetailsPage() {
  const { id = '', rule } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const mod = moduleById('investigate')
  const load = useCallback(() => api.huntResults.get(id), [id])
  const q = useMockQuery<HuntResult | null>(load)
  const { download, busyId } = useReportDownload()
  const r = q.data ?? undefined

  const tab: RuleType = (ruleTypes.find((t) => t.toLowerCase() === rule) ?? 'FILENAME') as RuleType
  const setTab = (t: RuleType) => navigate(withFlags(`/investigate/hunt-results/${id}/${t.toLowerCase()}`, ['state', 'detection']), { replace: true })

  const counts = useMemo(() => Object.fromEntries(ruleTypes.map((t) => [t, r?.detections.filter((d) => d.ruleType === t).length ?? 0])), [r])
  const running = r?.status === 'In progress'
  const detections = useMemo(() => (running ? [] : r?.detections.filter((d) => d.ruleType === tab)), [r, tab, running])

  const detectionId = params.get('detection')
  const [panel, setPanel] = useState<HitDetection | null>(null)
  useEffect(() => {
    if (detectionId && r) setPanel(r.detections.find((d) => d.id === detectionId) ?? null)
  }, [detectionId, r])
  const closePanel = () => {
    setPanel(null)
    if (detectionId)
      setParams(
        (p) => {
          p.delete('detection')
          return p
        },
        { replace: true },
      )
  }

  const crumbs = [{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: 'Hunt results', to: withFlags('/investigate/hunt-results', ['state']) }]

  if (q.status === 'error' || (q.status === 'success' && !r)) {
    return (
      <div className="flex flex-col gap-[30px]">
        <Breadcrumb items={[...crumbs.slice(0, 2), { label: 'Hunt results', to: withFlags('/investigate/hunt-results', ['state']) }, { label: id }]} />
        <div className="rounded-[20px] border border-[var(--table-border)] bg-alpha-50">
          <TableEmptyState type="error" title={q.status === 'error' ? 'Couldn’t load this hunt result' : 'Hunt result not found'} body={q.error?.message ?? `${id} doesn’t exist or you don’t have access to it.`} onAction={q.refetch} />
          <div className="-mt-8 flex justify-center pb-10">
            <Link to={withFlags('/investigate/hunt-results', ['state'])}>
              <Button variant="secondary">Back to hunt results</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[...crumbs.slice(0, 2), { label: 'Hunt results' }]} />
      {!r ? (
        <DetailsSkeleton />
      ) : (
        <>
          <HuntResultHeader r={r} onDownload={() => download(r)} downloading={busyId === r.id} />
          <Section title="Hunt description">
            <p className="text-sm leading-5 text-fg">{r.description}</p>
          </Section>
        </>
      )}
      <ScannedAssetsTable rows={r?.assets} status={r ? 'success' : 'loading'} onRetry={q.refetch} />
      {r ? <HuntResultsSummary r={r} /> : <div className="skeleton h-[131px] rounded-xl" />}
      <Tabs
        variant="line"
        label="Rule type"
        value={tab}
        onChange={setTab}
        items={ruleTypes.map((t) => ({ id: t, label: t, badge: r && !running && counts[t] ? counts[t] : undefined }))}
      />
      <HitDetectionsTable key={tab} ruleType={tab} rows={detections} status={r ? 'success' : 'loading'} onRetry={q.refetch} onView={setPanel} selectable={!!r && !running} />
      {panel && <HitDetectionPanel d={panel} onClose={closePanel} />}
    </div>
  )
}
