import { useState } from 'react'
import { ArrowDown01Icon, ArrowLeft01Icon, ArrowLeftDoubleIcon, ArrowRight01Icon, ArrowRightDoubleIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

export interface DateRangeValue {
  from: Date
  to: Date
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime()
const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/**
 * Figma: "Date Picker / Calendar" (inside "Date Picker / Panel" and the Schedule hunt modal).
 * « ‹ Month YYYY ⌄ › » header, Mo–Su, 6 weeks. Today = outlined, selected = primary,
 * a range fills the days between. `marks` puts a dot under days that have something scheduled.
 * Arrow keys move the focused day; Enter / Space selects it.
 */
export function Calendar({
  value,
  range,
  onSelect,
  marks,
  initialMonth,
  className,
}: {
  /** Single date mode. */
  value?: Date | null
  /** Range mode: highlight from → to. */
  range?: { from: Date | null; to: Date | null }
  onSelect: (d: Date) => void
  marks?: Set<string>
  initialMonth?: Date
  className?: string
}) {
  const today = startOfDay(new Date())
  const [month, setMonth] = useState(() => {
    const base = initialMonth ?? value ?? range?.from ?? today
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })
  const [focus, setFocus] = useState<Date | null>(null)
  const shift = (m: number) => setMonth((x) => new Date(x.getFullYear(), x.getMonth() + m, 1))
  const lead = (month.getDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1))
  const inRange = (d: Date) =>
    !!range?.from && !!range?.to && d.getTime() > startOfDay(range.from).getTime() && d.getTime() < startOfDay(range.to).getTime()
  const isSel = (d: Date) => sameDay(d, value) || sameDay(d, range?.from) || sameDay(d, range?.to)

  const navBtn = 'grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg'
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous year" className={navBtn} onClick={() => shift(-12)}>
          <Icon icon={ArrowLeftDoubleIcon} size={16} />
        </button>
        <button type="button" aria-label="Previous month" className={navBtn} onClick={() => shift(-1)}>
          <Icon icon={ArrowLeft01Icon} size={16} />
        </button>
        <label className="relative mx-auto flex items-center gap-1 text-sm font-medium">
          <span aria-live="polite">
            {months[month.getMonth()]} {month.getFullYear()}
          </span>
          <Icon icon={ArrowDown01Icon} size={16} className="text-fg-secondary" />
          <select
            aria-label="Month"
            value={month.getMonth()}
            onChange={(e) => setMonth(new Date(month.getFullYear(), Number(e.target.value), 1))}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {months.map((m, i) => (
              <option key={m} value={i} className="bg-raised">
                {m}
              </option>
            ))}
          </select>
        </label>
        <button type="button" aria-label="Next month" className={navBtn} onClick={() => shift(1)}>
          <Icon icon={ArrowRight01Icon} size={16} />
        </button>
        <button type="button" aria-label="Next year" className={navBtn} onClick={() => shift(12)}>
          <Icon icon={ArrowRightDoubleIcon} size={16} />
        </button>
      </div>
      <div role="grid" aria-label="Calendar" className="grid grid-cols-7 gap-y-1">
        {weekdays.map((w) => (
          <span key={w} role="columnheader" className="grid h-8 place-items-center text-xs text-fg-muted">
            {w}
          </span>
        ))}
        {days.map((d) => {
          const outside = d.getMonth() !== month.getMonth()
          const sel = isSel(d)
          const mid = inRange(d)
          const key = d.toDateString()
          const focused = focus ? sameDay(focus, d) : sel || (!value && !range?.from && sameDay(d, today))
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-selected={sel}
              aria-label={d.toDateString()}
              tabIndex={focused ? 0 : -1}
              onClick={() => onSelect(d)}
              onKeyDown={(e) => {
                const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
                if (!step) return
                e.preventDefault()
                const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step)
                setFocus(n)
                if (n.getMonth() !== month.getMonth()) setMonth(new Date(n.getFullYear(), n.getMonth(), 1))
                requestAnimationFrame(() =>
                  document.querySelector<HTMLButtonElement>(`[aria-label="${n.toDateString()}"]`)?.focus(),
                )
              }}
              className={cn(
                'relative mx-auto grid h-8 w-full place-items-center text-sm transition-colors',
                sel ? 'rounded-md bg-primary font-medium text-fg' : mid ? 'bg-selected text-fg' : 'rounded-md hover:bg-control-hover',
                !sel && outside && 'text-fg-muted',
                !sel && sameDay(d, today) && 'rounded-md border border-line-focus text-link',
              )}
            >
              {d.getDate()}
              {marks?.has(key) && !sel && <span aria-hidden className="absolute bottom-0.5 size-1 rounded-full bg-[var(--tone-cyan-solid)]" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
