import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { param } from '@/mocks/respond'
import type { CaseRecord } from '@/mocks/respond/cases'
import { CognnaAiPanel } from '@/patterns/home/CognnaAiPanel'
import { FalsePositiveBanner, useCaseActions, type CaseAction } from '@/patterns/cases/CaseDialogs'
import { useMenuHandler } from '@/patterns/cases/CaseDrawer'
import { CaseFields, CaseHeader, SystemNote, TagChips, TextBlock, ThreatChips } from '@/patterns/cases/CaseRecord'
import { CaseActivity, type CaseTab } from '@/patterns/cases/caseTabs'
import { ExecutiveSummary } from '@/patterns/cases/ExecutiveSummary'
import { caseHref } from '@/patterns/cases/caseMeta'

const tabs: { id: CaseTab; label: string; path: string }[] = [
  { id: 'comments', label: 'Comments', path: '' },
  { id: 'attachments', label: 'Attachments', path: '/attachments' },
  { id: 'timeline', label: 'Timeline', path: '/timeline' },
  { id: 'audit', label: 'Audit Trail', path: '/audit-trail' },
  { id: 'reasoning', label: 'Reasoning trail', path: '/reasoning-trail' },
]

/**
 * Figma: "Respond / Case details — DS v4" (367:28038): [1] Comments, [2] Attachments, [3] Timeline,
 * [4] Audit trail, [5] Closed · False positive, [18] Reasoning trail; states [1.1] [2.1] [3.1] [4.1] [4.2];
 * overlays [6]–[17.5] (Actions, Status, Executive summary, comments & files, edit, hold, close, delete,
 * tags / threats / assignee, watchers, Export as PDF with Cognna AI).
 */
