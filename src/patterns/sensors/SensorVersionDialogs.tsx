import { useState } from 'react'
import { CheckmarkCircle02Icon, Delete02Icon, FlashIcon, FlashOffIcon } from '@hugeicons/core-free-icons'
import { SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { SensorVersion } from '@/mocks/settings/sensors'

export type ConfirmKind = 'activate' | 'mark-default' | 'deactivate' | 'delete'

const copy: Record<ConfirmKind, { title: string; body: (v: string) => string; confirm: string; busy: string; tone: 'default' | 'destructive'; icon: typeof FlashIcon }> = {
  activate: {
    title: 'Activate Sensor',
    body: (v) => `Are you sure you want to activate ${v}? It becomes available for download.`,
    confirm: 'Activate',
    busy: 'Activating…',
    tone: 'default',
    icon: FlashIcon,
  },
  'mark-default': {
    title: 'Mark as Default',
    body: (v) => `Make ${v} the default version? New installations will use it.`,
    confirm: 'Mark as Default',
    busy: 'Saving…',
    tone: 'default',
    icon: CheckmarkCircle02Icon,
  },
  deactivate: {
    title: 'Deactivate Sensor',
    body: () => 'Are you sure you want to deactivate this version?',
    confirm: 'Deactivate',
    busy: 'Deactivating…',
    tone: 'destructive',
    icon: FlashOffIcon,
  },
  delete: {
    title: 'Delete Sensor',
    body: () => 'Are you sure you want to delete this version? You can’t undo this.',
    confirm: 'Delete',
    busy: 'Deleting…',
    tone: 'destructive',
    icon: Delete02Icon,
  },
}

/**
 * Figma: Activate confirm (87:6976), Mark as Default (87:7049), Deactivate (87:7140), Delete (87:7376),
 * Deactivate / Delete the default version → choose a new default first (87:7296, 87:7489).
 */
export function SensorVersionConfirm({
  kind,
  version,
  candidates,
  onConfirm,
  onClose,
}: {
  kind: ConfirmKind
  version: SensorVersion
  /** Other versions of the same install type (for the new-default select). */
  candidates: SensorVersion[]
  onConfirm: (newDefaultId?: string) => Promise<unknown>
  onClose: () => void
}) {
  const c = copy[kind]
  const needsDefault = (kind === 'deactivate' || kind === 'delete') && version.isDefault
  const options = candidates.filter((x) => x.id !== version.id)
  const [next, setNext] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const go = async () => {
    if (needsDefault && !next) return setTouched(true)
    setBusy(true)
    setError(null)
    try {
      await onConfirm(needsDefault ? next : undefined)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={c.title}
      icon={c.icon}
      tone={c.tone}
      busy={busy}
      onClose={onClose}
      description={
        needsDefault
          ? `${version.version} is the default sensor. Select another version as the default before you ${kind === 'delete' ? 'delete' : 'deactivate'} it.`
          : c.body(version.version)
      }
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button size="lg" variant={c.tone === 'destructive' ? 'danger' : 'primary'} onClick={go} loading={busy} disabled={needsDefault && options.length === 0}>
            {busy ? c.busy : c.confirm}
          </Button>
          <Button size="lg" variant="secondary" className="!bg-transparent" onClick={onClose} disabled={busy}>
            No, Discard
          </Button>
        </div>
      }
    >
      {(needsDefault || error) && (
        <div className="flex flex-col gap-4 pt-2 text-left">
          {error && <NotificationBanner tone="error" title={`Couldn’t ${c.confirm.toLowerCase()} this version`}>{error}</NotificationBanner>}
          {needsDefault &&
            (options.length ? (
              <SelectField
                label="New default sensor"
                required
                placeholder="Select version"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                error={touched && !next ? 'Select the new default version.' : undefined}
                options={options.map((o) => ({ value: o.id, label: `${o.version}${o.status === 'inactive' ? ' (inactive — will be activated)' : ''}` }))}
              />
            ) : (
              <NotificationBanner tone="warning" title="No other version to make default">
                Add a new version first, then try again.
              </NotificationBanner>
            ))}
        </div>
      )}
    </Modal>
  )
}
