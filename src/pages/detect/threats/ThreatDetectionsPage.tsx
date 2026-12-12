import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { techniqueCode } from '@/mocks/detect/threatIntel'
import { presetRanges, rangeEnd, rangeStart } from '@/mocks/detect/overviewData'
import { defaultColumns, severityLabel, threatStatusMeta, type ThreatStatus } from '@/mocks/detect/threatsData'
import type { Severity } from '@/mocks/types'
import { DetectDateFilter, defaultRange } from '@/patterns/detect/DetectDateFilter'
import { ThreatDialogs, useMoreAction, type ThreatDialog } from '@/patterns/detect/ThreatActions'
import { ThreatPanel } from '@/patterns/detect/ThreatPanel'
import { ThreatsTable, type Filters } from '@/patterns/detect/ThreatsTable'
import { AiVerdictReview, AlertsByNameCard, PrioritizedThreats, SeverityLevelCard, TopAlertsCard } from '@/patterns/detect/ThreatsListWidgets'

/** URL → initial column filters (overview widgets link here, e.g. ?severity=critical,high). */
function initialFilters(sp: URLSearchParams): Filters {
  const f: Filters = {}
  const list = (k: string) => sp.get(k)?.split(',').filter(Boolean) ?? []
  if (sp.get('severity')) f.severity = list('severity').map((s) => severityLabel[s as Severity] ?? s)
  if (sp.get('status')) f.status = list('status').map((s) => threatStatusMeta[s as ThreatStatus]?.label ?? s)
  for (const k of ['host', 'org', 'tactic', 'technique', 'category', 'hostType', 'country', 'ai', 'detectionType', 'tags']) if (sp.get(k)) f[k] = list(k)
  return f
}

/**
 * Figma: "Detect - Threat detections list" (1:15501) — "[1]. Threat detections" (322:4838) on
 * "Pattern / Detect / Threat detections page": severity summary (click a segment to filter), Alerts by
 * name, Top alerts, Prioritized Threats, AI verdict review and the Threats list. States [1.1]–[1.9],
 * overlays [4]–[6.10], quick look "Detect / Threat panel" (418:769659).
 *
 * URL: /detect/threats?threat=THR-1001 (side panel) · filters ?severity=critical,high&status=new,in_progress
 *      &host=…&org=…&tactic=…&category=…&hostType=…&country=…&ai=Held · ?q=<search>
 *      &range=today|24h|7d|30d (date filter; the overview passes its range through)
 *      &technique=T1548 · ?rule=<rule id> (Threat Intelligence rules: filters by the rule's MITRE techniques)
 * Flags: ?state=loading|empty|error · ?save=error (writes fail) · ?export=error · ?role=client (no Organization)
 */
export function ThreatDetectionsPage() {
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const q = useMockQuery(api.threats.list)
  const summary = useMockQuery(api.threats.summary)
  const [rows, setRows] = useState<Threat[] | undefined>()
  useEffect(() => setRows(q.data), [q.data])
  const [filters, setFilters] = useState<Filters>(() => initialFilters(sp))
  const [query, setQuery] = useState(sp.get('q') ?? '')
  // ?rule=<id> (Threat Intelligence › rule name): show the threats on that rule's MITRE techniques.
  const ruleId = sp.get('rule')
  useEffect(() => {
    if (!ruleId) return
    api.threatIntel.rules().then(
      (rs) => {
        const codes = [...new Set(rs.find((r) => r.id === ruleId)?.techniqueIds.map(techniqueCode) ?? [])]
        if (codes.length) setFilters((f) => ({ ...f, technique: codes }))
      },
      () => {},
    )
  }, [ruleId])
  // A technique filter from the URL (?technique= / ?rule=) also shows its column, so the filter is visible.
  const [columns, setColumns] = useState(() => (sp.get('technique') || sp.get('rule') ? [...defaultColumns, 'technique'] : defaultColumns))
  const [range, setRange] = useState(() => presetRanges.find((r) => r.id === sp.get('range')) ?? defaultRange)
  const [dialog, setDialog] = useState<ThreatDialog | null>(null)
  const onAction = useMoreAction(setDialog)
  const home = moduleById('home')
  const detect = moduleById('detect')

  const inRange = useMemo(() => {
    const from = range.id === '7d' ? 0 : rangeStart(range)
    const to = rangeEnd(range)
    return rows?.filter((t) => {
      const ts = new Date(t.timestamp).getTime()
      return ts >= from && ts <= to
    })
  }, [rows, range])

  const openId = sp.get('threat')
  const open = rows?.find((t) => t.id === openId) ?? null
  const setOpen = useCallback(
    (id: string | null) =>
      setSp(
        (p) => {
          const n = new URLSearchParams(p)
          if (id) n.set('threat', id)
          else n.delete('threat')
          return n
        },
        { replace: !id },
      ),
    [setSp],
  )
  const patch = (t: Threat | Threat[]) => {
    const list = Array.isArray(t) ? t : [t]
    setRows((rs) => rs?.map((r) => list.find((x) => x.id === r.id) ?? r))
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="flex flex-col gap-4">
        <Breadcrumb items={[{ label: home.label, to: withFlags(home.to) }, { label: detect.label, to: withFlags(detect.to) }, { label: detect.pages[1].label }]} />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-medium">Threat detections</h1>
          <DetectDateFilter value={range} onChange={setRange} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-[30px] [&>*]:min-h-[304px]">
        <SeverityLevelCard q={summary} selected={filters.severity ?? []} onSelect={(l) => setFilters((f) => ({ ...f, severity: f.severity?.length === 1 && f.severity[0] === l ? [] : [l] }))} />
        <AlertsByNameCard q={summary} onPick={setQuery} />
        <TopAlertsCard q={summary} />
      </div>
      <PrioritizedThreats />
      <AiVerdictReview threats={inRange} status={q.status} selected={filters.ai ?? []} onSelect={(l) => setFilters((f) => ({ ...f, ai: l ? [l] : [] }))} />
      <ThreatsTable
        rows={inRange}
        status={q.status}
        onRetry={q.refetch}
        filters={filters}
        onFilters={setFilters}
        query={query}
        onQuery={setQuery}
        columns={columns}
        onColumns={setColumns}
        onOpen={(t) => setOpen(t.id)}
        openId={openId}
        onChanged={patch}
        onAction={onAction}
        onBulk={(kind, threats) => setDialog({ kind, threats })}
        onAddToCase={(threats) => setDialog({ kind: 'add-case', threats })}
        onNewCase={(ids) => navigate(withFlags(`/respond/cases/new?threats=${ids.join(',')}`))}
      />
      {open && <ThreatPanel threat={open} onClose={() => setOpen(null)} onChanged={patch} setDialog={setDialog} onAction={(a) => onAction(open, a)} />}
      <ThreatDialogs dialog={dialog} setDialog={setDialog} onClose={() => setDialog(null)} onChanged={patch} onDeleted={(ids) => setRows((rs) => rs?.filter((r) => !ids.includes(r.id)))} />
    </div>
  )
}
