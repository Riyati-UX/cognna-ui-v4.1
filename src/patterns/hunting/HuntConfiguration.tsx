import { useState } from 'react'
import { AddCircleIcon, Cancel01Icon, Delete02Icon, Edit02Icon, Notification01Icon, PencilEdit02Icon, PlusSignIcon, Timer02Icon } from '@hugeicons/core-free-icons'
import { TableBlock } from '@/components/blocks/TableBlock'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { InputField, SelectField, TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/cn'
import type { HuntConfig, HuntNotification } from '@/mocks/investigate/huntingData'
import { Section } from './meta'
import { IconAction } from '@/patterns/hunt-builder/RulesTable'

function Setting({
  checked,
  onChange,
  title,
  body,
  control,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  title: string
  body: string
  control?: React.ReactNode
  disabled?: boolean
}) {
  return (
    <div className="flex items-start gap-6 py-4 first:pt-0">
      <label className={cn('flex max-w-[430px] flex-1 items-start gap-3', disabled ? 'cursor-default' : 'cursor-pointer')}>
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <Checkbox checked={checked} className="mt-0.5 peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus" />
        <span className="flex flex-col gap-1">
          <span className="text-base font-medium">{title}</span>
          <span className="text-sm text-fg-muted">{body}</span>
        </span>
      </label>
      {control && <div className="ml-auto w-60 pt-6">{control}</div>}
    </div>
  )
}

/**
 * Figma: "Pattern / Investigate / Hunt configuration" (Section · Advanced Settings, Schedule hunt row,
 * Pattern / Investigate / Notifications table) — [4] 356:16943, [4.1] no notifications 356:18151.
 */
export function HuntConfiguration({
  config,
  onConfig,
  schedule,
  onEditSchedule,
  onRemoveSchedule,
  notifications,
  onNotifications,
  readOnly,
}: {
  config: HuntConfig
  onConfig: (c: HuntConfig) => void
  schedule: string | null
  onEditSchedule: () => void
  onRemoveSchedule: () => void
  notifications: HuntNotification[]
  onNotifications: (n: HuntNotification[]) => void
  readOnly?: boolean
}) {
  const [editing, setEditing] = useState<HuntNotification | 'new' | null>(null)
  const set = (patch: Partial<HuntConfig>) => onConfig({ ...config, ...patch })
  const hrs = (v: number, max: number) => Math.min(max, Math.max(1, v || 1))
  return (
    <div className="flex flex-col gap-6">
      <Section title="Advanced Settings" bodyClassName="divide-y divide-line">
        <Setting
          disabled={readOnly}
          checked={config.inactiveWait.on}
          onChange={(on) => set({ inactiveWait: { ...config.inactiveWait, on } })}
          title="Inactive Asset Wait Time"
          body="Set the wait time for inactive assets to become active, ensuring missed scheduled hunts run automatically at the next available opportunity. (Default: 1 hour, Max: 24 hours)"
          control={
            <InputField
              aria-label="Wait time in hours"
              type="number"
              min={1}
              max={24}
              disabled={readOnly || !config.inactiveWait.on}
              value={config.inactiveWait.hours}
              onChange={(e) => set({ inactiveWait: { ...config.inactiveWait, hours: hrs(Number(e.target.value), 24) } })}
              suffix={<span className="pr-2 text-sm text-fg-muted">hrs</span>}
            />
          }
        />
        <Setting
          disabled={readOnly}
          checked={config.cpu.on}
          onChange={(on) => set({ cpu: { ...config.cpu, on } })}
          title="CPU limit"
          body="If enabled, you can manually adjust the percentage of CPU limit."
          control={
            <SelectField
              aria-label="CPU limit"
              disabled={readOnly || !config.cpu.on}
              value={String(config.cpu.percent)}
              onChange={(e) => set({ cpu: { ...config.cpu, percent: Number(e.target.value) } })}
              options={[20, 40, 60, 80, 100].map((p) => ({ value: String(p), label: `${p}%` }))}
            />
          }
        />
        <Setting
          disabled={readOnly}
          checked={config.timeout.on}
          onChange={(on) => set({ timeout: { ...config.timeout, on } })}
          title="Timeout"
          body="If enabled, you can manually adjust hunt timeout with maximum range of 24 hours."
          control={
            <InputField
              aria-label="Timeout in hours"
              type="number"
              min={1}
              max={24}
              disabled={readOnly || !config.timeout.on}
              value={config.timeout.hours}
              onChange={(e) => set({ timeout: { ...config.timeout, hours: hrs(Number(e.target.value), 24) } })}
              suffix={<span className="pr-2 text-sm text-fg-muted">hrs</span>}
            />
          }
        />
        <Setting disabled={readOnly} checked={config.urgent} onChange={(urgent) => set({ urgent })} title="Mark hunt as urgent" body="If enabled, hunt will run on the top of current hunts in queue." />
        <Setting
          disabled={readOnly}
          checked={config.archives}
          onChange={(archives) => set({ archives })}
          title="Scan within archives"
          body="If enabled, hunts including Yara or File Name rule(s) will scan two levels deeper within archives and compressed files."
        />
        <Setting
          disabled={readOnly}
          checked={config.missed}
          onChange={(missed) => set({ missed })}
          title="If missed, scan at next opportunity"
          body="If enabled, hunt will run at the next available opportunity if the scheduled hunt was missed because asset(s) was inactive or asleep."
        />
      </Section>

      <div className="flex min-h-[74px] items-center gap-4 rounded-[var(--card-radius)] border border-line bg-card px-6">
        <Icon icon={Timer02Icon} size={24} />
        <span className="flex-1 text-sm font-bold">Hunt scheduled</span>
        {schedule ? (
          <span className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium" style={{ background: 'var(--tone-blue-bg)', color: 'var(--tone-blue-fg)' }}>
            {schedule}
            {!readOnly && (
              <button type="button" aria-label="Remove schedule" onClick={onRemoveSchedule}>
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            )}
          </span>
        ) : (
          <span className="text-sm text-fg-muted">Runs once, at the starting date</span>
        )}
        {!readOnly && <IconAction icon={Edit02Icon} tone="outline" label="Edit schedule" onClick={onEditSchedule} />}
      </div>

      <TableBlock
        title="Notifications"
        count={notifications.length}
        rows={notifications}
        rowKey={(n) => n.id}
        status="success"
        noSearch
        toolbar={
          readOnly ? undefined : (
            <Button variant="secondary" size="lg" onClick={() => setEditing('new')} leftIcon={<Icon icon={AddCircleIcon} size={24} />}>
              New notification
            </Button>
          )
        }
        columns={[
          { key: 'id', header: 'ID', width: '96px', cell: (n) => n.id },
          { key: 'type', header: 'Type', cell: (n) => n.type, filter: { value: (n) => n.type } },
          { key: 'rec', header: 'Recipients', cell: (n) => <Chips items={n.recipients} /> },
          { key: 'trig', header: 'Triggers', cell: (n) => <Chips items={n.triggers} />, filter: { value: (n) => n.triggers } },
          ...(readOnly
            ? []
            : [
                {
                  key: 'action',
                  header: 'Action',
                  width: '124px',
                  cell: (n: HuntNotification) => (
                    <div className="flex gap-2">
                      <IconAction icon={PencilEdit02Icon} tone="primary" label={`Edit notification ${n.id}`} onClick={() => setEditing(n)} />
                      <IconAction icon={Delete02Icon} tone="outline" label={`Delete notification ${n.id}`} onClick={() => onNotifications(notifications.filter((x) => x.id !== n.id))} />
                    </div>
                  ),
                },
              ]),
        ]}
        empty={{
          title: 'No notifications',
          body: 'Get an email when this hunt finds results or fails.',
          icon: Notification01Icon,
          action: readOnly ? undefined : (
            <Button size="sm" onClick={() => setEditing('new')} leftIcon={<Icon icon={PlusSignIcon} size={16} />}>
              New notification
            </Button>
          ),
        }}
      />

      {editing && (
        <NotificationModal
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(n) => {
            onNotifications(
              editing === 'new'
                ? [...notifications, { ...n, id: String(Math.max(0, ...notifications.map((x) => Number(x.id))) + 1).padStart(2, '0') }]
                : notifications.map((x) => (x.id === editing.id ? { ...n, id: x.id } : x)),
            )
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

function Chips({ items }: { items: string[] }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="rounded-md bg-control px-2 py-1 text-sm font-medium text-fg">{items[0]}</span>
      {items.length > 1 && (
        <span className="rounded-md bg-control px-2 py-1 text-sm font-medium text-fg" title={items.slice(1).join(', ')}>
          +{items.length - 1}
        </span>
      )}
    </span>
  )
}

const triggers = ['Results are found', 'Hunt failed', 'Hunt completed']

/** New / edit notification (not drawn in Figma; built from Modal + form fields). */
function NotificationModal({ initial, onClose, onSave }: { initial?: HuntNotification; onClose: () => void; onSave: (n: Omit<HuntNotification, 'id'>) => void }) {
  const [type, setType] = useState(initial?.type ?? '')
  const [rec, setRec] = useState(initial?.recipients.join(', ') ?? '')
  const [trig, setTrig] = useState<string[]>(initial?.triggers ?? ['Results are found'])
  const [tried, setTried] = useState(false)
  const emails = rec.split(/[\s,]+/).filter(Boolean)
  const errs = {
    type: !type.trim() ? 'Name is required.' : undefined,
    rec: !emails.length ? 'Add at least one recipient.' : emails.some((e) => !/^\S+@\S+\.\S+$/.test(e)) ? 'Check the email addresses.' : undefined,
    trig: !trig.length ? 'Pick at least one trigger.' : undefined,
  }
  const save = () => {
    setTried(true)
    if (errs.type || errs.rec || errs.trig) return
    onSave({ type: type.trim(), recipients: emails, triggers: trig })
  }
  return (
    <Modal
      title={initial ? 'Edit notification' : 'New notification'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{initial ? 'Save' : 'Add notification'}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <InputField label="Name" required value={type} onChange={(e) => setType(e.target.value)} placeholder="e.g. Escalation to SOC" error={tried ? errs.type : undefined} />
        <TextAreaField label="Recipients" required value={rec} onChange={(e) => setRec(e.target.value)} placeholder="name@company.example, …" rows={2} help="Separate emails with commas." error={tried ? errs.rec : undefined} />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Triggers</span>
          {triggers.map((t) => (
            <CheckboxField key={t} label={t} checked={trig.includes(t)} onChange={(on) => setTrig((xs) => (on ? [...xs, t] : xs.filter((x) => x !== t)))} />
          ))}
          {tried && errs.trig && <p className="text-xs text-error">{errs.trig}</p>}
        </div>
      </div>
    </Modal>
  )
}
