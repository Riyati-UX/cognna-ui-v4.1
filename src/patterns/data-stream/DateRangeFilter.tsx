import { useState } from 'react'
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeftDoubleIcon,
  ArrowRight01Icon,
  ArrowRightDoubleIcon,
  Calendar03Icon,
  CancelCircleIcon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'

/**
 * Figma: "Date filter" toolbar action (Table Toolbar Action 260:42549) + "Date Picker / Panel"
 * (Data Stream [2.3] 286:10994): Relative / Absolute, presets, Between / Since / Until,
 * Start / End inputs, month calendar with range, summary + Cancel / Apply.
 */
export type PresetId = '15m' | '1h' | '24h' | '7d' | '30d' | 'month'
export type DateRangeValue =
  | { kind: 'preset'; id: PresetId }
  | { kind: 'custom'; mode: 'between' | 'since' | 'until'; start?: string; end?: string }

const presets: { id: PresetId; label: string; ms: number }[] = [
  { id: '15m', label: 'Last 15 minutes', ms: 15 * 60_000 },
  { id: '1h', label: 'Last 1 hour', ms: 3_600_000 },
  { id: '24h', label: 'Last 24 hours', ms: 86_400_000 },
  { id: '7d', label: 'Last 7 days', ms: 7 * 86_400_000 },
  { id: '30d', label: 'Last 30 days', ms: 30 * 86_400_000 },
  { id: 'month', label: 'This month', ms: 0 },
]

const pad = (n: number) => String(n).padStart(2, '0')
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const fmt = (k?: string) => (k ? k.split('-').reverse().join('/') : '')
const parse = (s: string) => {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!m) return undefined
  const d = new Date(+m[3], +m[2] - 1, +m[1])
  return Number.isNaN(d.getTime()) ? undefined : toKey(d)
}

export function rangeLabel(v: DateRangeValue) {
  if (v.kind === 'preset') return presets.find((p) => p.id === v.id)!.label
  if (v.mode === 'since') return `Since ${fmt(v.start)}`
  if (v.mode === 'until') return `Until ${fmt(v.end)}`
  return `${fmt(v.start)} – ${fmt(v.end)}`
}

/** True when the ISO time falls in the range. */
export function inDateRange(iso: string, v: DateRangeValue, now = Date.now()) {
  const t = new Date(iso).getTime()
  if (v.kind === 'preset') {
    if (v.id === 'month') {
      const d = new Date(now)
      return t >= new Date(d.getFullYear(), d.getMonth(), 1).getTime()
    }
    return now - t <= presets.find((p) => p.id === v.id)!.ms
  }
  const start = v.start && v.mode !== 'until' ? fromKey(v.start).getTime() : -Infinity
  const end = v.end && v.mode !== 'since' ? fromKey(v.end).getTime() + 86_400_000 - 1 : Infinity
  return t >= start && t <= end
}

export function DateRangeFilter({ value, onChange, disabled }: { value: DateRangeValue; onChange: (v: DateRangeValue) => void; disabled?: boolean }) {
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
          disabled={disabled}
          className={cn(
            'flex h-10 items-center gap-2 rounded-md px-4 whitespace-nowrap transition-colors hover:bg-control-hover disabled:opacity-50',
            open && 'bg-control',
          )}
        >
          <Icon icon={Calendar03Icon} size={20} />
          <span className="text-xs font-medium">Date:</span>
          <span className="text-xs text-link">{rangeLabel(value)}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DatePickerPanel
          value={value}
          onCancel={close}
          onApply={(v) => {
            onChange(v)
            close()
          }}
        />
      )}
    </Popover>
  )
}

