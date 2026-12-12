import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { huntResults, huntSeverityOrder, huntStatusOrder, ruleTypes, type HuntResult, type RuleType } from '@/mocks/investigate/huntResultsData'
import { Tabs } from '@/components/ui/Tabs'
import { HitDetectionsTable } from './HitDetectionsTable'
import { MoreActionsPanel, useHuntResultActions } from './HuntResultActions'
import { HuntResultsSummary } from './HuntDetails'
import { HuntResultsTable } from './HuntResultsTable'
import { HuntSeverityBadge, HuntStatusBadge, ScanResultBadge } from './huntMeta'
import { ScannedAssetsTable } from './ScannedAssetsTable'
import { ColumnsPanel, type RangeId } from './TableMenus'

/** Pattern gallery for /patterns — Investigate › Hunt results patterns and their variants. */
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

export function HuntResultsGallery() {
  const [range, setRange] = useState<RangeId>('90d')
  const [tab, setTab] = useState<RuleType>('FILENAME')
  const [hidden, setHidden] = useState<string[]>([])
  const [rows, setRows] = useState<HuntResult[]>(huntResults)
  const actions = useHuntResultActions((x) => setRows((rs) => rs.map((r) => (r.id === x.id ? { ...x } : r))))
  const sample = huntResults.find((r) => r.id === 'HR-205')!
  const running = huntResults.find((r) => r.id === 'HR-202')!

  return (
    <div className="flex flex-col gap-6">
      <S title="Investigate / Hunt status, severity and scan result badges" node="1:15508">
        <div className="flex flex-wrap items-center gap-2">
          {huntStatusOrder.map((s) => (
            <HuntStatusBadge key={s} r={{ status: s, progress: s === 'In progress' ? { done: 3, total: 10 } : undefined }} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {huntSeverityOrder.map((s) => (
            <HuntSeverityBadge key={s} level={s} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ScanResultBadge a={{ scan: 'Match' }} />
          <ScanResultBadge a={{ scan: 'Not match' }} />
          <ScanResultBadge a={{ scan: 'In progress' }} />
          <ScanResultBadge a={{ scan: 'N/A' }} />
          <ScanResultBadge a={{ scan: 'Error', error: 'Hunt Time out' }} />
          <ScanResultBadge a={{ scan: 'Error', error: 'Asset unreachable' }} />
        </div>
      </S>
      <S title="Investigate / Hunt results table" node="351:2829">
        <HuntResultsTable rows={rows} status="success" onRetry={noop} range={range} onRange={setRange} onView={noop} onAction={actions.run} />
        <HuntResultsTable rows={undefined} status="loading" onRetry={noop} range={range} onRange={setRange} onView={noop} onAction={noop} />
        <HuntResultsTable rows={[]} status="success" onRetry={noop} range={range} onRange={setRange} onView={noop} onAction={noop} />
        <HuntResultsTable rows={undefined} status="error" onRetry={noop} range={range} onRange={setRange} onView={noop} onAction={noop} />
      </S>
      <S title="Row actions · More actions [2] · Stop hunt [2.2] · Columns [3.1]" node="351:10640">
        <div className="flex flex-wrap items-start gap-6">
          <MoreActionsPanel r={sample} onPick={(a) => actions.run(a, sample)} close={noop} />
          <MoreActionsPanel r={running} onPick={noop} close={noop} />
          <ColumnsPanel columns={['ID', 'Timestamp', 'Hunt title', 'Started by', 'Severity', 'Organization', 'Hunt type', 'Status'].map((l, i) => ({ key: l, label: l, locked: i === 0 || i === 2 }))} hidden={hidden} onChange={setHidden} />
          <Button variant="danger" onClick={() => actions.run('stop', running)}>
            Open Stop hunt
          </Button>
        </div>
        {actions.element}
      </S>
      <S title="Investigate / Scanned assets table" node="353:4820">
        <ScannedAssetsTable rows={sample.assets} status="success" onRetry={noop} />
      </S>
      <S title="Hunt Results section" node="353:4821">
        <HuntResultsSummary r={sample} />
        <HuntResultsSummary r={running} />
      </S>
      <S title="Investigate / Hit detections table" node="353:4828">
        <Tabs variant="line" label="Rule type" value={tab} onChange={setTab} items={ruleTypes.map((t) => ({ id: t, label: t }))} />
        <HitDetectionsTable key={tab} ruleType={tab} rows={sample.detections.filter((d) => d.ruleType === tab)} status="success" onRetry={noop} onView={noop} />
        <HitDetectionsTable ruleType="FILENAME" rows={[]} status="success" onRetry={noop} onView={noop} selectable={false} />
      </S>
    </div>
  )
}
