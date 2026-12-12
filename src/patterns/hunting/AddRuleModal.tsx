import { useRef, useState } from 'react'
import { Cancel01Icon, CheckmarkCircle02Icon, CloudUploadIcon, Delete02Icon, File01Icon, InformationCircleIcon, RefreshIcon } from '@hugeicons/core-free-icons'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { FieldShell, InputField, SelectField, TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { cn } from '@/lib/cn'
import type { RuleInput } from '@/mocks/investigate/hunting'
import { mitreTactics, ruleTypes, type HuntRule, type HuntSeverity, type RuleType } from '@/mocks/investigate/huntingData'
import { severityOptions } from './meta'

interface UploadItem {
  id: number
  name: string
  size: number
  progress: number
  state: 'uploading' | 'done' | 'error'
}
/** Rule content checks for the single-value types (hash length, IPv4, domain). */
const contentPatterns: Partial<Record<RuleType, { re: RegExp; msg: string }>> = {
  Hash: { re: /^[a-f0-9]{32}$|^[a-f0-9]{40}$|^[a-f0-9]{64}$/i, msg: 'Enter an MD5, SHA-1 or SHA-256 hash.' },
  IP: { re: /^(\d{1,3}\.){3}\d{1,3}$/, msg: 'Enter a valid IPv4 address, e.g. 203.0.113.24.' },
  Domain: { re: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i, msg: 'Enter a domain, e.g. update-check.example.' },
}
const supported = /\.(pdf|csv|xlsx?|docx?|html?)$/i
let seq = 0

export type AddRuleResult = { kind: 'manual'; rule: RuleInput } | { kind: 'import'; count: number }

/**
 * Figma: "Pattern / Investigate / Add rule modal" (349:123626) — tabs Add manually / Import rules.
 * Manually: Severity *, Rule type * → Rule content * (Hash · File name · Domain · IP) or YAML content +
 * MITRE Att&ck tactic * (SIGMA · YARA) [2]–[2.3]. Import: URL or file upload, password-protected files,
 * upload progress / uploaded / error with retry [2.4]–[2.7]. Editing a rule reuses the manual tab.
 * Shared by Hunting details, Scheduled hunts and the hunt builder (Add new hunt · Start hunt, via `useRuleEditor`).
 */
export function AddRuleModal({
  onClose,
  onSubmit,
  busy,
  error,
  initial,
  initialTab = 'manual',
  existing = [],
}: {
  onClose: () => void
  onSubmit: (r: AddRuleResult) => void
  busy?: boolean
  error?: string | null
  initial?: HuntRule
  initialTab?: 'manual' | 'import'
  /** Rules already in the hunt (duplicate check). */
  existing?: Pick<HuntRule, 'id' | 'type' | 'value'>[]
}) {
  const [tab, setTab] = useState<'manual' | 'import'>(initial ? 'manual' : initialTab)
  const [severity, setSeverity] = useState<HuntSeverity | ''>(initial?.severity ?? '')
  const [type, setType] = useState<RuleType | ''>(initial?.type ?? '')
  const [content, setContent] = useState(initial?.value ?? '')
  const [mitre, setMitre] = useState<string[]>(initial?.mitre ?? [])
  const [url, setUrl] = useState('')
  const [files, setFiles] = useState<UploadItem[]>([])
  const [protectedFile, setProtectedFile] = useState(false)
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const yaml = type === 'SIGMA' || type === 'YARA'

  const errs = {
    severity: !severity ? 'Severity is required.' : undefined,
    type: !type ? 'Rule type is required.' : undefined,
    content: !type
      ? undefined
      : !content.trim()
        ? 'Rule content is required.'
        : contentPatterns[type] && !contentPatterns[type]!.re.test(content.trim())
          ? contentPatterns[type]!.msg
          : existing.some((r) => r.id !== initial?.id && r.type === type && r.value.toLowerCase() === content.trim().toLowerCase())
            ? 'This rule is already in the hunt.'
            : undefined,
    mitre: yaml && !mitre.length ? 'Pick at least one tactic.' : undefined,
    source: !url.trim() && !files.some((f) => f.state === 'done') ? 'Add a URL or upload a file.' : undefined,
    url: url.trim() && !/^https?:\/\/\S+\.\S+/.test(url.trim()) ? 'Enter a valid URL, e.g. https://intel.example/rules.csv' : undefined,
    password: protectedFile && !password ? 'File password is required.' : undefined,
  }

  const upload = (list: FileList | null) => {
    if (!list) return
    ;[...list].forEach((f) => {
      const id = ++seq
      const bad = !supported.test(f.name)
      setFiles((xs) => [...xs, { id, name: f.name, size: f.size, progress: 0, state: 'uploading' }])
      const tick = (p: number) => {
        if (p >= 100 || (bad && p >= 30)) {
          setFiles((xs) => xs.map((x) => (x.id === id ? { ...x, progress: 100, state: bad ? 'error' : 'done' } : x)))
          return
        }
        setFiles((xs) => xs.map((x) => (x.id === id ? { ...x, progress: p } : x)))
        setTimeout(() => tick(p + 15), 180)
      }
      tick(0)
    })
  }

  const submit = () => {
    setTried(true)
    if (tab === 'manual') {
      if (errs.severity || errs.type || errs.content || errs.mitre) return
      onSubmit({ kind: 'manual', rule: { type: type as RuleType, value: content.trim(), severity: severity as HuntSeverity, mitre: yaml ? mitre : undefined } })
    } else {
      if (errs.source || errs.url || errs.password) return
      const done = files.filter((f) => f.state === 'done').length
      onSubmit({ kind: 'import', count: Math.max(1, done * 3 + (url.trim() ? 2 : 0)) })
    }
  }

  const fmt = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)

  return (
    <Modal
      title={initial ? 'Edit rule' : 'Add rule'}
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Button size="lg" className="w-full" onClick={submit} loading={busy}>
          {initial ? 'Save rule' : 'Confirm'}
        </Button>
      }
    >
      <div className="-mx-6 -mt-6 mb-4 grid grid-cols-2 border-b border-line bg-alpha-50" role="tablist" aria-label="Add rule">
        {(['manual', 'import'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            disabled={!!initial && t === 'import'}
            onClick={() => (setTab(t), setTried(false))}
            className={cn(
              'relative h-[52px] text-sm transition-colors disabled:opacity-40',
              tab === t ? 'font-medium text-fg after:absolute after:inset-x-0 after:bottom-[-1px] after:h-0.5 after:bg-line-focus' : 'text-fg-muted hover:text-fg-secondary',
            )}
          >
            {t === 'manual' ? 'Add manually' : 'Import rules'}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        {error && <NotificationBanner tone="error" title={error} />}
        {tab === 'manual' ? (
          <>
            <SelectField
              label="Severity"
              required
              value={severity}
              onChange={(e) => setSeverity(e.target.value as HuntSeverity)}
              options={severityOptions}
              placeholder="Select from list"
              error={tried ? errs.severity : undefined}
            />
            <SelectField
              label="Rule type"
              required
              value={type}
              onChange={(e) => setType(e.target.value as RuleType)}
              options={ruleTypes.map((t) => ({ value: t, label: t }))}
              placeholder="Select from list"
              error={tried ? errs.type : undefined}
            />
            {type && !yaml && (
              <InputField label="Rule content" required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Type rule content …" error={tried ? errs.content : undefined} />
            )}
            {yaml && (
              <>
                <TextAreaField
                  label="Rule content"
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Start by typing some YAML content"
                  rows={3}
                  className="[&_textarea]:font-mono"
                  error={tried ? errs.content : undefined}
                />
                <FieldShell id="mitre" label="MITRE Att&ck tactic" required error={tried ? errs.mitre : undefined}>
                  <div className={cn('relative flex min-h-10 flex-wrap items-center gap-1.5 rounded-[var(--input-radius)] border bg-inset py-1.5 pr-8 pl-2', tried && errs.mitre ? 'border-error-solid' : 'border-line-control')}>
                    {mitre.map((m) => (
                      <span key={m} className="inline-flex h-6 items-center gap-1 rounded-md bg-control px-2 text-xs text-fg-secondary">
                        {m}
                        <button type="button" aria-label={`Remove ${m}`} onClick={() => setMitre((xs) => xs.filter((x) => x !== m))}>
                          <Icon icon={Cancel01Icon} size={12} />
                        </button>
                      </span>
                    ))}
                    <select
                      id="mitre"
                      aria-label="Add MITRE tactic"
                      value=""
                      onChange={(e) => e.target.value && setMitre((xs) => [...xs, e.target.value])}
                      className="min-w-[80px] flex-1 appearance-none bg-transparent text-sm text-fg-muted outline-none"
                    >
                      <option value="" className="bg-raised">
                        {mitre.length ? '' : 'Select from list'}
                      </option>
                      {mitreTactics
                        .filter((t) => !mitre.includes(t))
                        .map((t) => (
                          <option key={t} value={t} className="bg-raised text-fg">
                            {t}
                          </option>
                        ))}
                    </select>
                  </div>
                </FieldShell>
              </>
            )}
          </>
        ) : (
          <>
            <InputField
              label="Extract via URL or upload an attachment"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Https://"
              error={tried ? errs.url ?? errs.source : undefined}
              help={
                <span className="flex items-center gap-1">
                  <Icon icon={InformationCircleIcon} size={14} /> Supported files: PDF, CSV, Excel, Docx or HTML
                </span>
              }
            />
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                upload(e.dataTransfer.files)
              }}
              className="flex flex-col items-center gap-2 rounded-[var(--input-radius)] border border-dashed border-line-focus bg-inset px-4 py-5 text-center hover:bg-control-hover"
            >
              <span className="grid size-10 place-items-center rounded-full bg-control text-fg-secondary">
                <Icon icon={CloudUploadIcon} size={20} />
              </span>
              <span className="text-sm font-medium">Drag and drop your file here</span>
              <span className="text-xs text-fg-muted">Files should not be password protected</span>
            </button>
            <input ref={input} type="file" multiple hidden onChange={(e) => (upload(e.target.files), (e.target.value = ''))} />
            {files.length > 0 && (
              <ul className="flex flex-col gap-2" aria-label="Uploaded files">
                {files.map((f) => (
                  <li
                    key={f.id}
                    className={cn(
                      'animate-pop flex items-center gap-3 rounded-[var(--input-radius)] border px-3 py-2.5',
                      f.state === 'error' ? 'border-error-border bg-error-bg' : 'border-line-control bg-inset',
                    )}
                  >
                    <Icon icon={File01Icon} size={22} className={f.state === 'error' ? 'text-error' : 'text-fg-secondary'} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-sm font-medium">{f.name}</span>
                      <span className={cn('text-xs', f.state === 'error' ? 'text-error' : 'text-fg-muted')}>
                        {fmt(f.size)} · {f.name.split('.').pop()?.toUpperCase()} ·{' '}
                        {f.state === 'uploading' ? `${f.progress}% uploaded` : f.state === 'done' ? 'Uploaded' : 'Unsupported file type'}
                      </span>
                      {f.state === 'uploading' && (
                        <span className="h-1 overflow-hidden rounded-full bg-control">
                          <span className="block h-full bg-primary transition-[width]" style={{ width: `${f.progress}%` }} />
                        </span>
                      )}
                    </span>
                    {f.state === 'done' && <Icon icon={CheckmarkCircle02Icon} size={18} className="text-success" />}
                    {f.state === 'error' && (
                      <button type="button" aria-label={`Retry ${f.name}`} onClick={() => setFiles((xs) => xs.map((x) => (x.id === f.id ? { ...x, name: x.name.replace(/\.\w+$/, '.csv'), state: 'done', progress: 100 } : x)))} className="text-fg-secondary hover:text-fg">
                        <Icon icon={RefreshIcon} size={18} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={f.state === 'uploading' ? `Cancel ${f.name}` : `Remove ${f.name}`}
                      onClick={() => setFiles((xs) => xs.filter((x) => x.id !== f.id))}
                      className="text-fg-secondary hover:text-fg"
                    >
                      <Icon icon={f.state === 'uploading' ? Cancel01Icon : Delete02Icon} size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <CheckboxField label="File is password protected" checked={protectedFile} onChange={setProtectedFile} />
            {protectedFile && (
              <InputField label="File password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter file password" error={tried ? errs.password : undefined} />
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
