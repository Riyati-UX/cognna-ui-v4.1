import { useState, type ReactNode } from 'react'
import { AlertCircleIcon, HourglassIcon, MinusSignIcon, Add01Icon, UserMultiple02Icon } from '@hugeicons/core-free-icons'
import { SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { cn } from '@/lib/cn'

/** Full-width stacked actions (primary on top), as in the Billing modals. */
function Stacked({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-col gap-3 [&>button]:w-full">{children}</div>
}

function Heading({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-2xl font-bold">{title}</p>
      <p className="text-sm text-fg-secondary">{body}</p>
    </div>
  )
}

async function run(setBusy: (b: boolean) => void, setError: (e: string | null) => void, fn: () => Promise<void>) {
  setBusy(true)
  setError(null)
  try {
    await fn()
  } catch (e) {
    setError((e as Error).message)
    setBusy(false)
  }
}

function InlineError({ msg }: { msg: string | null }) {
  if (!msg) return null
  return (
    <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs text-error">
      <Icon icon={AlertCircleIcon} size={14} /> {msg}
    </p>
  )
}

/** Figma: "Request Add-on · Modal" (127:21697) / "· Submitting" (127:21750) — "Billing / Add-on request modal". */
export function RequestAddonModal({ addon, onClose, onSubmit }: { addon: string; onClose: () => void; onSubmit: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Modal
      title="Request Add-on"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Stacked>
          <Button size="lg" loading={busy} onClick={() => run(setBusy, setError, onSubmit)}>
            {busy ? 'Submitting…' : 'Submit Request'}
          </Button>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </Stacked>
      }
    >
      <Heading title={`Request ${addon}`} body="Our team will review your request and follow up shortly to complete activation" />
      <InlineError msg={error} />
    </Modal>
  )
}

/** − value + control (Figma "Number stepper" inside Adjust Volume and Edit feature value). */
export function NumberStepper({
  value,
  onChange,
  suffix,
  error,
  label,
  step = 1,
}: {
  value: number
  onChange: (n: number) => void
  suffix: string
  error?: string
  label: string
  step?: number
}) {
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'inline-flex h-12 items-center self-start overflow-hidden rounded-md border bg-inset',
          error ? 'border-error-solid' : 'border-line-control focus-within:border-line-focus',
        )}
      >
        <button type="button" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(0, value - step))} className="grid h-full w-12 place-items-center border-r border-line hover:bg-control-hover">
          <Icon icon={MinusSignIcon} size={20} />
        </button>
        <label className="flex items-baseline gap-1 px-3">
          <input
            type="number"
            inputMode="numeric"
            aria-label={label}
            aria-invalid={!!error || undefined}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value))))}
            className="w-[4ch] bg-transparent text-right text-base font-medium text-fg outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            style={{ width: `${Math.max(2, String(value).length) + 1}ch` }}
          />
          <span className="text-base whitespace-nowrap text-fg-muted">{suffix}</span>
        </label>
        <button type="button" aria-label={`Increase ${label}`} onClick={() => onChange(value + step)} className="grid h-full w-12 place-items-center border-l border-line hover:bg-control-hover">
          <Icon icon={Add01Icon} size={20} />
        </button>
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-error">
          <Icon icon={AlertCircleIcon} size={14} /> {error}
        </p>
      )}
    </div>
  )
}

const volumes = [10, 20, 30, 50, 100, 250, 500]

/**
 * Figma: "Adjust Volume · Modal" (127:21842), options open (127:22197), custom (127:22359),
 * validation (127:22515), submitting (127:22658). Custom volume: 10–1,000.
 */
