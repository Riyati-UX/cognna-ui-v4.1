import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { Alert02Icon, Cancel01Icon, Search01Icon, SearchRemoveIcon, Shield01Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { dateRanges } from '@/mocks/data/home'
import { coverageOf, type Coverage, type IntelKpi, type Technique } from '@/mocks/detect/threatIntel'
import { ExportMenu, type ExportFormat } from '@/patterns/vuln-detections/ExportMenu'
import { IntelFilterMenu, noIntelFilters, severityOptions, type IntelDate, type IntelFilters } from './IntelFilterMenu'
import { TechniqueCard, TechniqueCardSkeleton, coverageLabel, coverageTone } from './TechniqueCard'

const DAY = 86_400_000
const presetDays = { '7d': 7, '30d': 30, '60d': 60, '90d': 90 } as const
/** Coverage "now" of the dummy data (end of Oct 2026). */
const DATA_NOW = Date.UTC(2026, 9, 31, 23)
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

export function dateLabel(d: IntelDate) {
  if ('preset' in d) return dateRanges.find((r) => r.id === d.preset)!.label
  const f = (s: string) => dayFmt.format(new Date(`${s}T00:00:00`))
  return `${f(d.from)} – ${f(d.to)}`
}
function inDate(iso: string, d: IntelDate) {
  const t = new Date(iso).getTime()
  if ('preset' in d) return DATA_NOW - t <= presetDays[d.preset] * DAY
  return t >= new Date(`${d.from}T00:00:00`).getTime() && t <= new Date(`${d.to}T23:59:59`).getTime()
}

/** Green sparkline of a KPI card. */
function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 288, 22 - ((v - min) / (max - min || 1)) * 18])
  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = pts[i - 1]
    const cx = (px + x) / 2
    return `${acc} C${cx},${py} ${cx},${y} ${x},${y}`
  }, '')
  return (
    <svg viewBox="0 0 288 26" preserveAspectRatio="none" className="h-6 w-full" aria-hidden>
      <path d={d} fill="none" stroke="var(--tone-green-solid)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Figma: "KPI Card" on Threat Intelligence — label, value, green trend line. */
export function IntelKpiCard({ kpi, index = 0 }: { kpi?: IntelKpi; index?: number }) {
  return (
    <div className="animate-enter stagger flex flex-col gap-3 rounded-xl border border-[var(--tone-blue-border)] bg-alpha-50 px-4 pt-4 pb-3 backdrop-blur-[6px]" style={{ ['--i' as string]: index }}>
      <span className="text-xs text-fg-muted">{kpi?.label}</span>
      {kpi ? (
        <>
          <span className="text-xl font-bold">
            <AnimatedNumber value={kpi.value} />
          </span>
          <Sparkline data={kpi.trend} />
        </>
      ) : (
        <>
          <span className="skeleton h-7 w-28 rounded-md" />
          <span className="skeleton mt-1 h-2 w-3/4 rounded-full" />
        </>
      )}
    </div>
  )
}

function Chip({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  return (
    <span className="animate-pop inline-flex h-8 items-center gap-1 rounded-md border border-line-brand bg-inset px-3 text-xs">
      <span className="text-fg-muted">{label}:</span>
      <span className="font-medium">{value}</span>
      <button type="button" onClick={onRemove} aria-label={`Remove filter ${label}: ${value}`} className="ml-1 text-fg-secondary hover:text-fg">
        <Icon icon={Cancel01Icon} size={14} />
      </button>
    </span>
  )
}

const coverages: Coverage[] = ['covered', 'partial', 'none']

/** Legend toggle: checkbox + coverage chip; shows or hides those cards. */
function LegendToggle({ c, on, onToggle }: { c: Coverage; on: boolean; onToggle: () => void }) {
  const tone = coverageTone[c]
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="flex items-center gap-3 rounded-md">
      <Checkbox checked={on} />
      <span
        className={cn('inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-opacity', !on && 'opacity-50')}
        style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone === 'gray' ? 'gray' : tone}-fg)` }}
      >
        <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} aria-hidden />
        {coverageLabel[c]}
      </span>
    </button>
  )
}

/**
 * Figma: "Pattern / Threat Intel / MITRE matrix page" (340:2394) — five KPI cards, MITRE ATT&CK toolbar
 * (search by technique, Filters ▾, Export ▾), coverage legend toggles, filter chips ([1.2]), tactic header
 * row (selected tactic underlined) and the technique matrix (one column per tactic, scrolls sideways).
 * Expanding a card ([2]) → Show Rules opens the drawer ([3]) through `onShowRules`.
 */
export function MitreMatrixPage({
  onShowRules,
  initialFilters = noIntelFilters,
  initialExpanded,
  children,
}: {
  onShowRules: (t: Technique) => void
  initialFilters?: IntelFilters
  initialExpanded?: string
  /** Overlays (the drawer) rendered with the page's data. */
  children?: (data: { techniques: Technique[]; tactics: { id: string; name: string }[] } | undefined) => ReactNode
}) {
  const fetchCoverage = useCallback(() => api.threatIntel.coverage(), [])
  const q = useMockQuery(fetchCoverage)
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(initialFilters)
  const [shown, setShown] = useState<Record<Coverage, boolean>>({ covered: true, partial: true, none: true })
  const [expanded, setExpanded] = useState<string | undefined>(initialExpanded)
  const [selected, setSelected] = useState('TA0004')
  const [exporting, setExporting] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  const data = q.data
  const visibleTactics = useMemo(() => (data ? data.tactics.filter((t) => !filters.tactics.length || filters.tactics.includes(t.id)) : []), [data, filters.tactics])
  const byTactic = useMemo(() => {
    const m = new Map<string, Technique[]>()
    if (!data) return m
    const s = query.trim().toLowerCase()
    for (const t of data.techniques) {
      if (!shown[coverageOf(t)]) continue
      if (filters.severities.length && !filters.severities.includes(t.severity)) continue
      if (filters.date && !inDate(t.lastSeen, filters.date)) continue
      if (s && !`${t.name} ${t.id} ${t.subTechniques.join(' ')}`.toLowerCase().includes(s)) continue
      m.set(t.tacticId, [...(m.get(t.tacticId) ?? []), t])
    }
    return m
  }, [data, query, shown, filters])
  const visibleCount = visibleTactics.reduce((n, t) => n + (byTactic.get(t.id)?.length ?? 0), 0)

  const hasChips = filters.tactics.length > 0 || filters.severities.length > 0 || !!filters.date
  const reset = () => setFilters(noIntelFilters)

  const onExport = async (f: ExportFormat) => {
    setExporting(true)
    try {
      await api.threatIntel.exportCoverage(f)
      toast({ tone: 'success', title: 'Export started', body: 'We’ll download the MITRE ATT&CK coverage file when it’s ready.' })
    } catch {
      toast({ tone: 'error', title: 'Couldn’t export coverage', body: 'Something went wrong. Try again in a moment.' })
    } finally {
      setExporting(false)
    }
  }

  const selectTactic = (id: string, i: number) => {
    setSelected(id)
    scroller.current?.scrollTo({ left: Math.max(0, i * 239 - 3 * 239), behavior: 'smooth' })
  }

  const loading = q.status === 'loading'
  const tacticName = (id: string) => data?.tactics.find((t) => t.id === id)?.name ?? id

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="grid grid-cols-5 gap-[30px]">
        {(data?.kpis ?? Array.from({ length: 5 }, () => undefined)).map((k, i) => (
          <IntelKpiCard key={k?.id ?? i} kpi={k} index={i} />
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-6">
          <div className="flex min-h-[72px] flex-1 items-center gap-4 rounded-[20px] border border-[var(--table-border)] bg-alpha-50 px-5 py-3">
            <h2 className="text-lg font-medium whitespace-nowrap">
              MITRE ATT&amp;CK <span className="font-normal text-fg-secondary">( {data?.tactics.length ?? 14} )</span>
            </h2>
            <label className="ml-auto flex h-10 w-80 items-center gap-2 border-l border-line pl-4 text-fg-muted">
              <Icon icon={Search01Icon} size={20} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by technique name"
                aria-label="Search by technique name"
                disabled={q.status !== 'success'}
                className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="hover:text-fg">
                  <Icon icon={Cancel01Icon} size={16} />
                </button>
              )}
            </label>
            <div className="flex items-center gap-1 border-l border-line pl-3">
              <IntelFilterMenu tactics={data?.tactics ?? []} value={filters} onChange={setFilters} disabled={q.status !== 'success'} />
            </div>
            <div className="flex items-center border-l border-line pl-3">
              <ExportMenu onExport={onExport} busy={exporting} disabled={q.status !== 'success'} />
            </div>
          </div>
          <div className="flex items-center gap-6" aria-label="Coverage legend">
            {coverages.map((c) => (
              <LegendToggle key={c} c={c} on={shown[c]} onToggle={() => setShown((s) => ({ ...s, [c]: !s[c] }))} />
            ))}
          </div>
        </div>

        {hasChips && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 pt-2 pb-4" aria-label="Applied filters">
            {filters.tactics.map((id) => (
              <Chip key={id} label="Technique" value={tacticName(id)} onRemove={() => setFilters((f) => ({ ...f, tactics: f.tactics.filter((x) => x !== id) }))} />
            ))}
            {filters.date && <Chip label="Date" value={dateLabel(filters.date)} onRemove={() => setFilters((f) => ({ ...f, date: null }))} />}
            {filters.severities.map((s) => (
              <Chip
                key={s}
                label="Severity"
                value={severityOptions.find((o) => o.value === s)!.label}
                onRemove={() => setFilters((f) => ({ ...f, severities: f.severities.filter((x) => x !== s) }))}
              />
            ))}
            <button type="button" onClick={reset} className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-error uppercase hover:underline">
              <Icon icon={Cancel01Icon} size={14} /> Reset
            </button>
          </div>
        )}
      </div>

      {q.status === 'error' && (
        <StateMessage
          icon={Alert02Icon}
          tone="error"
          title="We couldn’t calculate your coverage"
          body="Something went wrong on our side. Try again."
          action={
            <Button variant="secondary" onClick={q.refetch}>
              Retry
            </Button>
          }
        />
      )}
      {q.status === 'success' && data!.techniques.length === 0 && (
        <StateMessage icon={Shield01Icon} title="No coverage data yet" body="Coverage shows up once your first data sources start sending logs to Cognna." />
      )}
      {q.status === 'success' && data!.techniques.length > 0 && visibleCount === 0 && (
        <StateMessage
          icon={SearchRemoveIcon}
          title={query ? `No techniques match “${query}”` : 'No techniques match these filters'}
          body={query ? 'Check the spelling or search by another technique name.' : 'Clear or change the filters and coverage toggles to see more.'}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('')
                reset()
                setShown({ covered: true, partial: true, none: true })
              }}
            >
              Reset
            </Button>
          }
        />
      )}

      {(loading || (q.status === 'success' && visibleCount > 0)) && (
        <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-3">
          <div className="flex w-max flex-col gap-6">
            <div className="flex gap-2" role="tablist" aria-label="Tactics">
              {(loading ? Array.from({ length: 14 }, (_, i) => ({ id: String(i), name: '' })) : visibleTactics).map((t, i) => {
                const on = t.id === selected
                const n = byTactic.get(t.id)?.length ?? 0
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    disabled={loading}
                    onClick={() => selectTactic(t.id, i)}
                    className={cn(
                      'flex h-12 w-[231px] items-center justify-center gap-2 border-b-2 text-sm transition-colors',
                      on ? 'border-[var(--tone-blue-solid)] font-medium text-fg' : 'border-transparent text-fg-muted hover:text-fg',
                    )}
                  >
                    {loading ? (
                      <span className="skeleton h-3 w-32 rounded-full" />
                    ) : (
                      <>
                        {t.name}
                        <span className={cn('rounded-full px-1.5 text-2xs font-medium', on ? 'bg-primary text-fg' : 'bg-control-hover text-fg-secondary')}>{n}</span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="flex items-start gap-2">
              {loading
                ? Array.from({ length: 7 }, (_, c) => (
                    <div key={c} className="flex w-[231px] flex-col gap-2">
                      {Array.from({ length: 8 }, (_, i) => (
                        <TechniqueCardSkeleton key={i} i={i + c} />
                      ))}
                    </div>
                  ))
                : visibleTactics.map((tac) => (
                    <div key={tac.id} className="flex w-[231px] flex-col gap-2" role="list" aria-label={tac.name}>
                      {(byTactic.get(tac.id) ?? []).map((t) => (
                        <div role="listitem" key={t.id}>
                          <TechniqueCard
                            technique={t}
                            expanded={expanded === t.id}
                            onToggle={() => setExpanded((e) => (e === t.id ? undefined : t.id))}
                            onShowRules={() => onShowRules(t)}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
            </div>
          </div>
        </div>
      )}
      {children?.(data)}
    </div>
  )
}
