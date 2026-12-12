import { useState } from 'react'
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeftDoubleIcon,
  ArrowRight01Icon,
  ArrowRightDoubleIcon,
  Calendar03Icon,
  Cancel01Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import { presetRanges, type DetectRange } from '@/mocks/detect/overviewData'

export type { DetectRange }
export const defaultRange: DetectRange = presetRanges[2]

/**
 * Figma: "Date filter" trigger + "[2] Date filter menu" (313:9263, Drop list / Panel 260) and
 * "[2.1] Date filter · Custom range" (313:10357, Date Picker / Panel 600). Custom › opens the
 * date-range panel; Apply refreshes every widget on the page.
 */
export function DetectDateFilter({ value, onChange, align = 'end' }: { value: DetectRange; onChange: (r: DetectRange) => void; align?: 'start' | 'end' }) {
  const [custom, setCustom] = useState(false)
  return (
    <Popover
      align={align}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => {
            setCustom(false)
            toggle()
          }}
          className={cn('flex h-10 items-center gap-2 rounded-md px-4 whitespace-nowrap transition-colors hover:bg-control-hover', open && 'bg-control')}
        >
          <Icon icon={Calendar03Icon} size={20} />
          <span className="text-xs font-medium">Date:</span>
          <span className="text-xs text-link">{value.label}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) =>
        custom ? (
          <DateRangePanel
            value={value}
            onCancel={() => setCustom(false)}
            onApply={(r) => {
              onChange(r)
              close()
            }}
          />
        ) : (
          <DateMenu
            value={value}
            onCustom={() => setCustom(true)}
            onPick={(r) => {
              onChange(r)
              close()
            }}
          />
        )
      }
    </Popover>
  )
}