/** Figma: "Date Picker / Panel" (286:9901). */
export function DatePickerPanel({
  value,
  onApply,
  onCancel,
}: {
  value: DateRangeValue
  onApply: (v: DateRangeValue) => void
  onCancel: () => void
}) {
  const [kind, setKind] = useState<'relative' | 'absolute'>(value.kind === 'preset' ? 'relative' : 'absolute')
  const [preset, setPreset] = useState<PresetId | 'custom'>(value.kind === 'preset' ? value.id : 'custom')
  const [mode, setMode] = useState<'between' | 'since' | 'until'>(value.kind === 'custom' ? value.mode : 'between')
  const today = new Date()
  const [start, setStart] = useState<string | undefined>(
    value.kind === 'custom' ? value.start : toKey(new Date(Date.now() - 6 * 86_400_000)),
  )
  const [end, setEnd] = useState<string | undefined>(value.kind === 'custom' ? value.end : toKey(today))
  const [startText, setStartText] = useState(fmt(start))
  const [endText, setEndText] = useState(fmt(end))
  const [focus, setFocus] = useState<'start' | 'end'>('start')
  const [month, setMonth] = useState(() => {
    const d = end ? fromKey(end) : today
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const setS = (k?: string) => {
    setStart(k)
    setStartText(fmt(k))
    setPreset('custom')
  }
  const setE = (k?: string) => {
    setEnd(k)
    setEndText(fmt(k))
    setPreset('custom')
  }

  const pickPreset = (id: PresetId) => {
    setPreset(id)
    const p = presets.find((x) => x.id === id)!
    const s = id === 'month' ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(Date.now() - p.ms)
    setStart(toKey(s))
    setStartText(fmt(toKey(s)))
    setEnd(toKey(today))
    setEndText(fmt(toKey(today)))
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1))
  }

  const clickDay = (k: string) => {
    if (mode === 'since') return setS(k)
    if (mode === 'until') return setE(k)
    if (focus === 'start' || (start && k < start)) {
      setS(k)
      setE(undefined)
      setFocus('end')
    } else {
      setE(k)
      setFocus('start')
    }
  }

  const valid =
    preset !== 'custom' ||
    (mode === 'between' ? !!start && !!end && start <= end : mode === 'since' ? !!start : !!end)

  const apply = () => {
    if (preset !== 'custom' && kind === 'relative') onApply({ kind: 'preset', id: preset })
    else onApply({ kind: 'custom', mode, start, end })
  }

  // Monday-first 6-week grid
  const first = new Date(month)
  const offset = (first.getDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - offset + i))
  const shift = (m: number) => setMonth((d) => new Date(d.getFullYear(), d.getMonth() + m, 1))
  const todayKey = toKey(today)
  const monthName = month.toLocaleString('en-GB', { month: 'long', year: 'numeric' })

  const summary =
    preset !== 'custom' && kind === 'relative'
      ? `Relative · ${presets.find((p) => p.id === preset)!.label}`
      : mode === 'since'
        ? `Absolute · since ${fmt(start)} 00:00`
        : mode === 'until'
          ? `Absolute · until ${fmt(end)} 23:59`
          : `Absolute · ${fmt(start) || '—'} 00:00 – ${fmt(end) || '—'} 23:59`

  return (
    <div
      role="dialog"
      aria-label="Date range"
      className="animate-pop flex w-[600px] origin-top-right flex-col rounded-[var(--popover-radius)] border border-line-brand bg-alpha-70 shadow-overlay backdrop-blur-[calc(var(--blur-2xl)/2)]"
    >
      <div className="flex">
        <div className="flex w-[208px] flex-col gap-1 border-r border-line p-2">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-control p-1" role="radiogroup" aria-label="Range type">
            {(['relative', 'absolute'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={cn('h-9 rounded-md text-xs font-medium capitalize', kind === k ? 'bg-primary text-fg' : 'text-fg hover:bg-control-hover')}
              >
                {k}
              </button>
            ))}
          </div>
          <p className="px-1 pt-1 pb-2 text-xs text-fg-muted">{kind === 'relative' ? 'Rolling window up to now' : 'Fixed start and end'}</p>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pickPreset(p.id)}
              className={cn(
                'flex h-8 items-center justify-between rounded-md px-2 text-left text-xs',
                preset === p.id ? 'bg-selected text-fg' : 'text-fg hover:bg-control-hover',
              )}
            >
              {p.label}
              {preset === p.id && <Icon icon={Tick02Icon} size={16} className="text-link" />}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPreset('custom')
              setKind('absolute')
            }}
            className={cn(
              'flex h-8 items-center justify-between rounded-md px-2 text-left text-xs',
              preset === 'custom' ? 'bg-selected text-fg' : 'text-fg hover:bg-control-hover',
            )}
          >
            Custom range
            {preset === 'custom' && <Icon icon={Tick02Icon} size={16} className="text-link" />}
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="grid grid-cols-3 border-b border-line" role="tablist" aria-label="Range mode">
            {(['between', 'since', 'until'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m)
                  setPreset('custom')
                  setKind('absolute')
                }}
                className={cn(
                  'relative h-9 text-xs font-medium capitalize',
                  mode === m ? 'text-fg after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-line-focus' : 'text-fg-muted hover:text-fg-secondary',
                )}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(['start', 'end'] as const).map((f) => {
              const off = (f === 'start' && mode === 'until') || (f === 'end' && mode === 'since')
              const text = f === 'start' ? startText : endText
              return (
                <label key={f} className={cn('flex flex-col gap-2 text-sm font-medium', off && 'opacity-40')}>
                  {f === 'start' ? 'Start' : 'End'}
                  <span
                    className={cn(
                      'flex h-10 items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-3',
                      focus === f && !off ? 'border-line-focus' : 'border-line-control',
                    )}
                  >
                    <Icon icon={Calendar03Icon} size={18} className="text-fg-muted" />
                    <input
                      value={text}
                      disabled={off}
                      placeholder="dd/mm/yyyy"
                      onFocus={() => setFocus(f)}
                      onChange={(e) => {
                        const t = e.target.value
                        if (f === 'start') setStartText(t)
                        else setEndText(t)
                        const k = parse(t)
                        if (k) {
                          if (f === 'start') setStart(k)
                          else setEnd(k)
                          setPreset('custom')
                          setMonth(new Date(fromKey(k).getFullYear(), fromKey(k).getMonth(), 1))
                        }
                      }}
                      aria-label={`${f === 'start' ? 'Start' : 'End'} date`}
                      className="w-full bg-transparent text-sm font-normal outline-none placeholder:text-fg-muted"
                    />
                    {text && !off && (
                      <button type="button" aria-label={`Clear ${f} date`} onClick={() => (f === 'start' ? setS(undefined) : setE(undefined))} className="text-fg-muted hover:text-fg">
                        <Icon icon={CancelCircleIcon} size={18} />
                      </button>
                    )}
                  </span>
                </label>
              )
            })}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous year" onClick={() => shift(-12)} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={ArrowLeftDoubleIcon} size={16} />
            </button>
            <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={ArrowLeft01Icon} size={16} />
            </button>
            <span className="flex-1 text-center text-sm font-medium" aria-live="polite">
              {monthName}
            </span>
            <button type="button" aria-label="Next month" onClick={() => shift(1)} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={ArrowRight01Icon} size={16} />
            </button>
            <button type="button" aria-label="Next year" onClick={() => shift(12)} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={ArrowRightDoubleIcon} size={16} />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs" role="grid" aria-label={monthName}>
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <span key={d} className="pb-1 text-fg-muted">
                {d}
              </span>
            ))}
            {days.map((d) => {
              const k = toKey(d)
              const out = d.getMonth() !== month.getMonth()
              const edge = k === start || k === end
              const inside = start && end && k > start && k < end
              return (
                <span key={k} className={cn('flex h-9 items-center justify-center', (inside || (edge && start && end && start !== end)) && 'bg-selected-wash', k === start && end && 'rounded-l-md', k === end && start && 'rounded-r-md')}>
                  <button
                    type="button"
                    onClick={() => clickDay(k)}
                    aria-pressed={edge}
                    aria-label={d.toDateString()}
                    className={cn(
                      'size-8 rounded-md text-sm transition-colors',
                      edge ? 'bg-primary font-medium text-fg' : out ? 'text-fg-muted hover:bg-control-hover' : 'text-fg hover:bg-control-hover',
                      k === todayKey && !edge && 'border border-line-focus text-link',
                    )}
                  >
                    {d.getDate()}
                  </button>
                </span>
              )
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-line px-4 py-3">
        <p className="text-xs text-fg-muted">{summary}</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={apply} disabled={!valid}>
            Apply
          </Button>
        </div>
      </div>
    </div>
  )
}
