import { useState, type ReactNode } from 'react'
import { Alert02Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { cn } from '@/lib/cn'

/**
 * Confirm modal used by every hunting confirm in Figma — "Modal · Delete Hunt" (355:5524, submitting 355:5659),
 * "Modal · Delete rule" (357:128321), "Modal · Remove rule / Remove host" (356:21517 · 356:22934),
 * "Modal · Cancel Hunt" (356:19683), "Modal · Save changes" (356:22996).
 * While `busy` both actions are disabled and the confirm shows a spinner; a failed write shows an error banner.
 */
export function ConfirmDialog({
  title,
  description,
  tone = 'destructive',
  confirmLabel = 'Yes, Confirm',
  cancelLabel = 'No, Keep it',
  onConfirm,
  onClose,
  busy,
  error,
  children,
}: {
  title: string
  description: ReactNode
  tone?: 'destructive' | 'default' | 'warning'
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
  busy?: boolean
  error?: string | null
  children?: ReactNode
}) {
  return (
    <Modal
      title={title}
      description={description}
      icon={tone === 'default' ? Alert02Icon : tone === 'warning' ? InformationCircleIcon : Alert02Icon}
      tone={tone}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" className={children ? 'flex-1' : undefined} onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'destructive' ? 'danger' : 'primary'} size="lg" className={children ? 'flex-1' : undefined} onClick={onConfirm} loading={busy}>
            {busy ? null : confirmLabel}
          </Button>
        </>
      }
    >
      {(children || error) && (
        <div className="flex flex-col gap-3">
          {error && <NotificationBanner tone="error" title={error} />}
          {children}
        </div>
      )}
    </Modal>
  )
}

/** Runs an async action with busy / error state — the pattern every confirm here uses. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true)
    setError(null)
    try {
      return await fn()
    } catch (e) {
      setError((e as Error).message)
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, reset: () => setError(null) }
}

/** Figma: "Modal · Can not Start Hunting" (355:5815) — the plan's hunt limit is reached. */
export function HuntLimitDialog({ onClose, onBilling }: { onClose: () => void; onBilling: () => void }) {
  return (
    <Modal
      title="Can not Start Hunting"
      description="You have reached your limit on free trial, please reach out to your account manager"
      icon={Alert02Icon}
      tone="warning"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Close
          </Button>
          <Button size="lg" onClick={onBilling}>
            Plan &amp; Billings
          </Button>
        </>
      }
    />
  )
}

/** Figma: "Modal · Discard filter" (355:8776) — leaving a filter menu with selections not applied. */
export function DiscardFilterDialog({ onDiscard, onApply }: { onDiscard: (dontAsk: boolean) => void; onApply: (dontAsk: boolean) => void }) {
  const [dontAsk, setDontAsk] = useState(false)
  return (
    <Modal
      title="Discard filter"
      description="You did not apply the filters that you select, you have to click on Apply to activate them!"
      icon={InformationCircleIcon}
      tone="warning"
      onClose={() => onDiscard(dontAsk)}
      footer={
        <>
          <Button variant="secondary" size="lg" className="flex-1" onClick={() => onDiscard(dontAsk)}>
            Discard
          </Button>
          <Button size="lg" className="flex-1" onClick={() => onApply(dontAsk)}>
            Apply filter
          </Button>
        </>
      }
    >
      <div className="border-t border-line py-4">
        <CheckboxField label="Don’t ask me again" checked={dontAsk} onChange={setDontAsk} />
      </div>
    </Modal>
  )
}

/** Figma: "Modal · Hunt has been rescheduled successfully" (356:21307) — centred success modal. */
export function RescheduledDialog({ summary, onClose, onStartNow, busy }: { summary: string; onClose: () => void; onStartNow: () => void; busy?: boolean }) {
  return (
    <Modal
      title="Hunt has been rescheduled successfully"
      onClose={onClose}
      busy={busy}
      width={400}
      footer={
        <div className="flex w-full gap-3 [&>*]:flex-1">
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button size="lg" onClick={onStartNow} loading={busy}>
            Start hunt now
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          className={cn('grid size-12 place-items-center rounded-lg border')}
          style={{ background: 'var(--tone-green-bg)', borderColor: 'var(--tone-green-border)', color: 'var(--tone-green-fg)' }}
        >
          <Icon icon={Alert02Icon} size={24} />
        </span>
        <p className="text-sm text-fg-muted">Hunt has been successfully rescheduled to {summary}</p>
      </div>
    </Modal>
  )
}