export function CaseDetailsPage({ tab }: { tab: CaseTab }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const fetch = useCallback(() => api.cases.get(id), [id])
  const q = useMockQuery(fetch)
  const [c, setC] = useState<CaseRecord | null>(null)
  useEffect(() => {
    if (q.status === 'success') setC(q.data)
  }, [q.status, q.data])
  const back = useCallback(() => navigate(withFlags('/respond/cases', ['state', 'tabState', 'panel', 'action', 'ai'])), [navigate])
  const actions = useCaseActions({ onChanged: setC, onDeleted: back })

  /* Export as PDF with Cognna AI [17]–[17.5] */
  const [ai, setAi] = useState<{ q: string; n: number } | null>(null)
  const exportPdf = useCallback(
    (x: CaseRecord) => {
      setAi((a) => ({ q: `Export the case summary of ${x.id} as a PDF`, n: (a?.n ?? 0) + 1 }))
      toast({ tone: 'info', title: 'Exporting case as PDF…', body: `${x.id} will download when it’s ready.` })
      api.cases
        .exportPdf()
        .then(() =>
          toast({ tone: 'success', title: 'Your case summary is ready for download!', action: { label: 'Download Now', onClick: () => toast({ tone: 'success', title: 'Download started', body: `${x.id}-summary.pdf is in your downloads.` }) } }),
        )
        .catch((e: Error) => toast({ tone: 'error', title: 'Failed to generate case summary PDF', body: `Please try again! ${e.message}` }))
    },
    [toast],
  )
  const tabsRef = useRef<HTMLDivElement>(null)
  const handle = useMenuHandler(actions.run, {
    onExportPdf: exportPdf,
    onTimeline: (x) => (navigate(caseHref(`/respond/cases/${x.id}/timeline`)), setTimeout(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)),
  })
  // Deep links to a tab path (/attachments, /timeline …) land on the tab, not the top of the record.
  const scrolled = useRef(false)
  const loaded = !!c
  useEffect(() => {
    if (!loaded || scrolled.current) return
    scrolled.current = true
    if (tab !== 'comments') requestAnimationFrame(() => tabsRef.current?.scrollIntoView())
  }, [loaded, tab])

  // ?action=<CaseAction> opens a modal from a link; ?ai=export opens the Cognna AI export.
  const opened = useRef(false)
  useEffect(() => {
    if (!c || opened.current) return
    opened.current = true
    const a = param('action') as CaseAction | null
    if (a) actions.run(a, c)
    if (param('ai') === 'export') exportPdf(c)
  }, [c, actions, exportPdf])

  const mod = moduleById('respond')
  const crumbs = useMemo(
    () => [
      { label: 'Home', to: withFlags('/', ['state', 'tabState', 'panel', 'action', 'ai']) },
      { label: mod.label, to: withFlags(mod.to, ['state', 'tabState', 'panel', 'action', 'ai']) },
      { label: 'Case Management', to: withFlags('/respond/cases', ['state', 'tabState', 'panel', 'action', 'ai']) },
      { label: id },
    ],
    [mod, id],
  )

  return (
    <div className="flex flex-col gap-[30px] transition-[margin] duration-300" style={{ marginRight: ai ? 'calc(var(--layout-drawer-width) - 30px)' : 0 }}>
      <div className="flex flex-col gap-4">
        <Breadcrumb items={crumbs} />
        <h1 className="text-2xl font-medium">Case Details</h1>
      </div>

      {q.status === 'error' ? (
        <div className="mx-auto w-full max-w-[1180px] rounded-[20px] border border-line bg-alpha-50">
          <TableEmptyState type="error" title="Couldn’t open this case" body={q.error.message} onAction={q.refetch} />
          <div className="-mt-8 flex justify-center pb-10">
            <Link to={withFlags('/respond/cases', ['state'])} className="text-sm text-link hover:underline">
              Back to Case Management
            </Link>
          </div>
        </div>
      ) : !c ? (
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-4 rounded-[20px] border border-line bg-alpha-50 p-6" aria-busy aria-label="Loading case">
          <span className="skeleton h-5 w-40 rounded-sm" />
          <span className="skeleton h-5 w-72 rounded-sm" />
          <span className="skeleton h-7 w-48 rounded-sm" />
          <span className="skeleton mt-4 h-12 rounded-md" />
          <span className="skeleton h-40 rounded-xl" />
          <span className="skeleton h-24 rounded-xl" />
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-[30px]">
          <article aria-labelledby={`${c.id}-title`} className="animate-enter overflow-hidden rounded-[20px] border border-line bg-alpha-50">
            <div className="border-b border-line bg-[var(--surface-hover-wash)] px-6 py-6">
              <CaseHeader c={c} variant="page" onChange={setC} onAction={(a) => handle(a, c)} onSeverity={() => actions.run('severity', c)} onStatus={(s) => actions.setStatus(c, s)} onClose={back} />
            </div>
            <div className="flex flex-col gap-6 px-6 py-6">
              <SystemNote c={c} />
              <FalsePositiveBanner c={c} editLabel="Edit Reason" onEdit={() => actions.run('false-positive', c)} />
              <TextBlock label="Description">{c.description}</TextBlock>
              {c.resolution && (
                <TextBlock
                  label="Resolution Description"
                  action={
                    <Button variant="ghost" size="sm" className="!h-6 !px-2 text-xs text-error" onClick={() => actions.run('delete-resolution', c)}>
                      Delete
                    </Button>
                  }
                >
                  {c.resolution}
                </TextBlock>
              )}
              <ExecutiveSummary c={c} onChange={setC} />
              <div className="flex flex-col gap-3">
                <span className="text-sm text-fg-secondary">Threats Included</span>
                <ThreatChips
                  c={c}
                  onAdd={() => actions.run('add-threats', c)}
                  onRemove={(t) =>
                    api.cases
                      .update(c.id, { threats: c.threats.filter((x) => x !== t) })
                      .then((u) => (setC(u), toast({ tone: 'success', title: 'Threat removed', body: `${t} was removed from ${c.id}.` })))
                      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t remove the threat', body: e.message }))
                  }
                />
              </div>
              <CaseFields c={c} onChange={setC} cols={3} />
              <div className="flex flex-col gap-3">
                <span className="text-sm text-fg-secondary">Tags</span>
                <TagChips c={c} onChange={setC} />
              </div>
            </div>
          </article>

          <div ref={tabsRef} className="scroll-mt-24">
            <Tabs
              label="Case sections"
              value={tab}
              onChange={(t) => navigate(withFlags(`/respond/cases/${c.id}${tabs.find((x) => x.id === t)!.path}`, ['state', 'tabState']), { replace: true })}
              items={tabs.map((t) => ({ id: t.id, label: t.label }))}
            />
          </div>
          <div role="tabpanel" key={tab}>
            <CaseActivity c={c} tab={tab} variant="page" onFullDetails={c.verdict ? () => navigate(caseHref(`/detect/threats/${c.verdict!.threat}`)) : undefined} />
          </div>
        </div>
      )}
      {ai && <CognnaAiPanel ask={ai} onClose={() => setAi(null)} />}
      {actions.element}
    </div>
  )
}