export function AdjustVolumeModal({
  name,
  unit,
  onClose,
  onSubmit,
  initialCustom,
}: {
  name: string
  unit: string
  onClose: () => void
  onSubmit: (extra: number) => Promise<void>
  initialCustom?: number
}) {
  const [choice, setChoice] = useState(initialCustom !== undefined ? 'custom' : '')
  const [custom, setCustom] = useState(initialCustom ?? 50)
  const [touched, setTouched] = useState(initialCustom !== undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const extra = choice === 'custom' ? custom : Number(choice)
  const customError = choice === 'custom' && (custom < 10 || custom > 1000) ? `Min. number is 10 ${unit} and Max. number is 1,000 ${unit}` : undefined
  const choiceError = touched && !choice ? `Select the additional ${unit}.` : undefined
  return (
    <Modal
      title="Adjust Volume"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Stacked>
          <Button
            size="lg"
            loading={busy}
            disabled={!!customError}
            onClick={() => {
              setTouched(true)
              if (!choice || customError) return
              void run(setBusy, setError, () => onSubmit(extra))
            }}
          >
            {busy ? 'Submitting…' : 'Submit Request'}
          </Button>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </Stacked>
      }
    >
      <div className="flex flex-col gap-5">
        <Heading
          title={`Adjust ${name} Limit`}
          body={`Specify the additional number of ${unit} you need to scan. Our team will review your request and follow up shortly to complete activation.`}
        />
        <SelectField
          label={`Additional ${unit}`}
          placeholder={`Select additional ${unit}`}
          value={choice}
          disabled={busy}
          error={choiceError}
          onChange={(e) => setChoice(e.target.value)}
          options={[...volumes.map((v) => ({ value: String(v), label: `+${v} ${unit}` })), { value: 'custom', label: 'Custom' }]}
        />
        {choice === 'custom' && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Custom {unit} Volume</p>
            <NumberStepper value={custom} onChange={setCustom} suffix={unit.split('/')[0]} error={customError} label={`Custom ${unit}`} step={10} />
          </div>
        )}
        <InlineError msg={error} />
      </div>
    </Modal>
  )
}

/** Figma: "MSSP · Edit feature value · Modal" (127:23005) / validation (127:23116). */
export function EditFeatureValueModal({
  feature,
  current,
  capacity,
  onClose,
  onSave,
}: {
  feature: string
  current: number
  capacity: number
  onClose: () => void
  onSave: (limit: number) => Promise<void>
}) {
  const [value, setValue] = useState(current)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const invalid = value > capacity ? `New limit can’t be more than the plan capacity (${capacity}).` : value < 1 ? 'New limit must be at least 1.' : undefined
  return (
    <Modal
      title="Feature value"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Stacked>
          <Button size="lg" loading={busy} disabled={!!invalid} onClick={() => run(setBusy, setError, () => onSave(value))}>
            {busy ? 'Saving…' : 'Save'}
          </Button>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            No, Discard
          </Button>
        </Stacked>
      }
    >
      <div className="flex flex-col gap-5">
        <Heading title="Edit the feature value" body={`Specify the new limit for ${feature}. This will update your available consumption capacity`} />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">New Limit</p>
          <NumberStepper value={value} onChange={setValue} suffix={`OUT OF ${capacity}`} error={invalid} label="New limit" />
        </div>
        <InlineError msg={error} />
      </div>
    </Modal>
  )
}

/** Figma: "Free Trial Expired · Modal" (127:22780). */
export function FreeTrialExpiredModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="Free Trial Expired"
      tone="warning"
      icon={HourglassIcon}
      description="Your free trial is now over, if you need further access to Cognna please contact us at support@cognna.com."
      onClose={onClose}
      footer={
        <Button variant="secondary" size="lg" onClick={onClose}>
          Close
        </Button>
      }
    />
  )
}

/** Figma: "User Limit Reached · Modal" (127:22845). */
export function UserLimitModal({ onClose, onUpgrade }: { onClose: () => void; onUpgrade: () => void }) {
  return (
    <Modal
      title="User Limit Reached"
      tone="warning"
      icon={UserMultiple02Icon}
      description="You’ve reached the maximum number of users allowed on your current plan. Upgrade your subscription to invite additional team members."
      onClose={onClose}
      footer={
        <Stacked>
          <Button size="lg" onClick={onUpgrade}>
            Upgrade Plan
          </Button>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
        </Stacked>
      }
    />
  )
}

/** Figma: "Billing Info · Discard changes" (127:23177) — same modal as My Organization. */
export function DiscardChangesModal({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  return (
    <Modal
      title="Discard changes?"
      tone="warning"
      icon={AlertCircleIcon}
      description="You have unsaved changes to your billing information. If you leave now, they’ll be lost."
      onClose={onKeep}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onKeep}>
            Keep editing
          </Button>
          <Button variant="danger" size="lg" onClick={onDiscard}>
            Discard
          </Button>
        </>
      }
    />
  )
}