/** Figma "[2] Date filter menu": Custom ›, Today, Last 24 hours, Last 7 days, Last 30 days. */
export function DateMenu({ value, onCustom, onPick }: { value: DetectRange; onCustom: () => void; onPick: (r: DetectRange) => void }) {
  return (
    <DropListPanel width={260} label="Date range" className="animate-pop origin-top-right">
      <DropListItem label={value.id === 'custom' ? `Custom · ${value.label}` : 'Custom'} submenu active={value.id === 'custom'} onSelect={onCustom} />
      {presetRanges.map((r) => (
        <DropListItem key={r.id} label={r.label} active={r.id === value.id} onSelect={() => onPick(r)} trailing={r.id === value.id ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
      ))}
    </DropListPanel>
  )
}

const relative = ['Last 15 minutes', 'Last 1 hour', 'Last 24 hours', 'Last 7 days', 'Last 30 days', 'This month', 'Custom range']
const dd = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && a.toDateString() === b.toDateString()

/** Figma "Date Picker / Panel" (313:9264): Relative | Absolute, Between / Since / Until, month grid, Cancel / Apply. */
export function DateRangePanel({ value, onApply, onCancel }: { value: DetectRange; onApply: (r: DetectRange) => void; onCancel: () => void }) {
  const today = new Date(new Date().toDateString())
  const [mode, setMode] = useState<'relative' | 'absolute'>('absolute')
  const [bound, setBound] = useState<'between' | 'since' | 'until'>('between')
  const [start, setStart] = useState<Date | null>(value.from ? new Date(value.from) : new Date(today.getTime() - 6 * 86_400_000))
  const [end, setEnd] = useState<Date | null>(value.to ? new Date(value.to) : today)
  const [month, setMonth] = useState(new Date((end ?? today).getFullYear(), (end ?? today).getMonth(), 1))
  const [editing, setEditing] = useState<'start' | 'end'>('end')

  const first = new Date(month)
  const offset = (first.getDay() + 6) % 7
  const cells = Array.from({ length: 42 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1))
  const pick = (d: Date) => {
    if (bound === 'since' || (bound === 'between' && editing === 'start')) {
      setStart(d)
      if (end && d > end) setEnd(null)
      if (bound === 'between') setEditing('end')
    } else {
      if (start && d < start && bound === 'between') {
        setStart(d)
        return
      }
      setEnd(d)
    }
  }
  const effStart = bound === 'until' ? null : start
  const effEnd = bound === 'since' ? today : end
  const valid = (bound === 'until' ? !!end : !!effStart) && (bound !== 'between' || !!end)
  const summary =
    bound === 'until'
      ? `Absolute · until ${end ? dd(end) : '—'} 23:59`
      : `Absolute · ${effStart ? dd(effStart) : '—'} 00:00 – ${effEnd ? dd(effEnd) : '—'} 23:59`
  const shift = (m: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + m, 1))
  const apply = () => {
    const from = bound === 'until' ? new Date(today.getFullYear(), today.getMonth() - 3, today.getDate()) : effStart!
    const to = effEnd ?? today
    onApply({ id: 'custom', from: iso(from), to: iso(to), label: `${dd(from)} – ${dd(to)}` })
  }
  const pickRelative = (label: string) => {
    const days = { 'Last 15 minutes': 0, 'Last 1 hour': 0, 'Last 24 hours': 1, 'Last 7 days': 6, 'Last 30 days': 29, 'This month': today.getDate() - 1 }[label]
    if (days === undefined) return setMode('absolute')
    onApply({ id: 'custom', from: iso(new Date(today.getTime() - days * 86_400_000)), to: iso(today), label })
  }

  return (
    <div role="dialog" aria-label="Custom date range" className="animate-pop flex w-[600px] origin-top-right flex-col rounded-[var(--popover-radius)] border border-line-brand bg-raised shadow-overlay">
      <div className="flex">
        <div className="flex w-52 shrink-0 flex-col gap-1 border-r border-line p-2">
          <div className="grid grid-cols-2 rounded-md bg-control p-0.5" role="tablist" aria-label="Range type">
            {(['relative', 'absolute'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn('h-9 rounded-md text-xs font-medium capitalize', mode === m ? 'bg-primary text-fg' : 'text-fg-secondary hover:text-fg')}>
                {m}
              </button>
            ))}
          </div>
          <p className="px-0 py-1 text-xs text-fg-muted">{mode === 'absolute' ? 'Fixed start and end' : 'Relative to now'}</p>
          {relative.map((r) => {
            const sel = mode === 'absolute' ? r === 'Custom range' : value.label === r
            return (
              <button key={r} type="button" onClick={() => pickRelative(r)} className={cn('flex h-8 items-center rounded-md px-2 text-left text-xs hover:bg-control-hover', sel && 'bg-selected font-medium')}>
                <span className="flex-1">{r}</span>
                {sel && <Icon icon={Tick02Icon} size={14} className="text-link" />}
              </button>
            )
          })}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="grid grid-cols-3 border-b border-line" role="tablist" aria-label="Bound">
            {(['between', 'since', 'until'] as const).map((b) => (
              <button key={b} type="button" role="tab" aria-selected={bound === b} onClick={() => setBound(b)} className={cn('-mb-px h-10 border-b-2 text-xs capitalize', bound === b ? 'border-primary font-medium text-fg' : 'border-transparent text-fg-muted hover:text-fg')}>
                {b}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {bound !== 'until' && <DateBox label="Start" value={start} active={editing === 'start' || bound === 'since'} onFocus={() => setEditing('start')} onClear={() => setStart(null)} />}
            {bound !== 'since' && <DateBox label="End" value={end} active={editing === 'end' || bound === 'until'} onFocus={() => setEditing('end')} onClear={() => setEnd(null)} />}
          </div>
          <div className="flex items-center gap-1">
            <NavBtn label="Previous year" icon={ArrowLeftDoubleIcon} onClick={() => shift(-12)} />
            <NavBtn label="Previous month" icon={ArrowLeft01Icon} onClick={() => shift(-1)} />
            <span className="flex-1 text-center text-sm font-medium" aria-live="polite">
              {month.toLocaleString('en-GB', { month: 'long', year: 'numeric' })}
            </span>
            <NavBtn label="Next month" icon={ArrowRight01Icon} onClick={() => shift(1)} />
            <NavBtn label="Next year" icon={ArrowRightDoubleIcon} onClick={() => shift(12)} />
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center text-xs" role="grid">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <span key={d} className="py-1 text-fg-muted">
                {d}
              </span>
            ))}
            {cells.map((d) => {
              const out = d.getMonth() !== month.getMonth()
              const s = sameDay(d, effStart) || sameDay(d, bound === 'since' ? null : end)
              const inRange = effStart && effEnd && d > effStart && d < effEnd
              const future = d > today
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  disabled={future}
                  onClick={() => pick(d)}
                  aria-pressed={s}
                  className={cn(
                    'mx-auto grid h-8 w-full place-items-center text-sm',
                    inRange && 'bg-selected',
                    s ? 'rounded-md bg-primary font-medium text-fg' : 'rounded-md hover:bg-control-hover',
                    out && !s && 'text-fg-muted',
                    sameDay(d, today) && !s && 'ring-1 ring-line-focus',
                    future && 'cursor-not-allowed opacity-40',
                  )}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-line px-4 py-3">
        <span className="flex-1 text-xs text-fg-muted">{summary}</span>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={apply} disabled={!valid}>
          Apply
        </Button>
      </div>
    </div>
  )
}

function DateBox({ label, value, active, onFocus, onClear }: { label: string; value: Date | null; active: boolean; onFocus: () => void; onClear: () => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className={cn('flex h-10 items-center gap-2 rounded-md border bg-control px-3 text-sm', active ? 'border-line-focus' : 'border-line-control')}>
        <Icon icon={Calendar03Icon} size={18} className="text-fg-secondary" />
        <button type="button" onClick={onFocus} className="flex-1 text-left">
          {value ? dd(value) : <span className="text-fg-muted">DD/MM/YYYY</span>}
        </button>
        {value && (
          <button type="button" aria-label={`Clear ${label.toLowerCase()} date`} onClick={onClear} className="text-fg-secondary hover:text-fg">
            <Icon icon={Cancel01Icon} size={16} />
          </button>
        )}
      </div>
    </div>
  )
}

function NavBtn({ label, icon, onClick }: { label: string; icon: typeof ArrowLeft01Icon; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg">
      <Icon icon={icon} size={16} />
    </button>
  )
}
