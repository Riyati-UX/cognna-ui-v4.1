import { useState } from 'react'
import { CancelCircleIcon, Delete02Icon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { Integration } from '@/mocks/settings/integrations'

/** Runs an async action, keeps the dialog open + shows the error when it fails. */
function useAction(run: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const go = async () => {
    setBusy(true)
    setError(null)
    try {
      await run()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return { busy, error, go }
}

/**
 * Figma: "Integration activation request" modal (136:12805), 540 wide.
 * Self-Service → Connect opens the Connect side panel. Managed → sends an activation request to Cognna.
 */
export function ActivationRequestModal({
  integration: it,
  onClose,
  onConfirm,
}: {
  integration: Integration
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const { busy, error, go } = useAction(onConfirm)
  return (
    <Modal
      title="Integration activation request"
      width={540}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button size="lg" onClick={go} loading={busy} className="w-full">
            {it.selfService ? 'Connect' : busy ? 'Sending request…' : 'Send activation request'}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={onClose}
            disabled={busy}
            className="w-full"
          >
            Cancel
          </Button>
        </div>
      }
    >
      <div className="flex min-h-[420px] flex-col gap-4">
        <div className="flex gap-2">
          {it.selfService && <Badge>Self-Service</Badge>}
          <Badge tone="blue">{it.category}</Badge>
        </div>
        <h3 className="text-2xl font-bold">{it.name}</h3>
        <p className="text-sm text-fg-secondary">{it.description}</p>
        <h4 className="text-lg font-medium">Authentication</h4>
        <p className="text-sm text-fg-secondary">
          {it.selfService
            ? `To use this ${it.vendor.name} integration, create a service account with read access and a key for your ${it.vendor.accountLabel.toLowerCase()}. You'll paste the key in the next step.`
            : `This integration is activated by the Cognna team. Send a request and we'll contact you to set up access to your ${it.vendor.name} account.`}
        </p>
        <a
          href="#know-more"
          onClick={(e) => e.preventDefault()}
          className="mx-auto mt-2 inline-flex items-center gap-1 text-base font-medium text-link underline underline-offset-4"
        >
          Know More <Icon icon={LinkSquare02Icon} size={16} />
        </a>
        {error && (
          <NotificationBanner tone="error" title="Couldn’t send the request">
            {error}
          </NotificationBanner>
        )}
      </div>
    </Modal>
  )
}

/** Figma: "Revoke" (136:12910) — destructive confirm. */
export function RevokeConnectionModal({
  name,
  onClose,
  onConfirm,
}: {
  name: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const { busy, error, go } = useAction(onConfirm)
  return (
    <Modal
      title="Revoke Integration"
      icon={CancelCircleIcon}
      tone="destructive"
      onClose={onClose}
      busy={busy}
      description={
        <>
          Are you sure you want to revoke <span className="font-medium text-fg">{name}</span> from
          this organization? Data stops arriving right away.
        </>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            No, Keep it
          </Button>
          <Button variant="danger" size="lg" onClick={go} loading={busy}>
            Yes, Revoke it
          </Button>
        </>
      }
    >
      {error && (
        <NotificationBanner tone="error" title="Couldn’t revoke the connection" className="mb-2">
          {error}
        </NotificationBanner>
      )}
    </Modal>
  )
}

/** Figma: "Remove request" (136:12980) — destructive confirm. */
export function RemoveRequestModal({
  name,
  onClose,
  onConfirm,
}: {
  name: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const { busy, error, go } = useAction(onConfirm)
  return (
    <Modal
      title="Remove request"
      icon={Delete02Icon}
      tone="destructive"
      onClose={onClose}
      busy={busy}
      description={
        <>
          Remove the activation request for <span className="font-medium text-fg">{name}</span>? You
          can request it again at any time.
        </>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            No, Keep it
          </Button>
          <Button variant="danger" size="lg" onClick={go} loading={busy}>
            Yes, Remove it
          </Button>
        </>
      }
    >
      {error && (
        <NotificationBanner tone="error" title="Couldn’t remove the request" className="mb-2">
          {error}
        </NotificationBanner>
      )}
    </Modal>
  )
}
