import { useCallback, useState, type ReactNode } from 'react'
import {
  Alert02Icon,
  Copy01Icon,
  Download04Icon,
  FlashOffIcon,
  InformationCircleIcon,
  Key01Icon,
  Tick02Icon,
  ViewIcon,
  ViewOffIcon,
} from '@hugeicons/core-free-icons'
import { InputField, Switch, TextAreaField, UploadField, type UploadedFile } from '@/components/forms/Fields'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { OrgSensor, SensorKind } from '@/mocks/settings/orgTabs'
import { ConfirmModal, StackedFooter } from './tabs/shared'
import { useAction } from './tabs/hooks'

/**
 * Figma: Edit Organization (Super User) › "Sensors Management" (79:121053 …).
 * One row per sensor: Form Control / Switch + label, and when enabled its credential rows
 * ("Sensors / Credential row": masked value with show + copy, or a file with download).
 * Switch on → enable modal: Detect token 79:121053/79:121672 · Respond upload 79:122283/79:122884 ·
 * Windows Server secret 79:123495/79:124127 · Kubernetes 79:124749/79:125396 → toast 79:126045.
 * Switch off → "Disable <sensor> sensor" confirm 79:126609 → toast 79:127207.
 * URL flags: ?tabState=loading|empty|error · ?sensor=error (enable / disable fails).
 */
const meta: Record<SensorKind, { label: string; name: string }> = {
  detect: { label: 'Enable Detect Sensor', name: 'Detect' },
  respond: { label: 'Enable Respond Sensor', name: 'Respond' },
  kubernetes: { label: 'Enable Kubernetes Sensor', name: 'Kubernetes' },
  windows: { label: 'Enable Windows Server Sensor', name: 'Windows Server' },
  linux: { label: 'Enable Linux Server Sensor', name: 'Linux Server' },
}

const defaults = {
  node: 'configuration=client_name-.kubernetes_node,container-platform=kubernetes-daemonset,client=client_name',
  cluster: 'configuration=client_name-.kubernetes_cluster,container-platform=kubernetes-deployment,client=client_name',
  server: 'configuration=<namespace>-.client_forwarder,client=<namespace>',
}

export function OrgSensorsSection({ orgId }: { orgId: string }) {
  const toast = useToast()
  const fn = useCallback(() => api.orgTabs.sensors(orgId), [orgId])
  const q = useMockQuery(fn)
  const [local, setLocal] = useState<OrgSensor[] | null>(null)
  const sensors = local ?? q.data
  const [enabling, setEnabling] = useState<SensorKind | null>(null)
  const [disabling, setDisabling] = useState<SensorKind | null>(null)
  const { busy, run } = useAction()

  const apply = (kind: SensorKind, patch: Partial<OrgSensor>, done: string) =>
    run(
      () => api.orgTabs.setSensor(orgId, kind, patch),
      (next) => {
        setLocal(next)
        setEnabling(null)
        setDisabling(null)
        toast({ tone: 'success', title: done })
      },
      (e) => toast({ tone: 'error', title: `Couldn’t ${patch.enabled ? 'enable' : 'disable'} the ${meta[kind].name} sensor`, body: e.message }),
    )

  return (
    <section className="flex flex-col gap-6" aria-labelledby="org-sensors-title">
      <h3 id="org-sensors-title" className="text-base font-medium">
        Sensors Management
      </h3>

      {q.status === 'loading' && (
        <div className="flex flex-col gap-6" aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton h-5 w-9 rounded-full" />
              <div className="skeleton h-3.5 w-48 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
            </div>
          ))}
        </div>
      )}

      {q.status === 'error' && (
        <StateMessage
          icon={Alert02Icon}
          tone="error"
          title="Couldn’t load sensors"
          body="The service did not respond. Check your connection and try again."
          action={
            <Button variant="secondary" onClick={q.refetch}>
              Try again
            </Button>
          }
        />
      )}

      {sensors?.length === 0 && (
        <StateMessage icon={Key01Icon} title="No sensors available" body="Sensors on this organization’s plan will show here." />
      )}

      {!!sensors?.length && (
        <div className="flex flex-col">
          {sensors.map((s, i) => (
            <div key={s.kind} className={`grid grid-cols-2 items-center gap-6 py-4 ${i ? 'border-t border-line-subtle' : ''}`}>
              <Switch
                checked={s.enabled}
                onChange={(v) => (v ? setEnabling(s.kind) : setDisabling(s.kind))}
                label={meta[s.kind].label}
              />
              <div className="flex flex-col gap-2">{s.enabled && <Credentials sensor={s} />}</div>
            </div>
          ))}
        </div>
      )}

      {enabling && (
        <EnableSensorModal
          kind={enabling}
          busy={busy}
          onClose={() => setEnabling(null)}
          onEnable={(patch) => apply(enabling, { ...patch, enabled: true }, `${meta[enabling].name} sensor enabled`)}
        />
      )}
      {disabling && (
        <ConfirmModal
          title={`Disable ${meta[disabling].name} sensor`}
          body={`Are you sure you want to disable ${meta[disabling].name} sensor for this organization? It stops collecting data right away.`}
          icon={FlashOffIcon}
          tone="destructive"
          confirmLabel="Disable"
          busy={busy}
          onConfirm={() => apply(disabling, { enabled: false }, `${meta[disabling].name} sensor disabled`)}
          onClose={() => setDisabling(null)}
        />
      )}
    </section>
  )
}

