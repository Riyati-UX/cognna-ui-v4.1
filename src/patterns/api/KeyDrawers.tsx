import { useState } from 'react'
import { InformationCircleIcon, LinkSquare02Icon, Notification03Icon } from '@hugeicons/core-free-icons'
import { InputField, TextAreaField } from '@/components/forms/Fields'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tabs } from '@/components/ui/Tabs'
import type { ApiKey, ApiPermissionGroup } from '@/mocks/settings/apiAccessData'
import { CodeBlock } from './CodeBlock'
import { API_BASE_URL } from './KeysSummary'
import { PermissionPicker, withRequired } from './PermissionPicker'
import { fmtDate } from './parts'

/**
 * Figma: "Edit API key · Drawer (removing a permission)" (142:21280) and
 * "Key details · Read-only (revoked key)" (142:21557). Side panel 720.
 * Edit: name (unique), description, permissions (warning per removed permission), Save → busy → toast.
 * Unsaved changes ask before closing. Read-only for expired / revoked / deleted / previous keys.
 */
export function KeyDrawer({
  apiKey,
  groups,
  existingNames,
  hiddenGroups,
  onClose,
  onSave,
}: {
  apiKey: ApiKey
  groups: ApiPermissionGroup[]
  existingNames: string[]
  hiddenGroups?: string[]
  onClose: () => void
  onSave: (v: { name: string; description: string; permissions: string[] }) => Promise<void>
}) {
  const readOnly = !(apiKey.status === 'active' || (apiKey.status === 'expiring' && !apiKey.previousOf))
  const [name, setName] = useState(apiKey.name)
  const [description, setDescription] = useState(apiKey.description)
  const [perms, setPerms] = useState(apiKey.permissions)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [confirmLeave, setConfirmLeave] = useState(false)

  const dirty =
    name !== apiKey.name || description !== apiKey.description || [...perms].sort().join() !== [...apiKey.permissions].sort().join()
  const dup = name.trim() !== apiKey.name && existingNames.some((n) => n.toLowerCase() === name.trim().toLowerCase())
  const nameError = !name.trim() ? 'Enter a name for this key.' : dup ? `A key named “${name.trim()}” already exists. Use a different name.` : undefined
  const permError = perms.length === 0 ? 'Pick at least one permission.' : undefined
  const close = () => (dirty && !readOnly ? setConfirmLeave(true) : onClose())

  const save = async () => {
    if (nameError || permError) return
    setBusy(true)
    setFailed(null)
    try {
      await onSave({ name: name.trim(), description: description.trim(), permissions: withRequired(groups, perms) })
    } catch (e) {
      setFailed((e as Error).message)
      setBusy(false)
    }
  }

  const ended =
    apiKey.status === 'revoked'
      ? { title: 'This key is revoked and can’t be edited.', body: `Revoked ${fmtDate(apiKey.revokedAt ?? apiKey.expiresAt)}${apiKey.revokedBy ? ` by ${apiKey.revokedBy}` : ''}.` }
      : apiKey.status === 'deleted'
        ? { title: 'This key is deleted and can’t be edited.', body: 'It stays in the audit log.' }
        : apiKey.status === 'expired'
          ? { title: 'This key has expired and can’t be edited.', body: `Expired ${fmtDate(apiKey.expiresAt)}. Create a new key to reconnect the integration.` }
          : { title: 'This is the previous key of a rotation.', body: `It keeps working until ${fmtDate(apiKey.overlapUntil ?? apiKey.expiresAt)}, then expires.` }

  return (
    <>
      <SidePanel
        title="API keys"
        onClose={close}
        busy={busy}
        footer={
          readOnly ? (
            <Button variant="secondary" size="lg" onClick={onClose}>
              Close
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="lg" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button size="lg" onClick={save} loading={busy} disabled={!dirty || !!nameError || !!permError}>
                {busy ? 'Saving…' : 'Save changes'}
              </Button>
            </>
          )
        }
      >
        <div className="flex flex-col gap-5">
          {readOnly && (
            <NotificationBanner
              tone="info"
              title={ended.title}
              icon={<Icon icon={Notification03Icon} size={20} className="shrink-0 text-fg-secondary" />}
              className="!border-line-strong !bg-raised"
            >
              {ended.body}
            </NotificationBanner>
          )}
          {failed && (
            <NotificationBanner tone="error" title="We couldn’t save your changes">
              {failed}
            </NotificationBanner>
          )}
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-fg-muted">Created</dt>
              <dd>
                {fmtDate(apiKey.createdAt)} by {apiKey.createdBy}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-fg-muted">Expires</dt>
              <dd>{fmtDate(apiKey.expiresAt)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-fg-muted">Key prefix</dt>
              <dd>{apiKey.prefix}…</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-fg-muted">Last used</dt>
              <dd>{apiKey.lastUsed}</dd>
            </div>
          </dl>
          <InputField
            label="Name"
            value={name}
            disabled={readOnly || busy}
            onChange={(e) => setName(e.target.value)}
            error={readOnly ? undefined : nameError}
            maxLength={80}
            help={
              <span className="flex items-center gap-1">
                <Icon icon={InformationCircleIcon} size={14} /> Name it after the tool or workflow that will use it.
              </span>
            }
          />
          <TextAreaField
            label="Description (optional)"
            value={description}
            disabled={readOnly || busy}
            maxLength={256}
            onChange={(e) => setDescription(e.target.value)}
          />
          {readOnly ? (
            <p className="text-sm">Permissions: {apiKey.permissions.join(', ')}</p>
          ) : (
            <PermissionPicker groups={groups} value={perms} onChange={setPerms} original={apiKey.permissions} hidden={hiddenGroups} error={permError} />
          )}
        </div>
      </SidePanel>
      {confirmLeave && (
        <Modal
          title="Discard changes?"
          tone="warning"
          icon={Notification03Icon}
          description="You have unsaved changes to this key. If you leave now, they’ll be lost."
          onClose={() => setConfirmLeave(false)}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => setConfirmLeave(false)}>
                Keep editing
              </Button>
              <Button variant="danger" size="lg" onClick={onClose}>
                Discard
              </Button>
            </>
          }
        />
      )}
    </>
  )
}

