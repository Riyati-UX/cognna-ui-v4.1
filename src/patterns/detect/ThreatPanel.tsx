import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowDown01Icon, Cancel01Icon, HierarchyIcon, Link01Icon, LinkSquare02Icon, MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import type { Severity } from '@/mocks/types'
import { MoreActionsMenu, SeverityMenu, StatusMenu, type MoreAction, type ThreatDialog } from './ThreatActions'
import { AiSummarySection, AiTriageStart, AlertDetails, FalsePositiveBanner, HighlightedFields, MitreSection, ThreatOverviewSection } from './ThreatSections'
import { AiVerdictLine, TriageReport } from './TriageReport'
import { CasesLink, TagEditor } from './ThreatSummary'
import { ThreatStatusBadge, fmtTime, threatLink, useCopy } from './meta'
import type { ThreatStatus } from '@/mocks/detect/threatsData'

type PanelTab = 'overview' | 'alert' | 'ai'

/** Optimistic status / severity change with toast and revert. */
export function useFieldSaver(threat: Threat, onChanged: (t: Threat) => void) {
  const toast = useToast()
  return (patch: { status?: ThreatStatus; severity?: Severity }) => {
    const prev = threat
    onChanged({ ...threat, ...patch })
    api.threats.update(threat.id, patch).then(
      () => toast({ tone: 'success', title: patch.status ? 'Status updated' : 'Severity updated', body: `${threat.id} is now ${patch.status ? patch.status.replace('_', ' ') : patch.severity}.` }),
      (e: Error) => (onChanged(prev), toast({ tone: 'error', title: 'Couldn’t save', body: e.message })),
    )
  }
}

/**
 * Figma: "Cognna Detect Threat / Alert Drawer" (418:769659) and the Threat Intelligence drawers
 * (418:776386) — "Detect / Threat panel": quick look from the threats list (`?threat=<id>`).
 * Header: Process Tree, ID (copy link), ⋯ More actions [4], close; title opens the full threat page;
 * severity [4.3] / status [4.2] selectors; tabs Overview · Alert details · AI Investigation (Detect only).
 */