function Credentials({ sensor: s }: { sensor: OrgSensor }) {
  switch (s.kind) {
    case 'detect':
      return <SecretRow label="Enrollment Token" value={s.token ?? ''} />
    case 'respond':
      return <FileRow label="Configuration file" file={s.file ?? 'configuration.zip'} />
    case 'kubernetes':
      return (
        <>
          <SecretRow label="Secret" value={s.secret ?? ''} />
          <SecretRow label="Node Agent" sub="Configuration" value={s.nodeConfig ?? ''} />
          <SecretRow label="Cluster Agent" sub="Configuration" value={s.clusterConfig ?? ''} />
        </>
      )
    default:
      return (
        <>
          <SecretRow label="Secret" value={s.secret ?? ''} />
          <SecretRow label="Configuration" value={s.configuration ?? ''} />
        </>
      )
  }
}

/** Figma: "Sensors / Credential row" — yellow left rule, label (+ sub), masked value, show + copy. */
function CredentialShell({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <div className="animate-enter flex min-h-14 items-center gap-3 rounded-lg border-l-2 border-[var(--tone-yellow-solid)] bg-alpha-50 py-2 pr-3 pl-4">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium text-fg-secondary">{label}</span>
        {sub && <span className="text-xs text-fg-muted">{sub}</span>}
      </span>
      {children}
    </div>
  )
}

