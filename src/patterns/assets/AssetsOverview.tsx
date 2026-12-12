import { Calendar03Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { DeltaBadge } from '@/components/charts/DeltaBadge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { timeRanges, type OverviewKpi, type TimeRange } from '@/mocks/discover/assets'
import { ChoiceMenu } from './menus'
import { Anchored } from './parts'

function Sparkline({ series, good }: { series: number[]; good: boolean }) {
  const w = 288
  const h = 24
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const pts = series.map((v, i) => `${(i / (series.length - 1)) * w},${h - 2 - ((v - min) / span) * (h - 4)}`)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" aria-hidden className="max-w-[288px]">
      <polyline points={pts.join(' ')} fill="none" stroke={good ? 'var(--tone-green-solid)' : 'var(--tone-red-solid)'} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

const card = 'flex flex-col gap-3 rounded-xl border border-[var(--tone-blue-border)] bg-alpha-50 p-4'

/**
 * Figma: "Pattern / Assets / Overview" (instance 265:50867 in [1]) — "Assets overview" header with the
 * "Since last session" time range ([3.8] 267:13494) and four KPI cards: Total, Protected, Not Protected,
 * Recently added (value, delta vs period, trend line). Loading [1.1] skeletons, error [1.3] retry.
 */
export function AssetsOverview({
  status,
  kpis,
  range,
  onRange,
  onRetry,
}: {
  status: 'loading' | 'error' | 'success'
  kpis?: OverviewKpi[]
  range: TimeRange
  onRange: (r: TimeRange) => void
  onRetry: () => void
}) {
  const r = timeRanges.find((x) => x.id === range)!
  const period = range === 'session' ? 'last session' : r.label.toLowerCase().replace('last ', 'previous ')
  return (
    <section
      aria-labelledby="assets-overview"
      className="animate-enter overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50"
    >
      <header
        className="flex h-[72px] items-center gap-4 border-b border-line px-6"
        style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}
      >
        <h2 id="assets-overview" className="flex-1 text-base font-medium">
          Assets overview
        </h2>
        <Anchored
          align="end"
          trigger={({ open, toggle, ref }) => (
            <span ref={ref} className="flex">
              <Button
                variant="secondary"
                className="border-[var(--tone-blue-solid)]"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
                leftIcon={<Icon icon={Calendar03Icon} size={18} />}
              >
                {r.label}
              </Button>
            </span>
          )}
        >
          {({ close }) => (
            <ChoiceMenu
              label="Time range"
              items={timeRanges}
              value={range}
              onSelect={(v) => {
                onRange(v)
                close()
              }}
            />
          )}
        </Anchored>
      </header>
      <div className="grid grid-cols-4 gap-6 p-6">
        {status === 'loading' &&
          ['Total', 'Protected', 'Not Protected', 'Recently added'].map((l) => (
            <div key={l} className={card} aria-busy>
              <span className="text-xs text-fg-muted">{l}</span>
              <span className="skeleton h-6 w-24 rounded-sm" />
              <span className="skeleton h-6 w-full rounded-sm" />
              <span className="skeleton h-3 w-20 rounded-sm" />
            </div>
          ))}
        {status === 'error' && (
          <div className="col-span-4 flex h-[146px] items-center justify-center gap-4 text-sm text-fg-muted">
            Couldn’t load the overview.
            <Button variant="secondary" size="sm" leftIcon={<Icon icon={RefreshIcon} size={16} />} onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
        {status === 'success' &&
          (kpis?.length ? kpis : emptyKpis).map((k, i) => {
            const good = k.goodWhenDown ? k.delta <= 0 : k.delta >= 0
            return (
              <div key={k.id} className={`${card} animate-enter stagger lift`} style={{ ['--i' as string]: i }}>
                <span className="text-xs text-fg-muted">{k.label}</span>
                <span className="flex items-center gap-3">
                  <AnimatedNumber value={k.value} delay={150 + i * 70} className="text-2xl font-bold" />
                  {kpis?.length ? <DeltaBadge delta={k.delta} goodWhenDown={k.goodWhenDown} /> : null}
                </span>
                {kpis?.length ? <Sparkline series={k.series} good={good} /> : <span className="h-6" />}
                <span className="text-xs text-fg-muted">vs {period}</span>
              </div>
            )
          })}
      </div>
    </section>
  )
}

const emptyKpis: OverviewKpi[] = [
  { id: 'total', label: 'Total', value: 0, delta: 0, series: [] },
  { id: 'protected', label: 'Protected', value: 0, delta: 0, series: [] },
  { id: 'unprotected', label: 'Not Protected', value: 0, delta: 0, series: [] },
  { id: 'recent', label: 'Recently added', value: 0, delta: 0, series: [] },
]
