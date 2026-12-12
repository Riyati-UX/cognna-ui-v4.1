import { useState, type ReactNode } from 'react'
import { Cancel01Icon, PencilEdit02Icon, Timer02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import {
  cpuOptions,
  type HuntNotification,
  type HuntSchedule,
  type HuntSettings,
} from '@/mocks/investigate/huntBuilder'
import { cn } from '@/lib/cn'
import { NotificationsTable } from './NotificationsTable'
import { IconAction } from './RulesTable'
import { describeSchedule } from './schedule'
import { Section } from './Section'

/** One "Setting · …" row: checkbox + title + description, optional control on the right. */
function Setting({
  title,
  description,
  checked,
  onChange,
  children,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
  children?: ReactNode
}) {
  return (
    <div className="flex items-start gap-6 py-3">
      <label className="flex flex-1 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <Checkbox
          checked={checked}
          className="mt-0.5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus"
        />
        <span className="flex max-w-[420px] flex-col gap-1">
          <span className="text-base font-medium">{title}</span>
          <span className="text-sm text-fg-muted">{description}</span>
        </span>
      </label>
      {children && (
        <div
          className={cn(
            'w-60 shrink-0 pt-1 transition-opacity',
            !checked && 'pointer-events-none opacity-50',
          )}
        >
          {children}
        </div>
      )}
    </div>
  )
}

const ctl =
  'h-10 w-full rounded-[var(--input-radius)] border border-line-control bg-inset px-3 text-sm text-fg outline-none focus:border-line-focus [color-scheme:dark]'

/**
 * Figma: "Schedule hunt" row (Schedule hunt page [4]–[4.2]) — timer icon, title, schedule summary badge with ×
 * (clears the schedule) and Edit; without a schedule a "Schedule hunt" button.
 */
export function ScheduleRow({
  schedule,
  onEdit,
  onClear,
  readOnly,
}: {
  schedule: HuntSchedule | null
  onEdit: () => void
  onClear?: () => void
  readOnly?: boolean
}) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-card px-6 py-4">
      <Icon icon={Timer02Icon} size={24} />
      <span className="flex-1 text-sm font-bold">Schedule hunt</span>
      {schedule ? (
        <>
          <span className="animate-pop inline-flex h-8 items-center gap-2 rounded-md bg-[var(--tone-blue-bg)] px-2 text-sm font-medium text-link">
            {describeSchedule(schedule)}
            {onClear && !readOnly && (
              <button
                type="button"
                aria-label="Clear schedule"
                onClick={onClear}
                className="hover:text-fg"
              >
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            )}
          </span>
          {!readOnly && (
            <IconAction
              label="Edit schedule"
              icon={PencilEdit02Icon}
              tone="outline"
              onClick={onEdit}
            />
          )}
        </>
      ) : (
        !readOnly && <Button onClick={onEdit}>Schedule hunt</Button>
      )}
    </div>
  )
}

/**
 * Figma: "Pattern / Investigate / Hunt configuration" (349:111872) — Advanced Settings (starting time,
 * CPU limit with the >50 % warning banner, Timeout ≤ 24 h, urgent, scan archives, catch-up),
 * the Schedule hunt row and the Notifications table.
 */
