import { createRef, useCallback, useRef, useState, type RefObject } from 'react'
import { AlertCircleIcon, AiChipIcon, FlashIcon } from '@hugeicons/core-free-icons'
import { HealthRadar, HealthRadarEmpty, HealthRadarLoading } from '@/components/charts/HealthRadar'
import { SidePanel } from '@/components/layout/SidePanel'
import { Icon } from '@/components/ui/Icon'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { dateRanges, homeKpis, type DateRange, type HomeKpi, type HomeKpiId } from '@/mocks/data/home'
import { currentRole } from '@/mocks/session'
import { AskAiBar } from '@/patterns/home/AskAiBar'
import { CognnaAiPanel } from '@/patterns/home/CognnaAiPanel'
import { DateRangeFilter } from '@/patterns/home/DateRangeFilter'
import { HomeKpiCard, HomeKpiCardError, HomeKpiCardSkeleton } from '@/patterns/home/HomeKpiCard'
import { InsightCard, InsightCardSkeleton, InsightViewAllCard } from '@/patterns/home/InsightCard'
import { KpiDetailPopover } from '@/patterns/home/KpiDetailPopover'
import { OrgRiskChart } from '@/patterns/home/OrgRiskChart'

/**
 * Figma: "Home / Overview — DS v4" (Dashboard UI v4, 220:2) → "Pattern / Home / Overview" (220:2423).
 * First page after sign-in. Client sees the Cognna Score radar; MSSP (and Super) see the average
 * risk of all organizations with a risk filter. KPI cards open their chart in a Popover beside the
 * card; the Ask AI bar opens the Cognna AI panel (push); View all opens every recommendation.
 * The date range applies to all KPIs, the score and insights. Every block loads, empties and
 * fails on its own (?state=loading|empty|error, ?risk=low|medium|high|critical, ?ai=error).
 */
