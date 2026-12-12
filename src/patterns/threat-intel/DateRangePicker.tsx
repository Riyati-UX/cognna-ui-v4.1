import { useState } from 'react'
import { ArrowLeft01Icon, ArrowLeftDoubleIcon, ArrowRight01Icon, ArrowRightDoubleIcon } from '@hugeicons/core-free-icons'
import { DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

const DAY = 86_400_000
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
const shortFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Figma: "Date Picker / Panel" (341:12986, 284 wide) — « ‹ Month Year › », Mo–Su grid, range start / end,
 * footer with the picked date + time zone, Cancel / Apply. Click a start day, then an end day.
 * Dates are local "YYYY-MM-DD" strings.
 */
export function DateRangePicker({
  initial,
  onApply,
  onCancel,
}: {
  initial?: { from: string; to: string }
  onApply: (r: { from: string; to: string }) => void
  onCancel: () => void
}) {
  const [from, setFrom] = useState<string | undefined>(initial?.from)
  const [to, setTo] = useState<string | undefined>(initial?.to)
  const [view, setView] = useState(() => {
    const d = initial ? parse(initial.from) : new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const first = new Date(view)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(first.getTime() - offset * DAY)
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  const shift = (m: number) => setView((v) => new Date(v.getFullYear(), v.getMonth() + m, 1))

  const pick = (d: string) => {
    if (!from || to) {
      setFrom(d)
      setTo(undefined)
    } else if (d < from) {
      setTo(from)
      setFrom(d)
    } else setTo(d)
  }
  const tz = -new Date().getTimezoneOffset() / 60
  const nav = 'grid size-7 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg'

  return (
    <DropListPanel width={284} role="dialog" label="Custom date range" className="animate-pop gap-2 p-3">
      <div className="flex items-center gap-1">
        <button type="button" className={nav} aria-label="Previous year" onClick={() => shift(-12)}>
          <Icon icon={ArrowLeftDoubleIcon} size={16} />
        </button>
        <button type="button" className={nav} aria-label="Previous month" onClick={() => shift(-1)}>
          <Icon icon={ArrowLeft01Icon} size={16} />
        </button>
        <span className="flex-1 text-center text-sm font-medium" aria-live="polite">
          {monthFmt.format(view)}
        </span>
        <button type="button" className={nav} aria-label="Next month" onClick={() => shift(1)}>
          <Icon icon={ArrowRight01Icon} size={16} />
        </button>
        <button type="button" className={nav} aria-label="Next year" onClick={() => shift(12)}>
          <Icon icon={ArrowRightDoubleIcon} size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs" role="grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <span key={d} className="py-1 text-fg-muted">
            {d}
          </span>
        ))}
        {cells.map((d) => {
          const k = iso(d)
          const out = d.getMonth() !== view.getMonth()
          const edge = k === from || k === to
          const inside = from && to && k > from && k < to
          return (
            <button
              key={k}
              type="button"
              onClick={() => pick(k)}
              aria-pressed={edge}
              aria-label={d.toDateString()}
              className={cn(
                'mx-auto grid size-8 place-items-center rounded-md text-sm transition-colors',
                out ? 'text-fg-disabled' : 'text-fg',
                edge ? (k === from ? 'bg-primary font-medium' : 'border border-line-focus font-medium text-link') : 'hover:bg-control-hover',
                inside && 'bg-selected',
              )}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
      <div className="border-t border-line pt-3 text-xs text-fg-muted">
        {from ? shortFmt.format(parse(from)) : 'Pick a start date'}
        {to && ` – ${shortFmt.format(parse(to))}`} · UTC{tz >= 0 ? '+' : '−'}
        {String(Math.abs(tz)).padStart(2, '0')}:00
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-10 rounded-md border border-line-brand px-4 text-sm font-medium hover:bg-control-hover">
          Cancel
        </button>
        <button
          type="button"
          disabled={!from}
          onClick={() => from && onApply({ from, to: to ?? from })}
          className="h-10 rounded-md bg-primary px-4 text-sm font-medium hover:bg-primary-hover disabled:opacity-50"
        >
          Apply
        </button>
      </div>
    </DropListPanel>
  )
}