export function HuntConfiguration({
  settings,
  onSettings,
  schedule,
  onEditSchedule,
  onClearSchedule,
  notifications,
  onAddNotification,
  onEditNotification,
  onDeleteNotification,
  errors = {},
}: {
  settings: HuntSettings
  onSettings: (s: HuntSettings) => void
  schedule: HuntSchedule | null
  onEditSchedule: () => void
  onClearSchedule: () => void
  notifications: HuntNotification[]
  onAddNotification: () => void
  onEditNotification: (n: HuntNotification) => void
  onDeleteNotification: (n: HuntNotification) => void
  errors?: Partial<Record<'startAt' | 'timeout', string>>
}) {
  const [cpuDismissed, setCpuDismissed] = useState(false)
  const set = (p: Partial<HuntSettings>) => onSettings({ ...settings, ...p })
  const timed = settings.startAt !== null
  return (
    <div className="flex flex-col gap-6">
      <Section title="Advanced Settings" collapsible bodyClassName="flex flex-col py-1">
        <Setting
          title="Starting hunting time"
          description="Choose the time and date to start hunt"
          checked={timed}
          onChange={(v) => set({ startAt: v ? '' : null })}
        >
          <input
            type="datetime-local"
            aria-label="Pickup date & time"
            className={cn(ctl, errors.startAt && 'border-error-solid')}
            value={settings.startAt ?? ''}
            min={new Date().toISOString().slice(0, 16)}
            onChange={(e) => set({ startAt: e.target.value })}
          />
          {errors.startAt && (
            <p role="alert" className="mt-1 text-xs text-error">
              {errors.startAt}
            </p>
          )}
        </Setting>
        {
          <div className="flex flex-col">
            <Setting
              title="CPU limit"
              description="If enabled, you can manually adjust the percentage of CPU limit."
              checked={settings.cpuLimit !== null}
              onChange={(v) => (set({ cpuLimit: v ? 50 : null }), setCpuDismissed(false))}
            >
              <select
                aria-label="CPU limit"
                className={ctl}
                value={settings.cpuLimit ?? 50}
                onChange={(e) => (
                  set({ cpuLimit: Number(e.target.value) }),
                  setCpuDismissed(false)
                )}
              >
                {cpuOptions.map((c) => (
                  <option key={c} value={c} className="bg-raised">
                    {c}%
                  </option>
                ))}
              </select>
            </Setting>
            {(settings.cpuLimit ?? 0) > 50 && !cpuDismissed && (
              <div className="animate-pop relative">
                <NotificationBanner
                  tone="error"
                  title="Selecting a CPU limit over 50% may cause throttling and performance issues."
                  className="pr-10"
                >
                  Schedule this threat hunting outside working hours to minimize user impact.
                </NotificationBanner>
                <button
                  type="button"
                  aria-label="Dismiss warning"
                  onClick={() => setCpuDismissed(true)}
                  className="absolute top-3 right-3 text-fg-secondary hover:text-fg"
                >
                  <Icon icon={Cancel01Icon} size={16} />
                </button>
              </div>
            )}
            <Setting
              title="Timeout"
              description="If enabled, you can manually adjust hunt timeout with maximum range of 24 hours."
              checked={settings.timeoutHours !== null}
              onChange={(v) => set({ timeoutHours: v ? 6 : null })}
            >
              <div
                className={cn(
                  'flex h-10 items-center rounded-[var(--input-radius)] border bg-inset px-3',
                  errors.timeout
                    ? 'border-error-solid'
                    : 'border-line-control focus-within:border-line-focus',
                )}
              >
                <input
                  type="number"
                  aria-label="Timeout in hours"
                  min={1}
                  max={24}
                  value={settings.timeoutHours ?? 6}
                  onChange={(e) => set({ timeoutHours: Number(e.target.value) })}
                  className="w-full bg-transparent text-sm text-fg outline-none"
                />
                <span className="text-sm text-fg-muted">hrs</span>
              </div>
              {errors.timeout && (
                <p role="alert" className="mt-1 text-xs text-error">
                  {errors.timeout}
                </p>
              )}
            </Setting>
            <Setting
              title="Mark hunt as urgent"
              description="If enabled, hunt will run on the top of current hunts in queue."
              checked={settings.urgent}
              onChange={(v) => set({ urgent: v })}
            />
            <Setting
              title="Scan within archives"
              description="If enabled, hunts including Yara or File Name rule(s) will scan two levels deeper within archives and compressed files."
              checked={settings.scanArchives}
              onChange={(v) => set({ scanArchives: v })}
            />
            <Setting
              title="If missed, scan at next opportunity"
              description="If enabled, hunt will run at the next available opportunity if the scheduled hunt was missed because asset(s) was inactive or asleep."
              checked={settings.catchUp}
              onChange={(v) => set({ catchUp: v })}
            />
          </div>
        }
      </Section>
      {<ScheduleRow schedule={schedule} onEdit={onEditSchedule} onClear={onClearSchedule} />}
      <NotificationsTable
        rows={notifications}
        onAdd={onAddNotification}
        onEdit={onEditNotification}
        onDelete={onDeleteNotification}
      />
    </div>
  )
}
