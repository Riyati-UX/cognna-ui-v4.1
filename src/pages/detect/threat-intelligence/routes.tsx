import { useCallback } from 'react'
import { Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import type { DateRange } from '@/mocks/data/home'
import { techniqueCode, type Technique } from '@/mocks/detect/threatIntel'
import { noIntelFilters, type IntelFilters } from '@/patterns/threat-intel/IntelFilterMenu'
import { MitreMatrixPage } from '@/patterns/threat-intel/MitreMatrixPage'
import { RulesTable } from '@/patterns/threat-intel/RulesTable'
import { TechniqueDrawer } from '@/patterns/threat-intel/TechniqueDrawer'

/**
 * Figma page "Threat Intelligence" (1:15505, section 340:2).
 *   [1]   MITRE ATT&CK coverage                   /detect/threat-intelligence
 *   [1.1] Loading · empty · error                 ?state=loading | empty | error
 *   [1.2] Filtered (chips)                        Filters ▾, or ?f_tactic=TA0001&f_severity=medium&f_date=2026-10-01..2026-10-31 (or f_date=30d)
 *   [2]   Technique expanded                      click a technique card, or ?expand=T1548
 *   [3]   Technique rules drawer                  Show Rules → /detect/threat-intelligence/T1548
 *   [3.1] search · [3.2] no results · [3.3] loading   type in the drawer search · ?rules=loading | error
 *   [4]   Rules (full list)                       drawer ⤢ → /detect/threat-intelligence/rules?technique=T1548
 *   [4.1]–[4.4] search, no results, loading, error    search · ?state=loading | error (or ?rules=…)
 *   [5]–[5.4] Filter by / Technique / Severity / Date range / Custom range   Filters ▾
 *   [6]–[6.2] Export as · Export started · Export failed                     Export ▾ (?export=error)
 */
export function ThreatIntelRoutes() {
  return (
    <Routes>
      <Route index element={<MatrixRoute />} />
      <Route path="rules" element={<RulesRoute />} />
      <Route path=":id" element={<MatrixRoute />} />
    </Routes>
  )
}

const presets: DateRange[] = ['7d', '30d', '60d', '90d']

function filtersFromUrl(p: URLSearchParams): IntelFilters {
  const list = (k: string) => p.get(k)?.split(',').filter(Boolean) ?? []
  const d = p.get('f_date')
  let date: IntelFilters['date'] = null
  if (d && presets.includes(d as DateRange)) date = { preset: d as DateRange }
  else if (d?.includes('..')) {
    const [from, to] = d.split('..')
    date = { from, to }
  }
  return { ...noIntelFilters, tactics: list('f_tactic'), severities: list('f_severity'), date }
}

function MatrixRoute() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const home = moduleById('home')
  const detect = moduleById('detect')

  const open = useCallback((t: Technique) => navigate(withFlags(`/detect/threat-intelligence/${t.id}`)), [navigate])
  const close = useCallback(() => navigate(withFlags('/detect/threat-intelligence')), [navigate])

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: home.label, to: withFlags(home.to) },
          { label: detect.label, to: withFlags(detect.to) },
          { label: 'Threat Intelligence' },
        ]}
      />
      <MitreMatrixPage onShowRules={open} initialFilters={filtersFromUrl(params)} initialExpanded={id ?? params.get('expand') ?? undefined}>
        {(data) => {
          const t = id ? data?.techniques.find((x) => x.id === id) : undefined
          if (!t) return null
          return (
            <TechniqueDrawer
              key={t.id}
              technique={t}
              tactic={data?.tactics.find((x) => x.id === t.tacticId)}
              onClose={close}
              onExpand={() => navigate(withFlags(`/detect/threat-intelligence/rules?technique=${techniqueCode(t.id)}`))}
            />
          )
        }}
      </MitreMatrixPage>
    </div>
  )
}

function RulesRoute() {
  const [params] = useSearchParams()
  const home = moduleById('home')
  const detect = moduleById('detect')
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: home.label, to: withFlags(home.to) },
          { label: detect.label, to: withFlags(detect.to) },
          { label: 'Threat Intelligence', to: withFlags('/detect/threat-intelligence', ['state', 'fail', 'widget', 'technique', 'rules']) },
          { label: 'Rules' },
        ]}
      />
      <RulesTable technique={params.get('technique') ?? undefined} />
    </div>
  )
}
