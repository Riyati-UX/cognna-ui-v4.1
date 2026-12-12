import { useState } from 'react'
import { FieldShell, InputField, SelectField, Switch } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { HuntSchedule, Repeat } from '@/mocks/investigate/huntBuilder'
import { cn } from '@/lib/cn'
import { Calendar, TimeField, todayIso } from './Calendar'
import { describeSchedule, monthShort, weekdayShort } from './schedule'

const repeatOptions: { value: Repeat; label: string }[] = [
  { value: 'never', label: 'Never' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom' },
]

export const emptySchedule = (repeat: Repeat = 'never'): HuntSchedule => ({
  startDate: '',
  startTime: '10:25',
  repeat,
  weekdays: repeat === 'weekly' || repeat === 'custom' ? [2, 3] : [],
  monthDays: repeat === 'monthly' ? [0, 3, 6, 9] : [],
  every: 1,
  unit: 'week',
  endDate: null,
})

/** Figma: "Tab / Card" toggles (weekdays / months). */
function Toggles({ items, value, onChange, label, cols = 6 }: { items: string[]; value: number[]; onChange: (v: number[]) => void; label: string; cols?: number }) {
  return (
    <div role="group" aria-label={label} className={cn('grid gap-2', cols === 7 ? 'grid-cols-7' : 'grid-cols-6')}>
      {items.map((x, i) => {
        const on = value.includes(i)
        return (
          <button
            key={x}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== i) : [...value, i])}
            className={cn(
              'h-10 rounded-md border text-2xs font-medium uppercase transition-colors',
              on ? 'border-primary bg-primary text-fg' : 'border-line-brand bg-[var(--tone-blue-bg)] text-fg-secondary hover:bg-control-hover',
            )}
          >
            {x}
          </button>
        )
      })}
    </div>
  )
}

type Errors = Partial<Record<'start' | 'time' | 'days' | 'every' | 'end', string>>
function validate(s: HuntSchedule): Errors {
  const e: Errors = {}
  if (!s.startDate) e.start = 'Start date is required.'
  else if (s.startDate < todayIso()) e.start = 'Start date can’t be in the past.'
  if (!s.startTime) e.time = 'Start time is required.'
  if ((s.repeat === 'weekly' || (s.repeat === 'custom' && s.unit === 'week')) && !s.weekdays.length) e.days = 'Pick at least one day.'
  if (s.repeat === 'monthly' && !s.monthDays.length) e.days = 'Pick at least one month.'
  if (s.repeat === 'custom' && (!Number.isInteger(s.every) || s.every < 1 || s.every > 99)) e.every = 'Enter a number from 1 to 99.'
  if (s.endDate !== null && s.repeat !== 'never') {
    if (!s.endDate) e.end = 'End date is required.'
    else if (s.startDate && s.endDate <= s.startDate) e.end = 'End date must be after the start date.'
  }
  return e
}

/**
 * Figma: "Pattern / Investigate / Schedule hunt modal" (349:117638) — Start date (calendar), Start time,
 * Repeat (Never · Daily · Weekly · Monthly · Custom), day / month toggles, Repeat every (Custom) and an
 * optional End date. States: validation (3.6), submitting (3.7, busy footer), save error banner.
 * `onSave` returns a promise; the modal stays open and shows the error if it rejects.
 */
export function ScheduleHuntModal({ initial, onClose, onSave }: { initial?: HuntSchedule | null; onClose: () => void; onSave: (s: HuntSchedule) => Promise<unknown> }) {
  const [s, setS] = useState<HuntSchedule>(initial ?? emptySchedule())
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const errors = tried ? validate(s) : {}
  const set = (p: Partial<HuntSchedule>) => setS((x) => ({ ...x, ...p }))

  const submit = async () => {
    setTried(true)
    if (Object.keys(validate(s)).length) return
    setBusy(true)
    setFailed(null)
    try {
      await onSave({ ...s, endDate: s.repeat === 'never' ? null : s.endDate })
    } catch (e) {
      setFailed((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Schedule Hunt"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="grid w-full grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button size="lg" onClick={submit} loading={busy}>
            {busy ? 'Scheduling…' : 'Schedule Hunt'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {failed && (
          <NotificationBanner tone="error" title="Couldn’t schedule the hunt">
            {failed}
          </NotificationBanner>
        )}
        <FieldShell id="sched-start" label="Start Date" required error={errors.start}>
          <Calendar label="Start date" value={s.startDate || null} min={todayIso()} onChange={(d) => set({ startDate: d })} invalid={!!errors.start} />
        </FieldShell>
        <TimeField label="Start time" required value={s.startTime} onChange={(v) => set({ startTime: v })} error={errors.time} />
        <SelectField
          label="Repeat"
          options={repeatOptions}
          value={s.repeat}
          onChange={(e) => {
            const r = e.target.value as Repeat
            set({ repeat: r, weekdays: s.weekdays.length ? s.weekdays : emptySchedule(r).weekdays, monthDays: s.monthDays.length ? s.monthDays : emptySchedule(r).monthDays })
          }}
          className="[&_select]:h-12 [&_select]:text-base"
        />
        {s.repeat === 'custom' && (
          <div className="grid grid-cols-2 items-end gap-3">
            <InputField
              label="Repeat Every"
              required
              type="number"
              min={1}
              max={99}
              value={String(s.every)}
              onChange={(e) => set({ every: Number(e.target.value) })}
              error={errors.every}
              className="[&_input]:h-12"
            />
            <SelectField
              aria-label="Repeat unit"
              options={[
                { value: 'day', label: 'Day' },
                { value: 'week', label: 'Week' },
                { value: 'month', label: 'Month' },
              ]}
              value={s.unit}
              onChange={(e) => set({ unit: e.target.value as HuntSchedule['unit'] })}
              className={cn('[&_select]:h-12 [&_select]:text-base', errors.every && 'mb-6')}
            />
          </div>
        )}
        {(s.repeat === 'weekly' || (s.repeat === 'custom' && s.unit === 'week')) && (
          <div className="flex flex-col gap-2">
            <Toggles label="Days of the week" cols={7} items={weekdayShort} value={s.weekdays} onChange={(v) => set({ weekdays: v })} />
            {errors.days && <p role="alert" className="text-xs text-error">{errors.days}</p>}
          </div>
        )}
        {s.repeat === 'monthly' && (
          <div className="flex flex-col gap-2">
            <Toggles label="Months" items={monthShort} value={s.monthDays} onChange={(v) => set({ monthDays: v })} />
            {errors.days && <p role="alert" className="text-xs text-error">{errors.days}</p>}
          </div>
        )}
        {s.repeat !== 'never' && (
          <>
            <Switch checked={s.endDate !== null} onChange={(on) => set({ endDate: on ? '' : null })} label="End Date" />
            {s.endDate !== null && (
              <FieldShell id="sched-end" label="End Date" required error={errors.end}>
                <Calendar label="End date" value={s.endDate || null} min={s.startDate || todayIso()} onChange={(d) => set({ endDate: d })} invalid={!!errors.end} />
              </FieldShell>
            )}
          </>
        )}
        {!Object.keys(validate(s)).length && (
          <p className="text-xs text-fg-muted">Runs: {describeSchedule(s)}</p>
        )}
      </div>
    </Modal>
  )
}