const steps = [
  { title: 'Create a key', body: <>In Keys, click <b className="font-bold text-fg">New API key</b>, pick the permissions your tool needs and copy the key. It’s shown once.</> },
  { title: 'Send it in the x-api-key header', body: <>Every request goes to <b className="font-bold text-fg">{API_BASE_URL}</b> over TLS 1.2+ with the header x-api-key.</> },
  { title: 'Page with cursors', body: <>List endpoints return next_cursor. Pass it back as ?cursor= until it’s empty.</> },
  { title: 'Handle errors and limits', body: <>Errors follow <b className="font-bold text-fg">RFC 9457 (application/problem+json)</b>. On 429, wait for Retry-After seconds.</> },
]

const CURL = `curl -s "${API_BASE_URL}/alerts?severity=critical&limit=25" \\\n  -H "x-api-key: $COGNNA_API_KEY" \\\n  -H "Accept: application/json"`
const RESPONSE = `{\n  "data": [\n    { "id": "AL-20931", "severity": "critical", "title": "Impossible travel for a privileged account", "status": "open" }\n  ],\n  "next_cursor": "eyJpZCI6IkFMLTIwOTMxIn0"\n}`

/** Figma: "Quick start · Drawer" (142:21715). */
export function QuickStartPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'curl' | 'response'>('curl')
  const links = [
    { label: 'OpenAPI 3.1 spec', href: 'https://docs.cognna.example/api/openapi.json' },
    { label: 'API documentation', href: 'https://docs.cognna.example/api/v1' },
    { label: 'Postman collection · after GA' },
    { label: 'ServiceNow / JSM / Splunk cookbooks · after GA' },
  ]
  return (
    <SidePanel title="API Access" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <p className="text-sm">Make your first call in under 2 minutes.</p>
        <ol className="flex flex-col gap-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-md border border-line-brand bg-alpha-50 text-xs text-fg-secondary">{i + 1}</span>
              <span className="flex flex-col gap-1">
                <span className="text-base font-medium">{s.title}</span>
                <span className="text-sm text-fg-secondary">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
        <CodeBlock
          value={tab === 'curl' ? CURL : RESPONSE}
          header={<Tabs label="Example" variant="line" items={[{ id: 'curl', label: 'cURL' }, { id: 'response', label: 'Example response' }]} value={tab} onChange={setTab} className="!border-0" />}
          footer={
            <span className="flex items-center gap-4">
              <span>
                Over-limit calls return <b className="font-bold text-fg">429</b> with Retry-After.
              </span>
              <a href="https://docs.cognna.example/api/v1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-link hover:underline">
                API reference <Icon icon={LinkSquare02Icon} size={16} />
              </a>
            </span>
          }
        />
        <div className="flex flex-wrap gap-2">
          {links.map((l) =>
            l.href ? (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="inline-flex h-7 items-center rounded-md border border-[var(--tone-blue-border)] bg-[var(--tone-blue-bg)] px-2 text-sm text-[var(--tone-blue-fg)] hover:underline">
                {l.label}
              </a>
            ) : (
              <span key={l.label} className="inline-flex h-7 items-center rounded-md border border-line-strong px-2 text-sm text-fg-muted">
                {l.label}
              </span>
            ),
          )}
        </div>
      </div>
    </SidePanel>
  )
}
