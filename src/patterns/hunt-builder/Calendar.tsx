import { useState } from 'react'
import { ArrowLeft01Icon, ArrowLeftDoubleIcon, ArrowRight01Icon, ArrowRightDoubleIcon, Cancel01Icon, Clock01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const todayIso = () => iso(new Date())
const dows = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

/**
 * Figma: "Date Picker / Calendar" (DS) — month grid, Monday first, « ‹ Month Year › » navigation,
 * selected day outlined in border/brand, days outside the month muted. Dates before `min` are disabled.
 */
export function Calendar({ value, onChange, min, label, invalid }: { value: string | null; onChange: (iso: string) => void; min?: string; label: string; invalid?: boolean }) {
  const start = value ? new Date(`${value}T00:00:00`) : new Date()
  const [view, setView] = useState(new Date(start.getFullYear(), start.getMonth(), 1))
  const first = (view.getDay() + 6) % 7
  const days = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i - first + 1))
  const shift = (m: number) => setView(new Date(view.getFullYear(), view.getMonth() + m, 1))
  const nav = (icon: typeof ArrowLeft01Icon, m: number, name: string) => (
    <button type="button" aria-label={name} onClick={() => shift(m)} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg">
      <Icon icon={icon} size={18} />
    </button>
  )
  return (
    <div role="group" aria-label={label} className={cn('rounded-md', invalid && 'outline outline-1 outline-error-solid')}>
      <div className="flex items-center justify-between">
        <div className="flex">
          {nav(ArrowLeftDoubleIcon, -12, 'Previous year')}
          {nav(ArrowLeft01Icon, -1, 'Previous month')}
        </div>
        <span className="text-sm font-medium" aria-live="polite">
          {view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </span>
        <div className="flex">
          {nav(ArrowRight01Icon, 1, 'Next month')}
          {nav(ArrowRightDoubleIcon, 12, 'Next year')}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-1 text-center">
        {dows.map((d) => (
          <span key={d} className="h-8 text-xs leading-8 text-fg-muted">
            {d}
          </span>
        ))}
        {days.map((d) => {
          const id = iso(d)
          const out = d.getMonth() !== view.getMonth()
          const disabled = !!min && id < min
          const sel = id === value
          const today = id === todayIso()
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              aria-pressed={sel}
              aria-label={d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              onClick={() => onChange(id)}
              className={cn(
                'mx-auto grid size-8 place-items-center rounded-md border text-sm transition-colors',
                sel ? 'border-line-focus bg-selected font-medium text-link' : 'border-transparent hover:bg-control-hover',
                out && !sel && 'text-fg-muted',
                today && !sel && 'underline underline-offset-4',
                disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
              )}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Figma: "Time Picker / Field" — clock icon, time, UTC offset and clear. */
export function TimeField({ label, value, onChange, error, required }: { label: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean }) {
  const off = -new Date().getTimezoneOffset()
  const tz = `UTC${off >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(off) / 60)).padStart(2, '0')}:${String(Math.abs(off) % 60).padStart(2, '0')}`
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-1 text-sm font-medium">
        {label}
        {required && <span className="text-required">*</span>}
      </label>
      <div className={cn('flex h-10 items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-3', error ? 'border-error-solid' : 'border-line-control focus-within:border-line-focus')}>
        <Icon icon={Clock01Icon} size={18} className="text-fg-muted" />
        <input type="time" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 bg-transparent text-sm text-fg outline-none [color-scheme:dark]" />
        <span className="text-sm text-fg-muted">{tz}</span>
        {value && (
          <button type="button" aria-label="Clear time" onClick={() => onChange('')} className="text-fg-muted hover:text-fg">
            <Icon icon={Cancel01Icon} size={16} />
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  )
}