export function HomePage() {
  const role = currentRole()
  const isClient = role === 'client'
  const [range, setRange] = useState<DateRange>('7d')
  const period = dateRanges.find((r) => r.id === range)!.period
  const [openKpi, setOpenKpi] = useState<HomeKpiId | null>(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [ask, setAsk] = useState<{ q: string; n: number } | null>(null)
  const [allInsights, setAllInsights] = useState(false)

  const kpis = useMockQuery(useCallback(() => api.getHomeKpis(range), [range]))
  const score = useMockQuery(useCallback(() => api.getCognnaScore(range), [range]))
  const orgRisk = useMockQuery(useCallback(() => api.getOrgRisk(range), [range]))
  const insights = useMockQuery(api.getInsights)
  const hero = isClient ? score : orgRisk

  const askAi = (q: string) => {
    setAiOpen(true)
    setAsk((a) => ({ q, n: (a?.n ?? 0) + 1 }))
  }

  const closeKpi = useCallback(() => setOpenKpi(null), [])
  const closeAi = useCallback(() => setAiOpen(false), [])
  const closeInsights = useCallback(() => setAllInsights(false), [])

  return (
    <>
      <div
        className="flex flex-col gap-10 transition-[margin] duration-300 ease-[var(--ease-out-expo)]"
        style={{ marginRight: aiOpen ? 'var(--layout-drawer-width)' : 0 }}
      >
        {/* Top */}
        <div className="flex items-center gap-6">
          <div className="h-[100px] min-w-0 flex-1" aria-hidden />
          <AskAiBar
            placeholder={isClient ? 'Ask COGNNA AI …' : 'Ask COGNNA AI Agent …'}
            onAsk={askAi}
            onOpen={() => setAiOpen(true)}
          />
          <div className="flex min-w-0 flex-1 justify-end">
            <DateRangeFilter
              value={range}
              onChange={(r) => {
                setOpenKpi(null)
                setRange(r)
              }}
            />
          </div>
        </div>

        <h1 className="sr-only">Home overview</h1>

        {/* KPIs + hero */}
        <div className="grid grid-cols-[minmax(0,360px)_minmax(455px,1fr)_minmax(0,360px)] items-center gap-6">
          <KpiColumn column="left" query={kpis} openKpi={openKpi} setOpenKpi={setOpenKpi} onClose={closeKpi} range={range} offset={0} />
          <section aria-label={isClient ? 'Cognna Score' : 'Average risk of all organizations'} className="flex min-h-[600px] flex-col items-center justify-center gap-3">
            {hero.status === 'loading' && <HealthRadarLoading title={isClient ? 'COGNNA SCORE' : 'AVG RISK SCORE'} />}
            {hero.status === 'error' && <ChartError onRetry={hero.refetch} title={isClient ? 'COGNNA SCORE' : 'AVG RISK SCORE'} />}
            {hero.status === 'success' && !hero.data && <HealthRadarEmpty title={isClient ? 'COGNNA SCORE' : 'AVG RISK SCORE'} />}
            {isClient && score.status === 'success' && score.data && (
              <HealthRadar
                key={range}
                score={score.data.score}
                delta={score.data.delta}
                period={period}
                onDetails={() => askAi('Explain my Cognna score')}
              />
            )}
            {!isClient && orgRisk.status === 'success' && orgRisk.data && (
              <OrgRiskChart data={orgRisk.data} period={period} animateKey={range} />
            )}
          </section>
          <KpiColumn column="right" query={kpis} openKpi={openKpi} setOpenKpi={setOpenKpi} onClose={closeKpi} range={range} offset={4} />
        </div>

        {/* AI Insights */}
        <section aria-labelledby="ai-insights" className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <Icon icon={FlashIcon} size={24} />
            <h2 id="ai-insights" className="text-2xl leading-10 font-bold">
              AI Insights
            </h2>
            <span className="inline-flex h-6 items-center rounded-md bg-[var(--tone-yellow-bg)] px-2 text-xs font-medium text-[var(--tone-yellow-fg)]">
              Beta
            </span>
          </div>
          {insights.status === 'loading' && (
            <div className="grid grid-cols-3 gap-6" aria-busy aria-label="Loading insights">
              {[0, 1, 2].map((i) => (
                <InsightCardSkeleton key={i} />
              ))}
            </div>
          )}
          {insights.status === 'error' && (
            <div role="alert" className="animate-enter flex items-start gap-3 rounded-lg border border-error-border bg-error-bg p-4">
              <Icon icon={AlertCircleIcon} size={16} className="mt-0.5 text-error" />
              <div className="flex flex-col items-start gap-2">
                <p className="text-sm font-bold">Couldn’t load this section</p>
                <p className="text-xs text-fg-secondary">The request timed out after 30 s. Retry, or check the Data Stream status if it keeps failing.</p>
                <button type="button" onClick={insights.refetch} className="h-8 rounded-md bg-primary px-3 text-xs font-medium hover:bg-primary-hover">
                  Retry
                </button>
              </div>
            </div>
          )}
          {insights.status === 'success' && insights.data.length === 0 && (
            <div className="animate-enter flex flex-col items-center gap-2 py-10 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-[var(--ai-bg)] text-[var(--ai-fg)]">
                <Icon icon={AiChipIcon} size={32} className="animate-breathe" />
              </span>
              <p className="text-sm font-bold">No insights yet</p>
              <p className="max-w-[460px] text-xs text-fg-secondary">
                Cognna needs 24 hours of telemetry to suggest improvements. Connect more sources to speed this up.
              </p>
            </div>
          )}
          {insights.status === 'success' && insights.data.length > 0 && (
            <div className={cn('grid gap-6', aiOpen ? 'grid-cols-2' : 'grid-cols-3')}>
              {insights.data.slice(0, 5).map((ins, i) => (
                <InsightCard key={ins.id} insight={ins} index={i} />
              ))}
              <InsightViewAllCard index={5} onViewAll={() => setAllInsights(true)} />
            </div>
          )}
        </section>
      </div>

      {aiOpen && <CognnaAiPanel ask={ask} onClose={closeAi} />}

      {allInsights && insights.status === 'success' && (
        <SidePanel
          title="AI Insights"
          subtitle={`${insights.data.length} recommendations · ${dateRanges.find((r) => r.id === range)!.label}`}
          onClose={closeInsights}
        >
          <div className="flex flex-col gap-4">
            {[...insights.data]
              .sort((a, b) => order[a.impact] - order[b.impact])
              .map((ins, i) => (
                <InsightCard key={ins.id} insight={ins} index={i} wide />
              ))}
          </div>
        </SidePanel>
      )}
    </>
  )
}

const order = { Critical: 0, High: 1, Medium: 2, Low: 3 } as const

function KpiColumn({
  column,
  query,
  openKpi,
  setOpenKpi,
  onClose,
  range,
  offset,
}: {
  column: 'left' | 'right'
  query: ReturnType<typeof useMockQuery<HomeKpi[]>>
  openKpi: HomeKpiId | null
  setOpenKpi: (id: HomeKpiId | null) => void
  onClose: () => void
  range: DateRange
  offset: number
}) {
  const container = useRef<HTMLDivElement>(null)
  // One stable ref object per card, so the popover's focus/dismiss effects run once per open.
  const [anchors] = useState(
    () => Object.fromEntries(homeKpis.map((k) => [k.id, createRef<HTMLButtonElement>()])) as Record<HomeKpiId, RefObject<HTMLButtonElement | null>>,
  )
  const placeholders = homeKpis.filter((k) => k.column === column)
  const items = query.status === 'success' ? query.data.filter((k) => k.column === column) : []
  const open = items.find((k) => k.id === openKpi)
  return (
    <div ref={container} className="relative flex flex-col gap-4">
      {query.status === 'loading' && placeholders.map((k) => <HomeKpiCardSkeleton key={k.id} kpi={k} />)}
      {query.status === 'error' && placeholders.map((k) => <HomeKpiCardError key={k.id} kpi={k} />)}
      {items.map((k, i) => (
        <HomeKpiCard
          key={k.id}
          ref={anchors[k.id]}
          kpi={k}
          index={offset + i}
          open={openKpi === k.id}
          onToggle={() => setOpenKpi(openKpi === k.id ? null : k.id)}
        />
      ))}
      {open && (
        <KpiDetailPopover
          key={open.id}
          kpi={open}
          range={range}
          anchor={anchors[open.id]}
          container={container}
          onClose={onClose}
        />
      )}
    </div>
  )
}

function ChartError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div role="alert" className="animate-enter flex flex-col items-center gap-3 text-center">
      <span className="mb-10 text-xs font-medium tracking-wider text-fg-muted uppercase">{title}</span>
      <Icon icon={AlertCircleIcon} size={32} className="text-error" />
      <p className="text-xl font-medium">Couldn’t load this chart</p>
      <p className="text-base text-fg-secondary">The analytics service timed out (504). Your filters are kept.</p>
      <button type="button" onClick={onRetry} className="h-12 rounded-lg border border-primary px-6 text-lg font-medium transition-colors hover:bg-control-hover">
        Retry
      </button>
    </div>
  )
}
