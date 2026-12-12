import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Tabs } from '@/components/ui/Tabs'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { CaseRecord } from '@/mocks/respond/cases'
import { CaseActivity } from './caseTabs'
import { CaseHeader, CaseFields, SystemNote, TextBlock, ThreatChips, VerdictCard, type MenuAction } from './CaseRecord'
import { FalsePositiveBanner, useCaseActions, type CaseAction } from './CaseDialogs'
import { ExecutiveSummary } from './ExecutiveSummary'
import { SlaCard } from './SlaCard'

export type DrawerTab = 'overview' | 'alerts' | 'attachments' | 'comments' | 'timeline' | 'reasoning'
export const drawerTabs: DrawerTab[] = ['overview', 'alerts', 'attachments', 'comments', 'timeline', 'reasoning']

/** Menu actions that aren't modals: navigate or toast. Shared by the list, drawer and page. */
export function useMenuHandler(run: (a: CaseAction, c: CaseRecord) => void, extra?: { onExportPdf?: (c: CaseRecord) => void; onTimeline?: (c: CaseRecord) => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  return useCallback(
    (a: MenuAction, c: CaseRecord) => {
      if (a === 'view' || a === 'open-page') return navigate(withFlags(`/respond/cases/${c.id}`, ['state', 'case', 'tab', 'action', 'id']))
      if (a === 'timeline') return extra?.onTimeline ? extra.onTimeline(c) : navigate(withFlags(`/respond/cases/${c.id}/timeline`, ['state', 'case', 'tab']))
      if (a === 'export' || a === 'export-csv') return toast({ tone: 'info', title: `Exporting ${c.id}…`, body: 'The file will download when it’s ready.' })
      if (a === 'export-pdf') return extra?.onExportPdf ? extra.onExportPdf(c) : toast({ tone: 'info', title: 'Exporting case as PDF…', body: `${c.id} will download when it’s ready.` })
      run(a, c)
    },
    [navigate, toast, run, extra],
  )
}

/**
 * Figma: "Pattern / Respond / Case drawer" (367:7837) — 720 side panel over the cases list [2].
 * Tabs: Overview (SLA states [3.1]–[3.7]), Linked Alerts [4] / manual [4.1], Attachments [4.2],
 * Comments [4.3], Timeline [4.4], Reasoning trail [4.5]. ⋯ = Case actions [5] / [5.1].
 */
export function CaseDrawer({
  caseId,
  tab,
  onTab,
  onClose,
  onChanged,
  onDeleted,
}: {
  caseId: string
  tab: DrawerTab
  onTab: (t: DrawerTab) => void
  onClose: () => void
  onChanged: (c: CaseRecord) => void
  onDeleted: (id: string) => void
}) {
  const navigate = useNavigate()
  const fetch = useCallback(() => api.cases.get(caseId), [caseId])
  const q = useMockQuery(fetch)
  const [c, setC] = useState<CaseRecord | null>(null)
  useEffect(() => {
    if (q.status === 'success') setC(q.data)
  }, [q.status, q.data])
  const changed = useCallback(
    (u: CaseRecord) => {
      setC(u)
      onChanged(u)
    },
    [onChanged],
  )
  const actions = useCaseActions({ onChanged: changed, onDeleted: (id) => (onDeleted(id), onClose()) })
  const handle = useMenuHandler(actions.run)
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"][role="dialog"]:not([data-drawer]), [role="alertdialog"]')) onClose()
    }
    document.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus({ preventScroll: true })
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-x-0 top-[var(--layout-header-height)] bottom-0 z-50">
      <div className="animate-fade absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        data-drawer
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-slide-in-right absolute top-0 right-0 bottom-0 flex w-[720px] flex-col border-l border-line bg-page shadow-overlay outline-none"
      >
        <span id={titleId} className="sr-only">
          Case {caseId}
        </span>
        {q.status === 'error' ? (
          <div className="flex flex-1 flex-col justify-center">
            <TableEmptyState type="error" title="Couldn’t load the case" body={q.error.message} onAction={q.refetch} />
          </div>
        ) : !c ? (
          <div className="flex flex-col gap-4 p-6" aria-busy aria-label="Loading case">
            <span className="skeleton h-5 w-40 rounded-sm" />
            <span className="skeleton h-6 w-96 rounded-sm" />
            <span className="skeleton h-7 w-48 rounded-sm" />
            <span className="skeleton mt-6 h-48 rounded-xl" />
            <span className="skeleton h-24 rounded-xl" />
          </div>
        ) : (
          <>
            <div className="px-6 pt-5 pb-4">
              <CaseHeader
                c={c}
                variant="drawer"
                onChange={changed}
                onAction={(a) => handle(a, c)}
                onSeverity={() => actions.run('severity', c)}
                onStatus={(s) => actions.setStatus(c, s)}
                onClose={onClose}
              />
            </div>
            <Tabs
              variant="line"
              label="Case sections"
              value={tab}
              onChange={onTab}
              className="overflow-x-auto px-2"
              items={[
                { id: 'overview', label: 'Overview' },
                { id: 'alerts', label: 'Linked Alerts', badge: c.threats.length },
                { id: 'attachments', label: 'Attachments' },
                { id: 'comments', label: 'Comments' },
                { id: 'timeline', label: 'Timeline' },
                { id: 'reasoning', label: 'Reasoning trail' },
              ]}
            />
            <div className="flex-1 overflow-y-auto px-6 py-5" role="tabpanel">
              {tab === 'overview' ? (
                <div key={c.id} className="flex flex-col gap-5">
                  <SlaCard c={c} />
                  <SystemNote c={c} />
                  <FalsePositiveBanner c={c} onEdit={() => actions.run('false-positive', c)} />
                  <VerdictCard c={c} />
                  <TextBlock label="Description">{c.description}</TextBlock>
                  {c.resolution && <TextBlock label="Resolution Description">{c.resolution}</TextBlock>}
                  <ExecutiveSummary c={c} onChange={changed} />
                  <CaseFields
                    c={c}
                    onChange={changed}
                    extra={
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="text-xs font-medium text-fg-muted">Tags</span>
                        <span className="flex flex-wrap gap-2">
                          {c.tags.slice(0, 1).map((t) => (
                            <span key={t} className="inline-flex h-8 items-center rounded-md bg-control px-2 text-sm font-medium">
                              {t}
                            </span>
                          ))}
                          {c.tags.length > 1 && <span className="inline-flex h-8 items-center rounded-md bg-control px-2 text-sm font-medium">+{c.tags.length - 1}</span>}
                          {!c.tags.length && <span className="text-sm text-fg-muted">No tags</span>}
                        </span>
                      </div>
                    }
                  />
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-medium text-fg-muted">Threats Included</span>
                    <ThreatChips c={c} />
                  </div>
                </div>
              ) : (
                <CaseActivity c={c} tab={tab} variant="drawer" onFullDetails={() => navigate(withFlags(`/respond/cases/${c.id}/reasoning-trail`, ['state', 'case', 'tab']))} />
              )}
            </div>
          </>
        )}
      </div>
      {actions.element}
    </div>,
    document.body,
  )
}
