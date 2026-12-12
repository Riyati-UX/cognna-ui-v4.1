import { useEffect, useState } from 'react'
import { Alert02Icon, CancelCircleIcon, CheckmarkCircle02Icon, Clock01Icon, PlayIcon, Shield01Icon } from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import type { CaseRecord } from '@/mocks/respond/cases'
import { fmtDur, severityLabel } from './caseMeta'

const hms = (sec: number) => {
  const s = Math.max(0, Math.floor(Math.abs(sec)))
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`
}

function Tile({ label, value, tone, icon }: { label: string; value: string; tone?: string; icon?: IconSvgElement }) {
  return (
    <div className="flex flex-1 flex-col gap-1 rounded-lg bg-alpha-50 px-3 py-2.5">
      <span className="flex items-center gap-1 text-xs text-fg-secondary">
        {icon && <Icon icon={icon} size={12} />}
        {label}
      </span>
      <span className="text-sm font-bold" style={tone ? { color: `var(--tone-${tone}-fg)` } : undefined}>
        {value}
      </span>
    </div>
  )
}

/**
 * Figma: SLA block of "Pattern / Respond / Case drawer" — [2] on-track, [3.1] near-breach, [3.2] breached,
 * [3.3] on hold · MTTR locked, [3.4] reopened · MTTR locked, [3.5] closed · met, [3.6] closed · breached,
 * [3.7] not tracked. Running states count down every second.
 */
export function SlaCard({ c }: { c: CaseRecord }) {
  const s = c.sla
  const running = s.kind === 'on_track' || s.kind === 'near_breach' || s.kind === 'breached'
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setTick((x) => x + 1), 1000)
    return () => clearInterval(t)
  }, [running])

  const elapsedSec = s.elapsedMin * 60 + tick
  const leftSec = s.targetMin * 60 - elapsedSec
  const mttr = s.mttrMin ?? 0
  const metMttr = mttr <= s.targetMin
  const tone =
    s.kind === 'on_track' || s.kind === 'met'
      ? 'green'
      : s.kind === 'near_breach' || s.kind === 'hold'
        ? 'orange'
        : s.kind === 'breached' || s.kind === 'closed_breached'
          ? 'red'
          : s.kind === 'reopened'
            ? 'violet'
            : 'gray'
  const badge = {
    on_track: 'ON TRACK',
    near_breach: 'NEAR-BREACH',
    breached: 'SLA BREACHED',
    hold: 'ON HOLD · ACTION REQUIRED',
    reopened: 'MTTR LOCKED · REOPENED',
    met: `SLA MET — ${fmtDur(mttr)}`,
    closed_breached: `SLA BREACHED — ${fmtDur(mttr)}`,
    not_tracked: 'NOT TRACKED',
  }[s.kind]
  const title = s.kind === 'met' || s.kind === 'closed_breached' ? 'SLA Performance Summary' : s.kind === 'not_tracked' ? 'SLA Performance' : 'SLA Performance & Countdown'
  const pct = Math.min(100, (elapsedSec / (s.targetMin * 60)) * 100)

  return (
    <section
      aria-label={title}
      className="animate-enter flex flex-col gap-4 rounded-xl border p-5"
      style={{
        borderColor: tone === 'gray' ? 'var(--color-line)' : `var(--tone-${tone}-border)`,
        background: tone === 'gray' ? undefined : `linear-gradient(160deg, var(--tone-${tone}-bg), transparent 85%)`,
      }}
    >
      <header className="flex items-center gap-2">
        <Icon icon={Shield01Icon} size={20} />
        <h3 className="flex-1 text-sm font-medium">{title}</h3>
        <span
          className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium"
          style={{ color: `var(--tone-${tone}-fg)`, borderColor: `var(--tone-${tone}-border)`, background: 'var(--color-alpha-50)' }}
        >
          <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} />
          {badge}
        </span>
      </header>

      {s.kind === 'not_tracked' && <p className="text-sm text-fg-secondary">SLA not tracked for cases created before 1 Sep 2026.</p>}

      {running && (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-fg-secondary">{s.kind === 'breached' ? 'Overrun' : 'Time remaining'}</span>
            <p className="flex items-center gap-2 text-2xl font-bold tabular-nums" style={{ color: `var(--tone-${tone}-fg)` }} aria-live="off">
              <Icon icon={s.kind === 'breached' ? CancelCircleIcon : s.kind === 'near_breach' ? Alert02Icon : Clock01Icon} size={22} />
              {s.kind === 'breached' ? `SLA BREACHED (${hms(-leftSec)})` : `${hms(leftSec)} REMAINING`}
            </p>
          </div>
          <div className="relative h-1.5 w-[86%] rounded-full bg-control" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="SLA time used">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: `var(--tone-${tone}-solid)` }} />
            <span className="absolute top-[-2px] h-2.5 w-0.5 bg-fg-muted" style={{ left: '80%' }} aria-hidden />
          </div>
          <div className="flex gap-2">
            <Tile label="Elapsed" icon={PlayIcon} value={hms(elapsedSec)} tone={tone} />
            <Tile label={`SLA Target (${severityLabel[c.severity]})`} value={fmtDur(s.targetMin).replace(/ 00m$/, '')} />
            {s.kind === 'breached' ? (
              <Tile label="Overrun" value={hms(-leftSec)} tone="red" />
            ) : (
              <Tile label="Near-Breach At" value={`${fmtDur(s.targetMin * 0.8)} (80%)`} />
            )}
          </div>
        </>
      )}

      {(s.kind === 'hold' || s.kind === 'reopened') && (
        <>
          <p className="flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--tone-green-fg)' }}>
            <Icon icon={CheckmarkCircle02Icon} size={22} /> MTTR COMPLETED
            <span className="text-xs font-medium">
              — {fmtDur(mttr)} · {metMttr ? 'SLA MET' : 'SLA BREACHED'}
            </span>
          </p>
          <div className="flex gap-2">
            <Tile label="Total Elapsed" value={fmtDur(s.elapsedMin + (s.holdMin ?? 0))} />
            <Tile label={s.kind === 'reopened' ? 'Customer Hold (total)' : 'Customer Hold Time'} value={fmtDur(s.holdMin ?? 0)} tone="orange" />
            <Tile label="MTTR" value={fmtDur(mttr)} tone={metMttr ? 'green' : 'red'} />
          </div>
          {s.kind === 'reopened' && <p className="text-xs text-fg-secondary">Case was reopened. MTTR was recorded on the first move to On Hold / Closed and does not change.</p>}
        </>
      )}

      {(s.kind === 'met' || s.kind === 'closed_breached') && (
        <div className="flex gap-2">
          <Tile label="Total Duration" value={fmtDur(mttr + (s.holdMin ?? 0))} />
          <Tile label="Total Customer Hold" value={fmtDur(s.holdMin ?? 0)} />
          <Tile label="MTTR" value={fmtDur(mttr)} tone={s.kind === 'met' ? 'green' : 'red'} />
        </div>
      )}
    </section>
  )
}
