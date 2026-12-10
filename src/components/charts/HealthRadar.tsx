import { useId } from 'react'
import { ArrowDown02Icon, ArrowRight01Icon, ArrowUp02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { useTween } from '@/lib/motion'
import { riskLabel, riskLevel, type RiskLevel } from '@/lib/risk'

/**
 * Figma: "Chart / Health radar" (DS 402:495454; instance "Cognna Score" in Dashboard UI v4 230:33957).
 * The Cognna risk score 0–100, shown first after login. 455 × 455, scale runs clockwise from
 * 0 at the bottom (Low marker) → 25 left (Medium) → 50 top (High) → 75 right (Critical).
 *
 * Rebuilt in SVG (Figma ships baked PNG/SVG layers per level) so the colour comes from tokens
 * and every layer can move:
 *  - value arc + glow sweep from 0 to the score while the number counts up,
 *  - the dashed ring and the tick ring rotate slowly in opposite directions,
 *  - the highlight wedge follows the knob, the core disc breathes,
 *  - all of it stops under prefers-reduced-motion.
 */
/**
 * Accent = arc, dashes, glow. Core = disc fill. Low is brand blue with the cyan series
 * colour in Figma (not green) — kept as designed.
 */
const palette: Record<RiskLevel, { accent: string; core: string }> = {
  low: { accent: 'var(--chart-2)', core: 'var(--primary)' },
  medium: { accent: 'var(--severity-medium-solid)', core: 'var(--severity-medium-solid)' },
  high: { accent: 'var(--severity-high-solid)', core: 'var(--severity-high-solid)' },
  critical: { accent: 'var(--severity-critical-solid)', core: 'var(--severity-critical-solid)' },
}

const SIZE = 455
const CX = 227.5
const CY = 232

const toRad = (deg: number) => (deg * Math.PI) / 180
/** Score → SVG angle (deg, clockwise from +x). 0 = bottom (90°). */
const angleOf = (v: number) => 90 + v * 3.6
const pt = (r: number, deg: number) => [CX + r * Math.cos(toRad(deg)), CY + r * Math.sin(toRad(deg))]

function arcPath(r: number, a0: number, a1: number) {
  const [x0, y0] = pt(r, a0)
  const [x1, y1] = pt(r, a1)
  const large = a1 - a0 > 180 ? 1 : 0
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`
}

function wedgePath(r0: number, r1: number, a0: number, a1: number) {
  const [ax, ay] = pt(r1, a0)
  const [bx, by] = pt(r1, a1)
  const [cx, cy] = pt(r0, a1)
  const [dx, dy] = pt(r0, a0)
  const large = a1 - a0 > 180 ? 1 : 0
  return `M ${ax} ${ay} A ${r1} ${r1} 0 ${large} 1 ${bx} ${by} L ${cx} ${cy} A ${r0} ${r0} 0 ${large} 0 ${dx} ${dy} Z`
}

const markers: { v: number; level: RiskLevel }[] = [
  { v: 0, level: 'low' },
  { v: 25, level: 'medium' },
  { v: 50, level: 'high' },
  { v: 75, level: 'critical' },
]

export function HealthRadar({
  score,
  delta,
  period = 'last 7 days',
  title = 'COGNNA SCORE',
  onDetails,
}: {
  score: number
  /** % change vs the previous period; negative = risk went down. */
  delta: number
  period?: string
  title?: string
  onDetails?: () => void
}) {
  const id = useId().replace(/:/g, '')
  const level = riskLevel(score)
  const { accent, core } = palette[level]
  const v = useTween(score, { duration: 1600, delay: 150 })
  const a = angleOf(Math.max(0.01, v))
  const [kx, ky] = pt(135, a)
  const down = delta < 0

  return (
    <div className="relative size-[455px] shrink-0 select-none">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="absolute inset-0">
        <defs>
          <radialGradient id={`${id}-outer`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--text-primary)" stopOpacity="0.05" />
            <stop offset="100%" stopColor="var(--text-primary)" stopOpacity="0.015" />
          </radialGradient>
          <linearGradient id={`${id}-core`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={core} stopOpacity="0.95" />
            <stop offset="100%" stopColor={core} stopOpacity="0.18" />
          </linearGradient>
          <radialGradient id={`${id}-coreShine`} cx="50%" cy="15%" r="70%">
            <stop offset="0%" stopColor="var(--text-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--text-primary)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-wedge`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--text-primary)" stopOpacity="0.09" />
            <stop offset="100%" stopColor="var(--text-primary)" stopOpacity="0.03" />
          </linearGradient>
          <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* Outer bezel */}
        <circle cx={CX} cy={CY} r={177} fill={`url(#${id}-outer)`} stroke="var(--text-primary)" strokeOpacity="0.08" />
        {/* Highlight wedge that follows the knob */}
        <path d={wedgePath(142, 177, a - 42, a + 12)} fill={`url(#${id}-wedge)`} />
        {/* Ring well */}
        <circle cx={CX} cy={CY} r={142.5} fill="var(--surface-page)" fillOpacity="0.55" stroke="var(--text-primary)" strokeOpacity="0.1" />

        {/* Value glow + arc */}
        <path d={arcPath(135, 90, a)} fill="none" stroke={accent} strokeWidth={22} strokeLinecap="round" opacity={0.45} filter={`url(#${id}-blur)`} />
        <path d={arcPath(135, 90, a)} fill="none" stroke={accent} strokeWidth={4} strokeLinecap="round" />

        {/* Dashed ring (slow spin) */}
        <g className="animate-spin-slow" style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <circle cx={CX} cy={CY} r={127} fill="none" stroke={accent} strokeWidth={2} strokeDasharray="16 9" strokeLinecap="round" opacity={0.9} />
        </g>
        {/* Tick ring (counter spin) */}
        <g className="animate-spin-slower" style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <circle cx={CX} cy={CY} r={112} fill="none" stroke="var(--text-primary)" strokeOpacity="0.38" strokeWidth={12} strokeDasharray="1 2.4" />
        </g>
        <circle cx={CX} cy={CY} r={117.7} fill="none" stroke="var(--text-primary)" strokeOpacity="0.08" />

        {/* Core disc */}
        <g className="origin-center">
          <circle cx={CX} cy={CY} r={99} fill="var(--surface-page)" />
          <circle cx={CX} cy={CY} r={99} fill={`url(#${id}-core)`} />
          <circle cx={CX} cy={CY} r={99} fill={`url(#${id}-coreShine)`} />
        </g>

        {/* Knob */}
        <circle cx={kx} cy={ky} r={13} fill={accent} opacity={0.55} filter={`url(#${id}-soft)`} className="animate-breathe" style={{ transformOrigin: `${kx}px ${ky}px` }} />
        <circle cx={kx} cy={ky} r={5} fill="var(--text-primary)" />
      </svg>

      {/* Severity markers + scale labels */}
      {markers.map((m) => {
        const [x, y] = pt(158, angleOf(m.v))
        const [lx, ly] = pt(206, angleOf(m.v))
        return (
          <span key={m.v} aria-hidden>
            <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
              <SeverityIcon level={m.level} />
            </span>
            <span
              className="absolute -translate-x-1/2 -translate-y-1/2 text-base font-medium text-fg-muted"
              style={{ left: lx, top: ly }}
            >
              {m.v}
            </span>
          </span>
        )
      })}

      {/* Centre content */}
      <div
        className="absolute flex w-[170px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-center"
        style={{ left: CX, top: CY }}
      >
        <div className="flex flex-col items-center">
          <span className="text-2xs font-medium uppercase">{title}</span>
          <span className="font-bold" aria-live="polite">
            <span className="text-4xl tabular-nums" aria-hidden>
              {Math.round(v)}
            </span>
            <span className="sr-only">{score}</span>
            <span className="text-base">/100</span>
          </span>
          <span className="text-sm font-bold">{riskLabel[level]}</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={onDetails}
            aria-label={`Score ${down ? 'down' : 'up'} ${Math.abs(delta)}% than ${period}. Score details`}
            className="group flex items-center gap-1 rounded-[14px] bg-control-hover px-[5px] py-0.5 text-xs font-medium transition-colors hover:bg-[var(--ui-track-strong)]"
          >
            <Icon icon={down ? ArrowDown02Icon : ArrowUp02Icon} size={14} />
            {Math.abs(delta).toFixed(2)}%
            <Icon icon={ArrowRight01Icon} size={14} className="transition-transform group-hover:translate-x-0.5" />
          </button>
          <span className="text-2xs">Than {period}</span>
        </div>
      </div>
    </div>
  )
}

