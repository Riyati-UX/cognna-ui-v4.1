import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { HuntResult } from '@/mocks/investigate/huntResults'
import { useHuntResultActions, type HuntAction } from '@/patterns/hunt-results/HuntResultActions'
import { HuntResultsTable } from '@/patterns/hunt-results/HuntResultsTable'
import { inRange, isRange, type RangeId } from '@/patterns/hunt-results/TableMenus'

const filterKeys = ['status', 'severity', 'type', 'org'] as const

/** Figma: "[1]. Investigate / Hunt results — DS v4" (351:2050). Flags: see routes.tsx. */
export function HuntResultsListPage() {
  const mod = moduleById('investigate')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = useMockQuery(api.huntResults.list)
  const [rows, setRows] = useState<HuntResult[] | undefined>()
  useEffect(() => setRows(q.data), [q.data])

  const rangeParam = params.get('range')
  // One hunt's runs (?hunt=) can be older than a week: widen the default range for that view.
  const range: RangeId = isRange(rangeParam) ? rangeParam : params.get('hunt') ? '90d' : '7d'
  const setRange = (r: RangeId) =>
    setParams(
      (p) => {
        p.set('range', r)
        return p
      },
      { replace: true },
    )

  const shown = useMemo(() => rows?.filter((r) => inRange(r.createdAt, range)), [rows, range])
  // ?hunt=HNT-101 (from Hunting / Scheduled Hunting / the hunt builder) → the "Hunt title" column filter, so it shows
  // as a removable chip like any other filter.
  const huntId = params.get('hunt')
  const initialFilters = useMemo(() => {
    const f: Record<string, string[]> = {}
    filterKeys.forEach((k) => {
      const v = params.get(`f_${k}`)
      if (v) f[k] = v.split(',')
    })
    const title = huntId ? api.huntResults.huntTitle(huntId) : null
    if (title) f.title = [title]
    return f
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huntId])

  const onChanged = useCallback((x: HuntResult) => setRows((rs) => rs?.map((r) => (r.id === x.id ? { ...x } : r))), [])
  const { run, element, openAction } = useHuntResultActions(onChanged)
  const onView = useCallback((r: HuntResult) => navigate(withFlags(`/investigate/hunt-results/${r.id}`, ['state', 'modal', 'id'])), [navigate])
  const onAction = useCallback((a: HuntAction, r: HuntResult) => run(a, r), [run])

  // ?modal=stop&id=HR-202 opens a row action on load (review overlays by URL).
  const modal = params.get('modal') as HuntAction | null
  const modalId = params.get('id')
  useEffect(() => {
    if (!modal || !modalId || !rows) return
    const r = rows.find((x) => x.id === modalId)
    if (r) run(modal, r)
    setParams(
      (p) => {
        p.delete('modal')
        p.delete('id')
        return p
      },
      { replace: true },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: 'Hunt results' }]} />
      <HuntResultsTable
        key={huntId ?? ''}
        rows={shown}
        status={q.status === 'success' && !rows ? 'loading' : q.status}
        onRetry={q.refetch}
        range={range}
        onRange={setRange}
        onView={onView}
        onAction={onAction}
        initialFilters={initialFilters}
        highlightId={openAction?.r.id}
      />
      {element}
    </div>
  )
}