function SecretRow({ label, sub, value }: { label: string; sub?: string; value: string }) {
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState(false)
  const iconBtn = 'grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg'
  return (
    <CredentialShell label={label} sub={sub}>
      <code className="max-w-[260px] truncate text-xs text-fg-muted" title={show ? value : undefined}>
        {show ? value : '••••••••••••••'}
      </code>
      <button type="button" className={iconBtn} aria-label={`${show ? 'Hide' : 'Show'} ${label}`} onClick={() => setShow((v) => !v)}>
        <Icon icon={show ? ViewOffIcon : ViewIcon} size={18} />
      </button>
      <button
        type="button"
        className={iconBtn}
        aria-label={`Copy ${label}`}
        onClick={() => {
          navigator.clipboard?.writeText(value).catch(() => {})
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        <Icon icon={copied ? Tick02Icon : Copy01Icon} size={18} className={copied ? 'text-success' : undefined} />
      </button>
    </CredentialShell>
  )
}

function FileRow({ label, file }: { label: string; file: string }) {
  const toast = useToast()
  return (
    <CredentialShell label={label} sub={file}>
      <button
        type="button"
        aria-label={`Download ${file}`}
        onClick={() => toast({ tone: 'info', title: 'Download started', body: file })}
        className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg"
      >
        <Icon icon={Download04Icon} size={18} />
      </button>
    </CredentialShell>
  )
}

function SecretInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const [show, setShow] = useState(false)
  return (
    <InputField
      label="Secret"
      required
      type={show ? 'text' : 'password'}
      autoComplete="off"
      placeholder="Enter the sensor secret"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      prefix={<Icon icon={Key01Icon} size={18} />}
      suffix={
        <button type="button" aria-label={show ? 'Hide secret' : 'Show secret'} onClick={() => setShow((s) => !s)} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
          <Icon icon={show ? ViewOffIcon : ViewIcon} size={18} />
        </button>
      }
    />
  )
}

/** Enable modal per sensor type (Figma "Enable <type> sensor"). */
function EnableSensorModal({
  kind,
  busy,
  onClose,
  onEnable,
}: {
  kind: SensorKind
  busy: boolean
  onClose: () => void
  onEnable: (patch: Partial<OrgSensor>) => void
}) {
  const [token, setToken] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<UploadedFile | null>(null)
  const [secret, setSecret] = useState('')
  const [nodeConfig, setNodeConfig] = useState(defaults.node)
  const [clusterConfig, setClusterConfig] = useState(defaults.cluster)
  const [configuration, setConfiguration] = useState(defaults.server)
  const [tried, setTried] = useState(false)

  const errors: Record<string, string | undefined> = {
    token: kind === 'detect' && !token.trim() ? 'Enter the enrollment token.' : kind === 'detect' && token.trim().length < 8 ? 'The token looks too short. Check it and try again.' : undefined,
    file: kind === 'respond' && !file ? 'Upload the configuration file.' : undefined,
    secret: (kind === 'kubernetes' || kind === 'windows' || kind === 'linux') && !secret.trim() ? 'Enter the secret.' : undefined,
  }
  const invalid = Object.values(errors).some(Boolean)
  const err = (k: string) => (tried ? errors[k] : undefined)

  const submit = () => {
    setTried(true)
    if (invalid) return
    if (kind === 'detect') onEnable({ token: token.trim(), description })
    else if (kind === 'respond') onEnable({ file: file!.name })
    else if (kind === 'kubernetes') onEnable({ secret, nodeConfig, clusterConfig })
    else onEnable({ secret, configuration })
  }

  return (
    <Modal
      title={`Enable ${meta[kind].name.toLowerCase()} sensor`}
      busy={busy}
      onClose={onClose}
      footer={
        <StackedFooter>
          <Button size="lg" loading={busy} onClick={submit}>
            Enable
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            No, Cancel
          </Button>
        </StackedFooter>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation() // the modal is portalled, but React still bubbles submit to the page form
          submit()
        }}
      >
        {kind === 'detect' && (
          <>
            <InputField
              label="Enrollment Token"
              required
              placeholder="cg-detect-…"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              error={err('token')}
              help={
                <span className="flex items-center gap-1">
                  <Icon icon={InformationCircleIcon} size={14} /> You have to type the token of this detect sensor.
                </span>
              }
            />
            <TextAreaField aria-label="Description" placeholder="Add a description (optional)" rows={5} maxLength={250} value={description} onChange={(e) => setDescription(e.target.value)} />
          </>
        )}
        {kind === 'respond' && (
          <UploadField label="Configuration File" required accept=".zip,.json,.yaml,.yml,.conf" hint="ZIP, JSON, YAML or CONF · up to 50 MB" value={file} onChange={setFile} error={err('file')} />
        )}
        {kind === 'kubernetes' && (
          <>
            <SecretInput value={secret} onChange={setSecret} error={err('secret')} />
            <TextAreaField label="Node Agent Configuration" rows={4} value={nodeConfig} onChange={(e) => setNodeConfig(e.target.value)} />
            <TextAreaField label="Cluster Agent Configuration" rows={4} value={clusterConfig} onChange={(e) => setClusterConfig(e.target.value)} />
          </>
        )}
        {(kind === 'windows' || kind === 'linux') && (
          <>
            <SecretInput value={secret} onChange={setSecret} error={err('secret')} />
            <TextAreaField label="Configuration" rows={5} value={configuration} onChange={(e) => setConfiguration(e.target.value)} />
          </>
        )}
      </form>
    </Modal>
  )
}