/** Empty (new tenant): rings only, score 0, no arc. */
export function HealthRadarEmpty({ title = 'COGNNA SCORE' }: { title?: string }) {
  return (
    <div className="relative size-[455px] shrink-0">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="absolute inset-0">
        <circle cx={CX} cy={CY} r={124} fill="var(--chart-2)" fillOpacity="0.06" stroke="var(--text-primary)" strokeOpacity="0.08" />
        <circle cx={CX} cy={CY} r={102} fill="var(--surface-page)" fillOpacity="0.5" stroke="var(--text-primary)" strokeOpacity="0.06" />
        {[0, 90, 180, 270].map((d) => {
          const [x0, y0] = pt(56, d)
          const [x1, y1] = pt(124, d)
          return <line key={d} x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--text-primary)" strokeOpacity="0.08" />
        })}
        <g className="animate-spin-slow" style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <circle cx={CX} cy={CY} r={56} fill="none" stroke="var(--chart-2)" strokeOpacity="0.8" strokeWidth={2} strokeDasharray="14 8" />
        </g>
      </svg>
      {markers.map((m) => {
        const [x, y] = pt(124, angleOf(m.v))
        const [lx, ly] = pt(146, angleOf(m.v))
        return (
          <span key={m.v} aria-hidden>
            <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
              <SeverityIcon level={m.level} />
            </span>
            <span className="absolute -translate-x-1/2 -translate-y-1/2 text-base font-medium text-fg-muted" style={{ left: lx, top: ly }}>
              {m.v}
            </span>
          </span>
        )
      })}
      <div className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: CX, top: CY }}>
        <span className="text-2xs font-medium uppercase">{title}</span>
        <span className="text-4xl font-bold">0</span>
        <span className="sr-only">Not enough data yet</span>
      </div>
    </div>
  )
}

