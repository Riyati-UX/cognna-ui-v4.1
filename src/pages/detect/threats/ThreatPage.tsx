import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertCircleIcon, RefreshIcon, SearchRemoveIcon } from '@hugeicons/core-free-icons'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Tabs } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { ProcessTree } from '@/patterns/detect/ProcessTree'
import { ThreatDialogs, useMoreAction, type ThreatDialog } from '@/patterns/detect/ThreatActions'
import { AiSummarySection, AiTriageStart, AlertDetails, EmptyBlock, FalsePositiveBanner, HighlightedFields, MitreSection, ThreatOverviewSection } from '@/patterns/detect/ThreatSections'
import { ThreatSummary } from '@/patterns/detect/ThreatSummary'
import { TriageReport } from '@/patterns/detect/TriageReport'
import { threatLink } from '@/patterns/detect/meta'

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'alert-details', label: 'Alert Details' },
  { id: 'ai-investigation', label: 'AI Investigation' },
  { id: 'process-tree', label: 'Process Tree' },
] as const
type TabId = (typeof tabs)[number]['id']

/**
 * Figma: "Detect- Signle Threat" (301:81777) — "Pattern / Detect / Threat page" (422:226458):
 * [1] Overview (329:962) · [1.1] Without MITRE / Threat Intelligence (329:2528) · [1.2] AI summary
 * generated (329:3859) · [1.3] Marked as false positive (329:5343) · [1.4] Loading (329:6659) ·
 * [2] AI Investigation · Start (329:7659) · [2.7] AI Investigation report (422:243450) ·
 * [3] Alert details (329:17142) · [3.1] TI (329:18347) · [3.2] No results (329:19106) ·
 * Actions menu [4] / [4.1] / Tags [4.2] · Process Tree (424:257957) + copy toasts (447:178).
 *
 * URL: /detect/threats/:id[/alert-details|/ai-investigation|/process-tree]
 * Flags: ?state=loading|error · ?save=error · ?ai=error (Summarize) · ?triage=error · ?process=error · ?copy=error
 * Try THR-1001 (triaged, MITRE), THR-1002 (false positive), THR-1003 (Threat Intelligence), THR-1004 (not triaged).
 */
