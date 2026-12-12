import { useMemo, useState } from 'react'
import { Add01Icon, Delete02Icon, FileSyncIcon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { FieldShell, InputField, SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Tooltip } from '@/components/ui/Tooltip'
import { notificationTriggers, type HuntNotification } from '@/mocks/investigate/huntBuilder'
import { IconAction, TableAddButton } from './RulesTable'

/** "name@hotmail.com  +3" — first value as a chip and the rest counted (tooltip lists them). */
function Chips({ values }: { values: string[] }) {
  const [first, ...rest] = values
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-flex h-8 items-center rounded-md bg-control px-2 text-sm font-medium text-fg">{first}</span>
      {rest.length > 0 && (
        <Tooltip content={rest.join(', ')}>
          {(t) => (
            <span {...t} tabIndex={0} className="inline-flex h-8 items-center rounded-md bg-control px-2 text-sm font-medium text-fg">
              +{rest.length}
            </span>
          )}
        </Tooltip>
      )}
    </span>
  )
}

/**
 * Figma: "Pattern / Investigate / Notifications table" (349:112072) — Notifications ( n ) with New notification;
 * ID / Type / Recipients / Triggers / Action. Empty: "No Notifications Added".
 */
export function NotificationsTable({ rows, onAdd, onEdit, onDelete, readOnly }: { rows: HuntNotification[]; onAdd?: () => void; onEdit?: (n: HuntNotification) => void; onDelete?: (n: HuntNotification) => void; readOnly?: boolean }) {
  const columns = useMemo<Column<HuntNotification>[]>(() => {
    const c: Column<HuntNotification>[] = [
      { key: 'id', header: 'ID', width: '110px', cell: (n) => n.id },
      { key: 'type', header: 'Type', cell: (n) => n.type, filter: { value: (n) => n.type } },
      { key: 'rec', header: 'Recipients', cell: (n) => <Chips values={n.recipients} /> },
      { key: 'trig', header: 'Triggers', cell: (n) => <Chips values={n.triggers} />, filter: { value: (n) => n.triggers, options: notificationTriggers.map((t) => ({ value: t, label: t })) } },
    ]
    if (!readOnly && onEdit && onDelete)
      c.push({
        key: 'action',
        header: 'Action',
        width: '120px',
        cell: (n) => (
          <div className="flex gap-2">
            <IconAction label={`Edit notification ${n.id}`} icon={PencilEdit02Icon} onClick={() => onEdit(n)} />
            <IconAction label={`Delete notification ${n.id}`} icon={Delete02Icon} tone="outline" onClick={() => onDelete(n)} />
          </div>
        ),
      })
    return c
  }, [readOnly, onEdit, onDelete])
  return (
    <TableBlock
      title="Notifications"
      count={rows.length}
      columns={columns}
      rows={rows}
      rowKey={(n) => n.id}
      status="success"
      noSearch
      toolbar={!readOnly && onAdd ? <TableAddButton label="New notification" onClick={onAdd} /> : undefined}
      empty={{
        title: 'No Notifications Added',
        body: 'No Data Added Yet',
        icon: FileSyncIcon,
        action:
          !readOnly && onAdd ? (
            <Button leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={onAdd}>
              New notification
            </Button>
          ) : undefined,
      }}
    />
  )
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** New / edit notification — type, recipients (comma separated emails), triggers. */
export function NotificationModal({ initial, onClose, onSave }: { initial?: HuntNotification | null; onClose: () => void; onSave: (n: Omit<HuntNotification, 'id'>) => void }) {
  const [type, setType] = useState(initial?.type ?? 'Email')
  const [rec, setRec] = useState(initial?.recipients.join(', ') ?? '')
  const [trig, setTrig] = useState<string[]>(initial?.triggers ?? ['Results are found'])
  const [tried, setTried] = useState(false)
  const list = rec.split(/[,\s]+/).filter(Boolean)
  const recErr = !list.length ? 'Add at least one recipient.' : list.find((x) => !emailRe.test(x)) ? `“${list.find((x) => !emailRe.test(x))}” isn’t a valid email.` : undefined
  const trigErr = trig.length ? undefined : 'Pick at least one trigger.'
  const save = () => {
    setTried(true)
    if (recErr || trigErr) return
    onSave({ type, recipients: list, triggers: trig })
  }
  return (
    <Modal
      title={initial ? 'Edit notification' : 'New notification'}
      description="Who gets notified about this hunt, and when."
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
        <SelectField label="Type" required value={type} onChange={(e) => setType(e.target.value)} options={['Email', 'Slack', 'Test Notification'].map((v) => ({ value: v, label: v }))} />
        <InputField label="Recipients" required placeholder="name@company.example, …" value={rec} onChange={(e) => setRec(e.target.value)} help="Separate emails with commas." error={tried ? recErr : undefined} />
        <FieldShell id="notif-trig" label="Triggers" required error={tried ? trigErr : undefined}>
          <div className="grid grid-cols-2 gap-3">
            {notificationTriggers.map((t) => (
              <CheckboxField key={t} label={t} checked={trig.includes(t)} onChange={(on) => setTrig(on ? [...trig, t] : trig.filter((x) => x !== t))} />
            ))}
          </div>
        </FieldShell>
      </div>
    </Modal>
  )
}
