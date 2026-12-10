import { useRef, useState } from 'react'
import { ArrowDown01Icon, ArrowUp01Icon } from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { DonutChart } from '@/components/charts/DonutChart'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { OrgRiskSegment } from '@/mocks/data/home'

type Filter = 'all' | OrgRiskSegment['key']

/**
 * MSSP hero (Figma [2] 220:5229, [2.1] filter › High, [2.2] segment hover with "Chart / Tooltip").
 * Donut of organizations by risk level (severity colours), centre = average risk score of the
 * selection, filter chips under it. Hover a segment → others dim, tooltip follows the pointer,
 * centre shows that level. Click a segment or a chip → filter (chips are a radio group).
 */
export function OrgRiskChart({
  data,
  period,
  animateKey,
}: {
  data: { avgScore: number; organizations: number; delta: number; segments: OrgRiskSegment[] }
  period: string
  animateKey: unknown
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [hover, setHover] = useState<string | null>(null)
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null)
  const wrap = useRef<HTMLDivElement>(null)

  const focusKey = hover ?? (filter === 'all' ? null : filter)
  const seg = data.segments.find((s) => s.key === focusKey)
  const hovered = data.segments.find((s) => s.key === hover)
  const down = data.delta < 0

  return (
    <div className="animate-enter flex flex-col items-center gap-4">
      <p className="text-xs font-medium tracking-[0.12em] text-fg-secondary uppercase">
        Avg risk score · {data.organizations} organizations
      </p>
      <div
        ref={wrap}
        className="relative"
        onMouseMove={(e) => {
          const r = wrap.current!.getBoundingClientRect()
          setTip({ x: e.clientX - r.left, y: e.clientY - r.top })
        }}
        onMouseLeave={() => setTip(null)}
      >
        <DonutChart
          size={210}
          thickness={0.26}
          gapPx={3}
          label="Organizations by risk level"
          animateKey={animateKey}
          active={focusKey}
          onActiveChange={setHover}
          onSelect={(k) => setFilter((f) => (f === k ? 'all' : (k as Filter)))}
          data={[...data.segments].reverse().map((s) => ({
            key: s.key,
            label: `${s.label} risk`,
            value: s.orgs,
            color: `var(--severity-${s.key}-solid)`,
          }))}
          center={
            <>
              <AnimatedNumber value={seg ? seg.avgScore : data.avgScore} duration={600} className="text-3xl font-bold" />
              <span className="text-base text-fg-secondary">
                {seg ? `${seg.label} · ${seg.orgs} orgs` : 'Avg risk score'}
              </span>
            </>
          }
        />
        {hovered && tip && (
          <span
            role="tooltip"
            className="animate-pop pointer-events-none absolute z-10 rounded-md bg-tooltip px-3 py-2 text-xs font-medium whitespace-nowrap shadow-tooltip"
            style={{ left: tip.x + 14, top: tip.y - 52 }}
          >
            {hovered.label} risk · {hovered.orgs} organizations
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span
          className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium"
          style={{ background: `var(--tone-${down ? 'green' : 'red'}-bg)`, color: `var(--tone-${down ? 'green' : 'red'}-fg)` }}
        >
          <Icon icon={down ? ArrowDown01Icon : ArrowUp01Icon} size={16} />
          {Math.abs(data.delta).toFixed(2)}%
        </span>
        <span className="text-sm text-fg-secondary">vs {period}</span>
      </div>

      <div role="radiogroup" aria-label="Filter organizations by risk" className="flex gap-2">
        {(['all', ...data.segments.map((s) => s.key)] as Filter[]).map((k) => {
          const s = data.segments.find((x) => x.key === k)
          const selected = filter === k
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFilter(k)}
              onMouseEnter={() => k !== 'all' && setHover(k)}
              onMouseLeave={() => setHover(null)}
              className={cn(
                'flex h-10 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors duration-200',
                selected
                  ? 'border-primary bg-primary'
                  : 'border-[var(--tone-blue-border)] bg-alpha-50 hover:bg-selected-wash',
              )}
            >
              {s ? s.label : 'All'}
              <span className={cn('rounded-full px-1.5 py-0.5 text-2xs', selected ? 'bg-control-hover' : 'bg-inset')}>
                {s ? s.orgs : data.organizations}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
