import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { DateRange } from '@/mocks/data/home'
import type { CaseRecord } from '@/mocks/respond/cases'
import { AddToExistingCaseModal } from '@/patterns/cases/AddToExistingCaseModal'
import { useCaseActions, type CaseAction } from '@/patterns/cases/CaseDialogs'
import { CaseDrawer, drawerTabs, useMenuHandler, type DrawerTab } from '@/patterns/cases/CaseDrawer'
import { CaseKpis, SlaSummary, type KpiFilter, type SlaFilter } from '@/patterns/cases/CaseKpis'
import { CasesTable } from '@/patterns/cases/CasesTable'
import { slaBucket } from '@/patterns/cases/caseMeta'

/** List-only params that shouldn't follow the user to other pages. */
const listParams = () => ['state', 'case', 'tab', 'kpi', 'sla', 'range', 'action', 'id', 'modal', 'threats', ...[...new URLSearchParams(window.location.search).keys()].filter((k) => k.startsWith('f_'))]

const days: Record<DateRange, number> = { '7d': 7, '30d': 30, '60d': 60, '90d': 90 }
const NOW = new Date('2026-12-12T12:00:00Z').getTime()

/**
 * Figma: "Respond / Case Management — DS v4" (367:511): [1] list, [1.1] row hover, [1.2] SLA filter,
 * [1.3] KPI filter, [1.4]–[1.8] search / no results / empty / loading / error, [2] case drawer (+ [3.x], [4.x]),
 * [5]–[5.9] row actions, delete, export, date range, columns, Status / SLA filters.
 */
export function CasesListPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = useMockQuery(api.cases.list)
  const [rows, setRows] = useState<CaseRecord[] | undefined>()
  useEffect(() => {
    if (q.status === 'success') setRows(q.data)
  }, [q.status, q.data])

  const kpi = (params.get('kpi') as KpiFilter) || 'all'
  const sla = (params.get('sla') as SlaFilter) || 'all'
  const range = (params.get('range') as DateRange) || '7d'
  const openCase = params.get('case')
  const tab = (drawerTabs.includes(params.get('tab') as DrawerTab) ? params.get('tab') : 'overview') as DrawerTab
  const setParam = useCallback(
    (patch: Record<string, string | null>, replace = true) =>
      setParams(
        (p) => {
          const n = new URLSearchParams(p)
          Object.entries(patch).forEach(([k, v]) => (v === null ? n.delete(k) : n.set(k, v)))
          return n
        },
        { replace },
      ),
    [setParams],
  )

  const inRange = useMemo(() => (rows ?? []).filter((r) => NOW - new Date(r.createdAt).getTime() <= days[range] * 86400000), [rows, range])
  const tableRows = useMemo(
    () => inRange.filter((r) => (kpi === 'all' || r.status === kpi) && (sla === 'all' || slaBucket(r) === sla)),
    [inRange, kpi, sla],
  )
  const status = q.status === 'error' ? 'error' : rows ? 'success' : 'loading'

  const changed = useCallback((u: CaseRecord) => setRows((rs) => rs?.map((r) => (r.id === u.id ? u : r))), [])
  const deleted = useCallback((id: string) => setRows((rs) => rs?.filter((r) => r.id !== id)), [])
  const actions = useCaseActions({ onChanged: changed, onDeleted: deleted })
  const handle = useMenuHandler(actions.run)

  // ?action=<CaseAction>&id=CASE-… opens a case modal straight from a link (review).
  const urlAction = params.get('action') as CaseAction | null
  const urlId = params.get('id')
  useEffect(() => {
    if (!urlAction || !rows) return
    const c = rows.find((r) => r.id === urlId) ?? rows[0]
    if (c) actions.run(urlAction, c)
    setParam({ action: null, id: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlAction, rows])

  const initialFilters = useMemo(() => {
    const f: Record<string, string[]> = {}
    params.forEach((v, k) => k.startsWith('f_') && (f[k.slice(2)] = v.split(',')))
    return f
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const mod = moduleById('respond')
  const threatIds = params.get('threats')?.split(',').filter(Boolean) ?? []

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="flex flex-col gap-4">
        <Breadcrumb items={[{ label: 'Home', to: withFlags('/', listParams()) }, { label: mod.label, to: withFlags(mod.to, listParams()) }, { label: 'Case Management' }]} />
        <h1 className="text-2xl font-medium">Case Management</h1>
      </div>
      <CaseKpis rows={inRange} status={status} value={kpi} onChange={(k) => setParam({ kpi: k === 'all' ? null : k })} />
      <SlaSummary rows={inRange} filtered={tableRows} status={status} value={sla} onChange={(s) => setParam({ sla: s === 'all' ? null : s })} />
      <CasesTable
        key={`${kpi}-${sla}`}
        rows={status === 'success' ? tableRows : undefined}
        status={status}
        onRetry={q.refetch}
        range={range}
        onRange={(r) => setParam({ range: r === '7d' ? null : r })}
        selectedId={openCase ?? undefined}
        onRowClick={(c) => setParam({ case: c.id, tab: null }, false)}
        onAction={(a, c) => (a === 'view' ? setParam({ case: c.id, tab: null }, false) : handle(a, c))}
        onChanged={changed}
        onCreate={() => navigate(withFlags('/respond/cases/new', listParams()))}
        initialFilters={initialFilters}
      />
      {openCase && (
        <CaseDrawer
          key={openCase}
          caseId={openCase}
          tab={tab}
          onTab={(t) => setParam({ tab: t === 'overview' ? null : t })}
          onClose={() => setParam({ case: null, tab: null })}
          onChanged={changed}
          onDeleted={deleted}
        />
      )}
      {params.get('modal') === 'add-to-case' && (
        <AddToExistingCaseModal threatIds={threatIds.length ? threatIds : ['THR-1001', 'THR-1002']} onClose={() => setParam({ modal: null, threats: null })} onDone={changed} />
      )}
      {actions.element}
    </div>
  )
}