/** Loading: Chart / Gauge loading — semicircle track that shimmers, "—/100 Loading…". */
export function HealthRadarLoading({ title = 'COGNNA SCORE' }: { title?: string }) {
  const r = 100
  return (
    <div role="status" aria-label="Loading score" className="flex h-[455px] w-[455px] flex-col items-center justify-center gap-6">
      <span className="text-xs font-medium tracking-wider text-fg-muted uppercase">{title}</span>
      <div className="relative h-[130px] w-[240px]">
        <svg width="240" height="130" viewBox="0 0 240 130" aria-hidden>
          <path d={`M 20 120 A ${r} ${r} 0 0 1 220 120`} fill="none" stroke="var(--ui-control)" strokeWidth="20" />
          <path
            d={`M 20 120 A ${r} ${r} 0 0 1 220 120`}
            fill="none"
            stroke="var(--ui-control-hover)"
            strokeWidth="20"
            strokeDasharray="60 260"
            className="[animation:radar-scan_1.6s_ease-in-out_infinite]"
          />
        </svg>
        <span className="absolute bottom-0 left-[14px] text-sm text-fg-muted">0</span>
        <span className="absolute right-[4px] bottom-0 text-sm text-fg-muted">100</span>
        <span className="absolute inset-x-0 bottom-4 flex flex-col items-center">
          <span className="text-2xl font-bold">
            —<span className="text-base font-normal text-fg-muted">/100</span>
          </span>
          <span className="text-sm text-fg-muted">Loading…</span>
        </span>
      </div>
    </div>
  )
}
