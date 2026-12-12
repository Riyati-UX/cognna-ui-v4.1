import { useState } from 'react'
import { Cancel01Icon, Clock01Icon } from '@hugeicons/core-free-icons'
import { FieldShell, SelectField, Switch } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { cn } from '@/lib/cn'
import { Calendar } from './Calendar'

type Repeat = 'none' | 'daily' | 'weekly' | 'monthly'
const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const short = (d: string) => d[0] + d.slice(1).toLowerCase()

export function scheduleSummary(start: Date, repeat: Repeat, days: number[]) {
  const time = start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  if (repeat === 'none') return `Once, on ${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} at ${time}`
  if (repeat === 'daily') return `Daily at ${time}`
  if (repeat === 'monthly') return `Monthly, on day ${start.getDate()} at ${time}`
  const names = [...days].sort().map((d) => short(dayNames[d]))
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}` : names[0]
  return `Weekly, on ${list} at ${time}`
}

/**
 * Figma: "Pattern / Investigate / Schedule hunt modal" → "Modal · Schedule Hunt" ([5.5] Reschedule Hunt 356:20143):
 * Start Date * (calendar), Start time * (UTC+03:00), Repeat, weekday toggles (weekly), End Date switch + calendar.
 * Cancel / Reschedule. Validation: at least one weekday for weekly, end date after start.
 */
export function ScheduleHuntModal({
  title = 'Reschedule Hunt',
  submitLabel = 'Reschedule',
  initialStart,
  initialRepeat,
  onClose,
  onSubmit,
  busy,
  error,
}: {
  title?: string
  submitLabel?: string
  initialStart: Date
  initialRepeat: string | null
  onClose: () => void
  onSubmit: (startAt: Date, repeat: string | null, summary: string) => void
  busy?: boolean
  error?: string | null
}) {
  const [date, setDate] = useState(initialStart)
  const [time, setTime] = useState(() => `${String(initialStart.getHours()).padStart(2, '0')}:${String(initialStart.getMinutes()).padStart(2, '0')}`)
  const [repeat, setRepeat] = useState<Repeat>(initialRepeat?.startsWith('Weekly') ? 'weekly' : initialRepeat?.startsWith('Daily') ? 'daily' : initialRepeat?.startsWith('Monthly') ? 'monthly' : 'none')
  const [days, setDays] = useState<number[]>(() => {
    const found = dayNames.map((d, i) => (initialRepeat?.includes(short(d)) ? i : -1)).filter((i) => i >= 0)
    return found.length ? found : [initialStart.getDay()]
  })
  const [hasEnd, setHasEnd] = useState(false)
  const [end, setEnd] = useState<Date | null>(null)
  const [tried, setTried] = useState(false)

  const start = new Date(date)
  const [hh, mm] = time.split(':').map(Number)
  start.setHours(hh || 0, mm || 0, 0, 0)
  const errs = {
    time: !time ? 'Start time is required.' : undefined,
    days: repeat === 'weekly' && !days.length ? 'Pick at least one day.' : undefined,
    end: hasEnd && (!end ? 'End date is required.' : end < date ? 'End date must be after the start date.' : undefined),
  }

  const submit = () => {
    setTried(true)
    if (errs.time || errs.days || errs.end) return
    const summary = scheduleSummary(start, repeat, days)
    onSubmit(start, repeat === 'none' ? null : summary, summary)
  }

  return (
    <Modal
      title={title}
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full gap-3 [&>*]:flex-1">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button size="lg" onClick={submit} loading={busy}>
            {submitLabel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {error && <NotificationBanner tone="error" title={error} />}
        <FieldShell id="start-date" label="Start Date" required>
          <Calendar value={date} onSelect={setDate} />
        </FieldShell>
        <FieldShell id="start-time" label="Start time" required error={tried ? errs.time : undefined}>
          <div className="flex h-10 items-center gap-2 rounded-[var(--input-radius)] border border-line-control bg-inset px-3 focus-within:border-line-focus">
            <Icon icon={Clock01Icon} size={18} className="text-fg-secondary" />
            <input id="start-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="flex-1 bg-transparent text-sm text-fg outline-none [color-scheme:dark]" />
            <span className="text-sm text-fg-muted">UTC+03:00</span>
            {time && (
              <button type="button" aria-label="Clear time" onClick={() => setTime('')} className="text-fg-muted hover:text-fg">
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            )}
          </div>
        </FieldShell>
        <SelectField
          label="Repeat"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value as Repeat)}
          options={[
            { value: 'none', label: 'Does not repeat' },
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
          ]}
        />
        {repeat === 'weekly' && (
          <FieldShell id="days" error={tried ? errs.days : undefined}>
            <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Repeat on">
              {dayNames.map((d, i) => {
                const on = days.includes(i)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDays((xs) => (on ? xs.filter((x) => x !== i) : [...xs, i]))}
                    className={cn('h-10 rounded-md border text-xs font-medium transition-colors', on ? 'border-primary bg-primary' : 'border-line-brand bg-alpha-50 hover:bg-control-hover')}
                  >
                    {d}
                  </button>
                )
              })}
            </div>
          </FieldShell>
        )}
        <Switch checked={hasEnd} onChange={setHasEnd} label="End Date" />
        {hasEnd && (
          <FieldShell id="end-date" label="End Date" required error={tried ? errs.end || undefined : undefined}>
            <Calendar value={end} onSelect={setEnd} initialMonth={date} />
          </FieldShell>
        )}
      </div>
    </Modal>
  )
}
