import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { casesSeed, type CaseRecord, type SlaKind } from '@/mocks/respond/casesData'
import { CaseActivity } from './caseTabs'
import { CaseKpis, SlaSummary, type KpiFilter, type SlaFilter } from './CaseKpis'
import { CaseStatusBadge, SeveritySelector, SlaBadge, StatusSelector, severityOrder, statusOrder } from './caseMeta'
import { FalsePositiveBanner, useCaseActions, type CaseAction } from './CaseDialogs'
import { ActionsList, CaseFields, CaseHeader, SystemNote, TagChips, ThreatChips, VerdictCard, pageMenuItems, rowMenuItems } from './CaseRecord'
import { CasesTable } from './CasesTable'
import { ExecutiveSummary } from './ExecutiveSummary'
import { SlaCard } from './SlaCard'

/** Pattern gallery for /patterns — Respond › Case Management patterns and their variants. */
const noop = () => {}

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

const byId = (id: string) => casesSeed.find((c) => c.id === id) ?? casesSeed[0]
const slaKinds: SlaKind[] = ['on_track', 'near_breach', 'breached', 'met', 'closed_breached', 'hold', 'reopened', 'not_tracked']
/** One sample case per SLA state (real cases from the mock where they exist). */
const slaSample = (k: SlaKind): CaseRecord => casesSeed.find((c) => c.sla.kind === k) ?? casesSeed[0]

const dialogs: { id: CaseAction; label: string; case: string }[] = [
  { id: 'edit', label: 'Edit case', case: 'CASE-311' },
  { id: 'severity', label: 'Change severity', case: 'CASE-311' },
  { id: 'hold', label: 'Hold', case: 'CASE-311' },
  { id: 'close', label: 'Close case', case: 'CASE-311' },
  { id: 'delete', label: 'Delete case', case: 'CASE-311' },
  { id: 'delete-resolution', label: 'Delete resolution', case: 'CASE-307' },
  { id: 'false-positive', label: 'Mark as false positive', case: 'CASE-310' },
  { id: 'unmark-false-positive', label: 'Unmark false positive', case: 'CASE-311' },
  { id: 'quarantine', label: 'Quarantine', case: 'CASE-311' },
  { id: 'command', label: 'Run a command', case: 'CASE-311' },
  { id: 'add-threats', label: 'Add threats', case: 'CASE-311' },
]

export function CasesGallery() {
  const [rec, setRec] = useState<CaseRecord>(byId('CASE-311'))
  const [kpi, setKpi] = useState<KpiFilter>('all')
  const [sla, setSla] = useState<SlaFilter>('all')
  const actions = useCaseActions({ onChanged: (c) => c.id === rec.id && setRec(c) })
  const rows = casesSeed.slice(0, 12)

  return (
    <div className="flex flex-col gap-6">
      <S title="Respond / Status, severity and SLA badges" node="1:15523">
        <div className="flex flex-wrap items-center gap-2">
          {statusOrder.map((s) => (
            <CaseStatusBadge key={s} status={s} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {severityOrder.map((l) => (
            <SeveritySelector key={l} level={l} onClick={noop} />
          ))}
          <StatusSelector status="in_progress" onPick={noop} />
          <StatusSelector status="closed" onPick={noop} disabled />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {slaKinds.map((k) => (
            <SlaBadge key={k} c={slaSample(k)} />
          ))}
        </div>
      </S>

      <S title="Respond / Case KPIs + SLA summary — success · loading · error" node="1:15523">
        <CaseKpis rows={casesSeed} status="success" value={kpi} onChange={setKpi} />
        <SlaSummary rows={casesSeed} filtered={casesSeed} status="success" value={sla} onChange={setSla} />
        <CaseKpis status="loading" value="all" onChange={noop} />
        <CaseKpis status="error" value="all" onChange={noop} />
      </S>

      <S title="Respond / Cases table — success · loading · error · empty" node="1:15523">
        <CasesTable rows={rows} status="success" onRetry={noop} range="30d" onRange={noop} onRowClick={noop} onAction={noop} onChanged={noop} onCreate={noop} />
        <CasesTable status="loading" onRetry={noop} range="30d" onRange={noop} onRowClick={noop} onAction={noop} onChanged={noop} onCreate={noop} />
        <CasesTable status="error" onRetry={noop} range="30d" onRange={noop} onRowClick={noop} onAction={noop} onChanged={noop} onCreate={noop} />
        <CasesTable rows={[]} status="success" onRetry={noop} range="30d" onRange={noop} onRowClick={noop} onAction={noop} onChanged={noop} onCreate={noop} />
      </S>

      <S title="Respond / Case actions menus — open case [5] · closed case [5.1] · page Actions [6]" node="1:15523">
        <div className="flex flex-wrap items-start gap-6">
          <ActionsList items={rowMenuItems(byId('CASE-310'))} onPick={noop} close={noop} />
          <ActionsList items={rowMenuItems(byId('CASE-307'))} onPick={noop} close={noop} />
          <ActionsList items={pageMenuItems(byId('CASE-311'))} onPick={noop} close={noop} />
        </div>
      </S>

      <S title="Respond / SLA card — every SLA state" node="1:15523">
        <div className="grid grid-cols-2 gap-4">
          {slaKinds.map((k) => (
            <SlaCard key={k} c={slaSample(k)} />
          ))}
        </div>
      </S>

      <S title="Respond / Case overview — header, notes, verdict, fields" node="1:15523">
        <CaseHeader c={rec} variant="drawer" onChange={setRec} onAction={noop} onSeverity={noop} onStatus={(s) => actions.setStatus(rec, s)} onClose={noop} />
        <CaseHeader c={rec} variant="page" onChange={setRec} onAction={noop} onSeverity={noop} onStatus={(s) => actions.setStatus(rec, s)} />
        <FalsePositiveBanner c={rec} onEdit={() => actions.run('false-positive', rec)} />
        <SystemNote c={casesSeed.find((c) => c.systemNote) ?? rec} />
        <VerdictCard c={rec} />
        <ThreatChips c={rec} onAdd={noop} onRemove={noop} />
        <TagChips c={rec} onChange={setRec} />
        <CaseFields c={rec} onChange={setRec} cols={3} />
      </S>

      <S title="Respond / Case summary card — Executive summary" node="1:15523">
        <ExecutiveSummary c={rec} onChange={setRec} />
        <ExecutiveSummary c={byId('CASE-305')} onChange={noop} />
      </S>

      <S title="Respond / Reasoning trail · Linked alerts" node="1:15523">
        <CaseActivity c={rec} tab="reasoning" variant="page" />
        <CaseActivity c={rec} tab="alerts" variant="drawer" />
        <CaseActivity c={byId('CASE-301')} tab="alerts" variant="drawer" />
      </S>

      <S title="Respond / Case dialogs" node="1:15523">
        <div className="flex flex-wrap gap-2">
          {dialogs.map((d) => (
            <Button key={d.id} variant="secondary" size="sm" onClick={() => actions.run(d.id, byId(d.case))}>
              {d.label}
            </Button>
          ))}
        </div>
      </S>
      {actions.element}
    </div>
  )
}
