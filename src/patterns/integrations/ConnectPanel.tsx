import { useState } from 'react'
import { SidePanel } from '@/components/layout/SidePanel'
import { InputField, Switch, TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { Connection, ConnectionInput, Integration } from '@/mocks/settings/integrations'
import { IntegrationLogo } from './IntegrationLogo'

/**
 * Figma: "Connect side panel" (136:11509) · validation (136:11865) · submitting (136:12209)
 * and "Edit connection" (136:12553). Side panel, 760 wide.
 * Sections: Integration settings (name, description, account/project id) · Credentials File
 * (Credentials JSON, required, must parse) · Advanced options (scopes, at least one).
 * Edit mode: prefilled, footer gets "Revoke Connection" (danger) and "Save Changes".
 */
export function ConnectPanel({
  integration,
  connection,
  onClose,
  onSubmit,
  onRevoke,
}: {
  integration: Integration
  /** Edit mode when set. */
  connection?: Connection
  onClose: () => void
  onSubmit: (input: ConnectionInput) => Promise<void>
  onRevoke?: () => void
}) {
  const edit = !!connection
  const [form, setForm] = useState<ConnectionInput>(() => ({
    name: connection?.name ?? '',
    description: connection?.description ?? '',
    accountId: connection?.accountId ?? '',
    credentials: '',
    scopes: connection?.scopes ?? integration.scopes,
  }))
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const errors = validate(form, edit)
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : undefined)
  const set = <K extends keyof ConnectionInput>(k: K, v: ConnectionInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const submit = async () => {
    setSubmitted(true)
    setFailure(null)
    if (Object.values(errors).some(Boolean)) {
      document
        .querySelector<HTMLElement>('[aria-invalid="true"], [data-scope-error]')
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    setBusy(true)
    try {
      await onSubmit(form)
    } catch (e) {
      setFailure((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <SidePanel
      title="Integrations"
      width={760}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          {edit && (
            <Button
              variant="danger"
              size="lg"
              className="mr-auto"
              onClick={onRevoke}
              disabled={busy}
            >
              Revoke Connection
            </Button>
          )}
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button size="lg" onClick={submit} loading={busy}>
            {edit ? (busy ? 'Saving…' : 'Save Changes') : busy ? 'Connecting…' : 'Connect'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        noValidate
      >
        <div className="flex items-center gap-3">
          <IntegrationLogo vendor={integration.vendor} size={32} />
          <p className="text-sm text-fg-secondary">
            Configure <span className="font-medium text-fg">{integration.name}</span> for the
            selected agent policy.
          </p>
        </div>

        {failure && (
          <NotificationBanner
            tone="error"
            title={edit ? 'Couldn’t save the connection' : 'Couldn’t connect the integration'}
          >
            {failure}
          </NotificationBanner>
        )}
        {submitted && Object.values(errors).some(Boolean) && (
          <NotificationBanner tone="error" title="Check the highlighted fields">
            Fix the fields below to {edit ? 'save your changes' : 'add the integration'}.
          </NotificationBanner>
        )}

        <section className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <h3 className="text-lg font-medium">Integration settings</h3>
            <p className="text-sm text-fg-secondary">
              Choose a name and description to help identify how this integration will be used
            </p>
          </header>
          <InputField
            label="Integration name"
            placeholder="Organization Internal Integration Name"
            value={form.name}
            maxLength={80}
            onChange={(e) => set('name', e.target.value)}
            disabled={busy}
          />
          <TextAreaField
            label="Description"
            placeholder="Add description to help identify how this integration will be used."
            value={form.description}
            maxLength={300}
            onChange={(e) => set('description', e.target.value)}
            disabled={busy}
          />
          <InputField
            label={integration.vendor.accountLabel}
            placeholder={integration.vendor.accountLabel}
            value={form.accountId}
            onChange={(e) => set('accountId', e.target.value)}
            disabled={busy}
          />
        </section>

        <section className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <h3 className="text-lg font-medium">Credentials File</h3>
            <p className="text-sm text-fg-secondary">
              Paste the service account key ({integration.vendor.name}) as JSON. It is encrypted and
              never shown again.
            </p>
          </header>
          <TextAreaField
            label="Credentials JSON"
            required={!edit}
            placeholder={
              edit
                ? '{ "type": "service_account", … }  — leave empty to keep the current key'
                : 'Credentials Json'
            }
            value={form.credentials}
            onChange={(e) => set('credentials', e.target.value)}
            error={show('credentials')}
            help={edit ? 'Leave empty to keep the current key.' : undefined}
            className="[&_textarea]:font-mono"
            disabled={busy}
          />
        </section>

        <section className="flex flex-col gap-4" data-scope-error={show('scopes') ? '' : undefined}>
          <header className="flex flex-col gap-2">
            <h3 className="text-lg font-medium">Advanced options</h3>
            <p
              className={show('scopes') ? 'text-xs text-error' : 'text-xs text-fg-secondary'}
              role={show('scopes') ? 'alert' : undefined}
            >
              Please enable at least one scope to add the integration
            </p>
          </header>
          <ul className="flex flex-col gap-4">
            {integration.scopes.map((s) => (
              <li key={s}>
                <Switch
                  checked={form.scopes.includes(s)}
                  onChange={(v) =>
                    set('scopes', v ? [...form.scopes, s] : form.scopes.filter((x) => x !== s))
                  }
                  label={s}
                  disabled={busy}
                />
              </li>
            ))}
          </ul>
        </section>
      </form>
    </SidePanel>
  )
}

function validate(f: ConnectionInput, edit: boolean) {
  let credentials: string | undefined
  if (!f.credentials.trim()) {
    if (!edit) credentials = 'Paste the credentials JSON.'
  } else {
    try {
      const v = JSON.parse(f.credentials)
      if (typeof v !== 'object' || v === null) credentials = 'Credentials must be a JSON object.'
    } catch {
      credentials = 'This isn’t valid JSON. Paste the whole key file, including the braces.'
    }
  }
  return { credentials, scopes: f.scopes.length === 0 ? 'Enable at least one scope.' : undefined }
}
