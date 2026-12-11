import { useState, type ReactNode } from 'react'
import { AlertCircleIcon, CancelCircleIcon, Delete02Icon, InformationCircleIcon, RefreshIcon } from '@hugeicons/core-free-icons'
import { InputField, TextAreaField } from '@/components/forms/Fields'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { Button } from '@/components/ui/Button'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { ApiKey, ApiPermissionGroup } from '@/mocks/settings/apiAccessData'
import { CodeBlock } from './CodeBlock'
import { API_BASE_URL } from './KeysSummary'
import { PermissionPicker, withRequired } from './PermissionPicker'
import { fmtDate } from './parts'

const ORG_NOTE = 'Keys belong to your organization, not to you, so integrations keep working if you leave.'

/**
 * Figma: "Create API key" Step 1 – Details (141:20357), Duplicate name (141:20564), Step 2 – Permissions (141:20973).
 * Validation: name required + unique among live keys, at least one permission. Submitting → busy; failure → inline error.
 */
export function CreateKeyModal({
  groups,
  existingNames,
  expiresOn,
  hiddenGroups,
  initialStep = 1,
  onClose,
  onCreate,
}: {
  groups: ApiPermissionGroup[]
  existingNames: string[]
  expiresOn: string
  hiddenGroups?: string[]
  initialStep?: 1 | 2
  onClose: () => void
  onCreate: (v: { name: string; description: string; permissions: string[] }) => Promise<void>
}) {
  const [step, setStep] = useState<1 | 2>(initialStep)
  const [name, setName] = useState(initialStep === 2 ? 'Cortex XSOAR enrichment' : '')
  const [description, setDescription] = useState('')
  const [perms, setPerms] = useState<string[]>(['alerts:read'])
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  const dup = existingNames.some((n) => n.toLowerCase() === name.trim().toLowerCase())
  const nameError = !touched ? undefined : !name.trim() ? 'Enter a name for this key.' : dup ? `A key named “${name.trim()}” already exists. Use a different name.` : undefined
  const permError = touched && step === 2 && perms.length === 0 ? 'Pick at least one permission.' : undefined

  const next = () => {
    setTouched(true)
    if (!name.trim() || dup) return
    setTouched(false)
    setStep(2)
  }
  const submit = async () => {
    setTouched(true)
    if (perms.length === 0) return
    setBusy(true)
    setFailed(null)
    try {
      await onCreate({ name: name.trim(), description, permissions: withRequired(groups, perms) })
    } catch (e) {
      setFailed((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Create API key"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <span className="mr-auto self-center text-sm text-fg-muted">Step {step} of 2</span>
          {step === 1 ? (
            <>
              <Button variant="secondary" size="lg" onClick={onClose}>
                Cancel
              </Button>
              <Button size="lg" onClick={next}>
                Next
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="lg" onClick={() => setStep(1)} disabled={busy}>
                Back
              </Button>
              <Button size="lg" onClick={submit} loading={busy}>
                {busy ? 'Creating…' : 'Create key'}
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <p className="text-sm text-fg-secondary">{ORG_NOTE}</p>
        {failed && (
          <NotificationBanner tone="error" title="We couldn’t create the key">
            {failed}
          </NotificationBanner>
        )}
        {step === 1 ? (
          <>
            <h3 className="text-base font-medium">Details</h3>
            <InputField
              label="Name"
              placeholder="e.g. Splunk SIEM sync"
              value={name}
              autoFocus
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name && setTouched(true)}
              onKeyDown={(e) => e.key === 'Enter' && next()}
              error={nameError}
              help={
                <span className="flex items-center gap-1">
                  <Icon icon={InformationCircleIcon} size={14} /> Name it after the tool or workflow that will use it.
                </span>
              }
            />
            <TextAreaField
              label="Description (optional)"
              placeholder="What does this integration do, and who owns it?"
              maxLength={256}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Expires in 90 days · {expiresOn}</p>
              <p className="text-xs text-fg-secondary">
                All keys expire after 90 days. Administrators get an email and in-app warning 14 and 3 days before.
              </p>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-fg-secondary">
              Pick only what this integration needs. Calls outside these permissions are rejected at the gateway with 403.
            </p>
            <PermissionPicker groups={groups} value={perms} onChange={setPerms} hidden={hiddenGroups} error={permError} />
          </>
        )}
      </div>
    </Modal>
  )
}

/** Figma: "Your new API key · Copy once" (141:21215). Done unlocks after "I've saved this key". */
export function NewKeySecretModal({ apiKey, secret, onDone }: { apiKey: ApiKey; secret: string; onDone: () => void }) {
  const [saved, setSaved] = useState(false)
  const short = `${secret.slice(0, 22)}…`
  const curl = `curl -s "${API_BASE_URL}/alerts?severity=critical&limit=25" \\\n  -H "x-api-key: ${secret}"`
  return (
    <Modal
      title="Your new API key"
      onClose={onDone}
      busy={!saved}
      footer={
        <Button size="lg" onClick={onDone} disabled={!saved}>
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <NotificationBanner tone="warning" title="Copy this key now — it’s shown once">
          {apiKey.name} · {apiKey.permissions.join(', ')} · expires {fmtDate(apiKey.expiresAt)}
        </NotificationBanner>
        <CodeBlock label="API key" value={secret} />
        <h3 className="text-base font-medium">Make your first call</h3>
        <CodeBlock
          label="cURL"
          value={curl}
          display={`curl -s "${API_BASE_URL}/alerts?severity=critical&limit=25" \\\n  -H "x-api-key: ${short}"`}
        />
        <CheckboxField label="I’ve saved this key somewhere secure" checked={saved} onChange={setSaved} />
      </div>
    </Modal>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 text-sm last:border-b-0">
      <span className="text-fg-muted">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  )
}

/** Figma: "Rotate key · Confirm (overlap)" (141:21560). */
export function RotateKeyModal({
  apiKey,
  newExpiry,
  overlapUntil,
  onClose,
  onConfirm,
}: {
  apiKey: ApiKey
  newExpiry: string
  overlapUntil: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <Modal
      title={`Rotate “${apiKey.name}”?`}
      icon={RefreshIcon}
      width={500}
      description="We’ll create a new key with the same name and permissions, and keep the current key working for a short overlap so you can update your integration."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            size="lg"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setFailed(null)
              try {
                await onConfirm()
              } catch (e) {
                setFailed((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Rotating…' : 'Rotate key'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {failed && (
          <NotificationBanner tone="error" title="We couldn’t rotate the key">
            {failed}
          </NotificationBanner>
        )}
        <div className="rounded-lg border border-line bg-inset">
          <Row label="New key">
            Shown once · expires <b className="font-bold">{newExpiry}</b>
          </Row>
          <Row label="Current key">
            Keeps working until <b className="font-bold">{overlapUntil}</b> (3 days)
          </Row>
          <Row label="Permissions">{apiKey.permissions.join(', ')}</Row>
        </div>
        <p className="text-xs text-fg-secondary">You can revoke the old key early from the keys table once your integration uses the new one.</p>
      </div>
    </Modal>
  )
}

/** Figma: "Revoke key · Confirm (type name)" (141:21734). Revoke unlocks when the typed name matches. */
export function RevokeKeyModal({ apiKey, onClose, onConfirm }: { apiKey: ApiKey; onClose: () => void; onConfirm: () => Promise<void> }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const recent = /min ago|h ago/.test(apiKey.lastUsed) && !/\d{2,} h/.test(apiKey.lastUsed)
  const ok = typed.trim() === apiKey.name
  return (
    <Modal
      title={`Revoke “${apiKey.name}”?`}
      tone="destructive"
      icon={CancelCircleIcon}
      width={500}
      description="The key stops working within 1 minute. Any integration still using it will get 401 errors. This can’t be undone."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="lg"
            disabled={!ok}
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setFailed(null)
              try {
                await onConfirm()
              } catch (e) {
                setFailed((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Revoking…' : 'Revoke key'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {recent && (
          <NotificationBanner tone="error" title="This key was used in the last hour">
            Something is still calling the API with it.
          </NotificationBanner>
        )}
        {failed && (
          <NotificationBanner tone="error" title="We couldn’t revoke the key">
            {failed}
          </NotificationBanner>
        )}
        <InputField
          label={`Type “${apiKey.name}” to confirm`}
          placeholder={apiKey.name}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          data-autofocus
        />
      </div>
    </Modal>
  )
}

/** Small confirm (400 wide): icon left, body, two actions. */
function SmallConfirm({
  icon,
  title,
  body,
  cancelLabel,
  confirmLabel,
  busyLabel,
  onClose,
  onConfirm,
}: {
  icon: IconSvgElement
  title: string
  body: ReactNode
  cancelLabel: string
  confirmLabel: string
  busyLabel: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <Modal
      title={title}
      tone="destructive"
      icon={icon}
      description={body}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant="danger"
            size="lg"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setFailed(null)
              try {
                await onConfirm()
              } catch (e) {
                setFailed((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? busyLabel : confirmLabel}
          </Button>
        </>
      }
    >
      {failed && (
        <p role="alert" className="flex items-center justify-center gap-2 text-xs text-error">
          <Icon icon={AlertCircleIcon} size={14} /> {failed}
        </p>
      )}
    </Modal>
  )
}

/** Figma: "Revoke previous key during overlap" (141:21884). */
export function RevokePreviousModal({ apiKey, onClose, onConfirm }: { apiKey: ApiKey; onClose: () => void; onConfirm: () => Promise<void> }) {
  const until = fmtDate(apiKey.overlapUntil ?? apiKey.expiresAt)
  return (
    <SmallConfirm
      icon={CancelCircleIcon}
      title="Revoke previous key now?"
      body={`The previous “${apiKey.name.replace(/ \(previous\)$/, '')}” key would stop working within 1 minute instead of on ${until}. Make sure your integration already uses the new key.`}
      cancelLabel={`Keep until ${until.replace(/ \d{4}$/, '')}`}
      confirmLabel="Revoke now"
      busyLabel="Revoking…"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}

/** Figma: "Delete key · Confirm (expired key)" (141:21996). */
export function DeleteKeyModal({ apiKey, onClose, onConfirm }: { apiKey: ApiKey; onClose: () => void; onConfirm: () => Promise<void> }) {
  return (
    <SmallConfirm
      icon={Delete02Icon}
      title={`Delete “${apiKey.name}”?`}
      body="This expired key moves to Deleted. It can’t be used again, and it stays in the audit log."
      cancelLabel="Cancel"
      confirmLabel="Delete key"
      busyLabel="Deleting…"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}