export function ThreatPage() {
  const { id = '', tab = 'overview' } = useParams()
  const navigate = useNavigate()
  const fn = useCallback(() => api.threats.get(id), [id])
  const q = useMockQuery(fn)
  const [threat, setThreat] = useState<Threat | null>(null)
  const [dialog, setDialog] = useState<ThreatDialog | null>(null)
  const onAction = useMoreAction(setDialog)
  useEffect(() => setThreat(q.data ?? null), [q.data])
  const home = moduleById('home')
  const active = (tabs.some((t) => t.id === tab) ? tab : 'overview') as TabId
  const go = (t: TabId) => navigate(threatLink(id, t === 'overview' ? undefined : t))

  const crumbs = [{ label: home.label, to: withFlags(home.to) }, { label: 'Detect', to: withFlags('/detect') }, { label: 'Threat Detections', to: withFlags('/detect/threats') }, { label: 'Threat details' }]
  // Figma shows "Home › … › Threat details": Breadcrumb collapses > 4 levels.
  crumbs.splice(2, 0, { label: id, to: threatLink(id) })

  if (q.status === 'error')
    return (
      <div className="flex flex-col gap-[30px]">
        <Breadcrumb items={crumbs} />
        <div className="rounded-2xl border border-line-brand bg-alpha-50">
          <EmptyBlock icon={AlertCircleIcon} title="We couldn’t load this threat" body={q.error.message} action={<Button variant="secondary" size="sm" onClick={q.refetch} leftIcon={<Icon icon={RefreshIcon} size={16} />}>Retry</Button>} />
        </div>
      </div>
    )
  if (q.status === 'success' && !q.data)
    return (
      <div className="flex flex-col gap-[30px]">
        <Breadcrumb items={crumbs} />
        <div className="rounded-2xl border border-line-brand bg-alpha-50">
          <EmptyBlock icon={SearchRemoveIcon} title={`Threat ${id} was not found`} body="It may have been deleted or merged into another threat." action={<Button size="sm" onClick={() => navigate(withFlags('/detect/threats'))}>Back to Threat detections</Button>} />
        </div>
      </div>
    )
  if (q.status === 'loading' || !threat) return <ThreatPageSkeleton crumbs={crumbs} />

  const ti = threat.detectionType === 'Cognna Threat Intelligence'
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={crumbs} />
      <div className="flex flex-col gap-6">
        <ThreatSummary threat={threat} onChanged={setThreat} onAction={(a) => onAction(threat, a)} onViewInvestigation={() => go('ai-investigation')} />
        <Tabs items={[...tabs]} value={active} onChange={go} label="Threat details" />
        <div key={active} className="animate-fade flex flex-col gap-6">
          {active === 'overview' && (
            <>
              {threat.falsePositive && <FalsePositiveBanner threat={threat} onEdit={() => setDialog({ kind: 'fp-update', threat })} />}
              <AiSummarySection threat={threat} onChanged={setThreat} />
              <ThreatOverviewSection threat={threat} />
              {ti || threat.mitre.length === 0 ? (
                <HighlightedFields threat={threat} />
              ) : (
                <div className="grid grid-cols-2 items-start gap-[30px]">
                  <HighlightedFields threat={threat} />
                  <MitreSection threat={threat} />
                </div>
              )}
            </>
          )}
          {active === 'alert-details' && <AlertDetails threat={threat} />}
          {active === 'ai-investigation' &&
            (threat.ai ? (
              <TriageReport threat={threat} onChanged={setThreat} onFeedbackDown={() => setDialog({ kind: 'verdict-feedback', threat })} onOverride={() => setDialog({ kind: 'override', threat })} />
            ) : (
              <AiTriageStart threat={threat} onDone={setThreat} />
            ))}
          {active === 'process-tree' && <ProcessTree chain={threat.process} host={threat.host} />}
        </div>
      </div>
      <ThreatDialogs dialog={dialog} setDialog={setDialog} onClose={() => setDialog(null)} onChanged={setThreat} onDeleted={() => navigate(withFlags('/detect/threats'))} />
    </div>
  )
}

/** Figma: "[1.4] Threat details · State=Loading" (329:6659). */
function ThreatPageSkeleton({ crumbs }: { crumbs: { label: string; to?: string }[] }) {
  return (
    <div className="flex flex-col gap-[30px]" role="status" aria-label="Loading threat">
      <Breadcrumb items={crumbs} />
      <div className="flex flex-col gap-4 rounded-[20px] border border-line-brand p-6">
        <span className="skeleton h-5 w-96" />
        <div className="flex gap-2">{[90, 70, 200, 80].map((w, i) => <span key={i} className="skeleton h-8" style={{ width: w }} />)}</div>
        <div className="flex gap-16 border-t border-line pt-4">{[100, 140, 220, 200, 120].map((w, i) => <span key={i} className="skeleton h-3" style={{ width: w }} />)}</div>
      </div>
      <div className="flex gap-2">{[115, 135, 158, 136].map((w, i) => <span key={i} className="skeleton h-[52px] rounded-lg" style={{ width: w }} />)}</div>
      {[160, 140].map((h, i) => (
        <div key={i} className="rounded-2xl border border-line-brand p-4" style={{ height: h }}>
          <span className="skeleton block h-4 w-32" />
          <span className="skeleton mt-8 block h-3 w-2/3" />
          <span className="skeleton mt-3 block h-3 w-1/2" />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-[30px]">
        {[0, 1].map((i) => (
          <div key={i} className="flex h-[420px] flex-col gap-5 rounded-2xl border border-line-brand p-4">
            <span className="skeleton h-4 w-40" />
            {Array.from({ length: 8 }, (_, j) => <span key={j} className="skeleton h-3" style={{ width: `${50 + ((j * 13) % 40)}%` }} />)}
          </div>
        ))}
      </div>
    </div>
  )
}