export function ThreatPanel({ threat, onClose, onChanged, setDialog, onAction }: { threat: Threat; onClose: () => void; onChanged: (t: Threat) => void; setDialog: (d: ThreatDialog) => void; onAction: (a: MoreAction) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const copy = useCopy()
  const save = useFieldSaver(threat, onChanged)
  const ti = threat.detectionType === 'Cognna Threat Intelligence'
  const [tab, setTab] = useState<PanelTab>('overview')
  const tabs = [
    { id: 'overview' as const, label: 'Overview' },
    { id: 'alert' as const, label: 'Alert details' },
    ...(ti ? [] : [{ id: 'ai' as const, label: 'AI Investigation', badge: <span className="rounded-md bg-[var(--tone-yellow-solid,var(--chart-4))] px-1.5 py-0.5 text-2xs font-bold text-page">BETA</span> }]),
  ]

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]:not([data-panel])')) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus({ preventScroll: true })
    }
  }, [onClose])
  useEffect(() => setTab('overview'), [threat.id])

  return createPortal(
    <div className="fixed inset-x-0 top-[var(--layout-header-height)] bottom-0 z-50">
      <div className="animate-fade absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" data-panel aria-label={`${threat.id} · ${threat.title}`} className="animate-slide-in-right absolute top-0 right-0 bottom-0 flex w-[650px] flex-col overflow-y-auto border-l border-line bg-page shadow-overlay">
        <div className="flex flex-col gap-3 px-6 pt-5">
          <div className="flex items-center gap-3">
            {threat.process && (
              <Link to={threatLink(threat.id, 'process-tree')} className="inline-flex h-8 items-center gap-2 rounded-full bg-primary px-3 text-sm font-medium hover:bg-primary-hover">
                <Icon icon={HierarchyIcon} size={18} /> Process Tree
              </Link>
            )}
            <span className="text-sm font-medium underline underline-offset-4">{threat.id}</span>
            <button type="button" aria-label="Copy link to this threat" onClick={() => copy('Threat link', `${window.location.origin}/detect/threats/${threat.id}`)} className="text-fg-secondary hover:text-fg">
              <Icon icon={Link01Icon} size={18} />
            </button>
            <span className="flex-1" />
            <Popover
              align="end"
              trigger={({ open, toggle }) => (
                <button type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('grid size-8 place-items-center rounded-md hover:bg-control-hover', open && 'bg-control-hover')}>
                  <Icon icon={MoreHorizontalIcon} size={22} />
                </button>
              )}
            >
              {({ close }) => <MoreActionsMenu threat={threat} onAction={(a) => (close(), onAction(a))} />}
            </Popover>
            <button type="button" aria-label="Close panel" onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={Cancel01Icon} size={22} />
            </button>
          </div>
          <p className="text-xs text-fg-secondary">{fmtTime(threat.timestamp)}</p>
          <Link to={threatLink(threat.id)} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-link underline underline-offset-2">
            {threat.title} <Icon icon={LinkSquare02Icon} size={16} />
          </Link>
          <div className="flex items-center gap-1 text-sm font-medium">
            Associated case(s): <CasesLink threat={threat} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Popover align="start" trigger={({ open, toggle }) => (
              <button type="button" aria-label={`Severity: ${threat.severity}. Change`} aria-expanded={open} onClick={toggle} className="flex items-center gap-1">
                <SeverityBadge level={threat.severity} size={32} />
              </button>
            )}>
              {({ close }) => <SeverityMenu value={threat.severity} onPick={(s) => (close(), s !== threat.severity && save({ severity: s }))} />}
            </Popover>
            <Popover align="start" trigger={({ open, toggle }) => (
              <button type="button" aria-label="Change status" aria-expanded={open} onClick={toggle} className="flex items-center gap-1 rounded-md border border-line-strong pr-2">
                <ThreatStatusBadge status={threat.status} size={32} />
                <Icon icon={ArrowDown01Icon} size={16} />
              </button>
            )}>
              {({ close }) => <StatusMenu value={threat.status} onPick={(s) => (close(), s !== threat.status && save({ status: s }))} />}
            </Popover>
            <span className="inline-flex h-8 items-center rounded-md bg-control px-2.5 text-sm font-medium">{threat.category}</span>
          </div>
          {threat.ai && (
            <div className="rounded-lg border border-line-brand bg-alpha-50 p-3">
              <AiVerdictLine threat={threat} />
            </div>
          )}
        </div>
        <div className="sticky top-0 z-10 mt-4 border-b border-line bg-page px-2">
          <Tabs items={tabs} value={tab} onChange={setTab} variant="line" label="Threat sections" />
        </div>
        <div key={tab} className="animate-fade flex flex-col gap-4 p-4">
          {tab === 'overview' && (
            <>
              {threat.falsePositive && <FalsePositiveBanner panel threat={threat} onEdit={() => setDialog({ kind: 'fp-update', threat })} />}
              <AiSummarySection compact threat={threat} onChanged={onChanged} />
              <ThreatOverviewSection panel threat={threat} tagsSlot={<TagEditor threat={threat} onChanged={onChanged} />} />
              <HighlightedFields panel threat={threat} />
              {threat.mitre.length > 0 && <MitreSection threat={threat} />}
            </>
          )}
          {tab === 'alert' && <AlertDetails panel threat={threat} />}
          {tab === 'ai' &&
            (threat.ai ? (
              <TriageReport compact threat={threat} onChanged={onChanged} onFeedbackDown={() => setDialog({ kind: 'verdict-feedback', threat })} onOverride={() => setDialog({ kind: 'override', threat })} />
            ) : (
              <AiTriageStart threat={threat} onDone={onChanged} />
            ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
