import { useEffect, useRef, useState } from 'react'
import { AiMagicIcon, ArrowDown01Icon, Cancel01Icon, CheckmarkCircle02Icon, CloudUploadIcon, Delete02Icon, File02Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FieldShell, InputField, TextAreaField } from '@/components/forms/Fields'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { param } from '@/mocks/respond'
import { currentRole } from '@/mocks/session'
import { CLIENT_ORG, organizations, type CaseRecord } from '@/mocks/respond/cases'
import type { Severity } from '@/mocks/types'
import { MenuSelect, severityLabel, severityOrder, Avatar, initialsOf } from './caseMeta'
import { AddMore } from './CaseRecord'
import { FloatingMenu } from './FloatingMenu'
import { AssignPanel, TagsPanel, ThreatsPanel } from './Pickers'

interface Upload {
  id: number
  name: string
  size: number
  state: 'uploading' | 'done' | 'failed'
  pct: number
}
const kb = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)

/** "Upload / Dropzone" + file items with progress, uploaded and failed (retry) states — Start new case [3]. */
function Attachments({ files, setFiles }: { files: Upload[]; setFiles: React.Dispatch<React.SetStateAction<Upload[]>> }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const start = (u: Upload) => {
    const fail = param('upload') === 'error' || /fail/i.test(u.name)
    let pct = 0
    const t = setInterval(() => {
      pct += 20
      setFiles((fs) => fs.map((f) => (f.id === u.id ? { ...f, pct: Math.min(pct, 100), state: pct >= 100 ? (fail ? 'failed' : 'done') : 'uploading' } : f)))
      if (pct >= 100) clearInterval(t)
    }, 250)
  }
  const add = (list: FileList | null) => {
    const ups = [...(list ?? [])].map((f, i) => ({ id: Date.now() + i, name: f.name, size: f.size, state: 'uploading' as const, pct: 0 }))
    setFiles((fs) => [...fs, ...ups])
    ups.forEach(start)
  }
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), add(e.dataTransfer.files))}
        className={cn('flex h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed transition-colors', over ? 'border-line-focus bg-selected' : 'border-line-focus/60 hover:bg-control-hover')}
      >
        <span className="grid size-9 place-items-center rounded-full bg-control">
          <Icon icon={CloudUploadIcon} size={20} />
        </span>
        <span className="text-sm font-medium">Drag and drop your file here</span>
        <span className="text-xs text-fg-muted">{files.length ? 'Supported files: pdf, png, jpeg, jpg, docx' : 'Files should not be password protected'}</span>
      </button>
      <input ref={input} type="file" multiple hidden accept=".pdf,.png,.jpeg,.jpg,.docx" onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
      {files.map((f) => (
        <div key={f.id} className={cn('animate-pop flex items-center gap-3 rounded-lg border px-4 py-3', f.state === 'failed' ? 'border-error-border bg-error-bg' : 'border-line bg-alpha-50')}>
          <Icon icon={File02Icon} size={20} className={f.state === 'failed' ? 'text-error' : 'text-fg-secondary'} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={cn('truncate text-sm font-medium', f.state === 'failed' && 'text-error')}>{f.name}</span>
            <span className={cn('text-xs', f.state === 'failed' ? 'text-error' : 'text-fg-muted')}>
              {kb(f.size)} · {f.name.split('.').pop()?.toUpperCase()} · {f.state === 'uploading' ? `${f.pct}% uploaded` : f.state === 'done' ? 'Uploaded' : 'Upload failed'}
            </span>
            {f.state === 'uploading' && (
              <span className="h-1 w-full overflow-hidden rounded-full bg-control" role="progressbar" aria-valuenow={f.pct} aria-label={`Uploading ${f.name}`}>
                <span className="block h-full bg-primary transition-[width]" style={{ width: `${f.pct}%` }} />
              </span>
            )}
          </div>
          {f.state === 'done' && <Icon icon={CheckmarkCircle02Icon} size={18} className="text-success" />}
          {f.state === 'failed' && (
            <button type="button" aria-label={`Retry ${f.name}`} onClick={() => (setFiles((fs) => fs.map((x) => (x.id === f.id ? { ...x, state: 'uploading', pct: 0, name: x.name.replace(/fail/i, '') } : x))), start({ ...f, name: f.name.replace(/fail/i, '') }))} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
              <Icon icon={RefreshIcon} size={16} />
            </button>
          )}
          <button type="button" aria-label={f.state === 'uploading' ? `Cancel ${f.name}` : `Delete ${f.name}`} onClick={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
            <Icon icon={f.state === 'uploading' ? Cancel01Icon : Delete02Icon} size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-line bg-alpha-50">
      <h2 className="border-b border-line px-4 py-4 text-sm font-medium">{title}</h2>
      <div className="flex flex-col gap-6 p-4">{children}</div>
    </section>
  )
}

export interface NewCaseFormHandle {
  dirty: boolean
}

/**
 * Figma: "Respond / New case form" — Start new case [1] from an AI verdict, [2] filled, [3] attachments,
 * [4] MSSP / Super user (Select organization first); states [1.1] description generating,
 * [1.2] regeneration recommended, [1.3] validation, [2.1] submitting; pickers [5] Assign to, [5.1] / [5.2] Tags,
 * [5.3] ADD MORE threats; toasts [6] created, [6.1] couldn’t create, [6.2] description generated.
 */
export function NewCaseForm({
  initialThreats,
  fromThreat,
  onCancel,
  onCreated,
  onDirty,
}: {
  initialThreats: string[]
  fromThreat?: string
  onCancel: () => void
  onCreated: (c: CaseRecord) => void
  onDirty: (d: boolean) => void
}) {
  const toast = useToast()
  const mssp = currentRole() !== 'client'
  const threatsQ = useMockQuery(api.cases.threats)
  const people = useMockQuery(api.cases.analysts)
  const tagsQ = useMockQuery(api.cases.tags)
  const firstOrg = threatsQ.data?.find((t) => t.id === initialThreats[0])?.org
  const [org, setOrg] = useState(mssp ? '' : CLIENT_ORG)
  useEffect(() => {
    if (mssp && firstOrg && !org) setOrg(firstOrg)
  }, [firstOrg, mssp, org])
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [threats, setThreats] = useState(initialThreats)
  const [genFor, setGenFor] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [assignee, setAssignee] = useState<string | undefined>()
  const [severity, setSeverity] = useState<Severity | ''>('')
  const [tags, setTags] = useState<string[]>(fromThreat ? ['Finance', 'Sales'] : [])
  const [files, setFiles] = useState<Upload[]>([])
  const [tried, setTried] = useState(param('errors') === '1')
  const [busy, setBusy] = useState(false)
  const dirty = !!(title || desc || tags.length !== (fromThreat ? 2 : 0) || files.length || assignee || severity)
  useEffect(() => onDirty(dirty && !busy), [dirty, busy, onDirty])

  const errors = {
    org: mssp && !org ? 'Organization is required.' : undefined,
    title: !title.trim() ? 'Case title is required.' : undefined,
    desc: !desc.trim() ? 'Description is required.' : undefined,
    tags: !tags.length ? 'Add at least one tag.' : undefined,
  }
  const e = tried ? errors : ({} as Partial<typeof errors>)
  const stale = genFor !== null && genFor !== threats.join(',')
  const orgThreats = (threatsQ.data ?? []).filter((t) => !org || t.org === org)

  const generate = () => {
    setGenerating(true)
    api.cases
      .generateDescription(threats)
      .then((d) => {
        setDesc(d)
        setGenFor(threats.join(','))
        toast({ tone: 'success', title: 'Description generated', body: 'Review the AI description before you save.' })
      })
      .catch(() => toast({ tone: 'error', title: 'Couldn’t generate the description', body: 'Cognna AI didn’t respond. Write it yourself or try again.' }))
      .finally(() => setGenerating(false))
  }
  const save = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    if (files.some((f) => f.state === 'uploading')) return toast({ tone: 'warning', title: 'Attachments are still uploading', body: 'Wait for the uploads to finish, then save.' })
    setBusy(true)
    api.cases
      .create({ org, title: title.trim(), description: desc.trim(), threats, assignee, severity: severity || undefined, tags, files: files.filter((f) => f.state === 'done').map((f) => f.name), fromThreat })
      .then((c) => {
        toast({ tone: 'success', title: 'Case created', body: `${c.id} was created${assignee ? ` and assigned to ${assignee}` : ''}.` })
        onDirty(false)
        onCreated(c)
      })
      .catch(() => toast({ tone: 'error', title: 'Couldn’t create the case', body: 'Something went wrong. Your details are kept — try again.' }))
      .finally(() => setBusy(false))
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6">
        <Section title="New case">
          {fromThreat && <span className="w-fit rounded-md bg-control px-2 py-1 text-sm font-medium text-fg-secondary">From AI verdict on {fromThreat}</span>}
          {mssp && (
            <FieldShell id="nc-org" label="Select organization" required error={e.org}>
              <MenuSelect
                id="nc-org"
                label="Organization"
                value={org}
                error={!!e.org}
                onChange={(v) => {
                  setOrg(v)
                  setThreats((ts) => ts.filter((t) => threatsQ.data?.find((x) => x.id === t)?.org === v))
                }}
                options={organizations.map((o) => ({ value: o, label: o }))}
              />
            </FieldShell>
          )}
          <InputField label="Case title" required placeholder="Ex. Checking the case" value={title} error={e.title} onChange={(ev) => setTitle(ev.target.value)} className="[&_input]:h-12 [&_input]:text-base" />
          <TextAreaField
            label="Description"
            required
            labelExtra={
              <Button size="md" loading={generating} leftIcon={<Icon icon={AiMagicIcon} size={18} />} onClick={generate}>
                {generating ? '' : desc ? 'Re-generate' : 'Generate'}
              </Button>
            }
            placeholder={generating ? 'Description generating …' : 'Description...'}
            disabled={generating}
            value={generating ? '' : desc}
            error={e.desc}
            onChange={(ev) => setDesc(ev.target.value)}
            rows={2}
          />
          {stale && (
            <NotificationBanner tone="warning" title="Regeneration Recommended">
              Regenerate the description to include the latest threats.
            </NotificationBanner>
          )}
          <FieldShell id="nc-threats" label="Threat(s) Included">
            <div className="flex flex-wrap items-center gap-2">
              <FloatingMenu align="start" trigger={({ open, toggle, ref }) => <AddMore onClick={toggle} label="Add threats" expanded={open} btnRef={ref} />}>
                {() => <ThreatsPanel threats={orgThreats} value={threats} onToggle={(id, on) => setThreats((v) => (on ? [...v, id] : v.filter((x) => x !== id)))} />}
              </FloatingMenu>
              {threats.map((t) => (
                <span key={t} className="animate-pop inline-flex h-8 items-center gap-1 rounded-md bg-control px-2 text-sm font-medium text-fg-secondary">
                  {t}
                  <button type="button" aria-label={`Remove ${t}`} onClick={() => setThreats((v) => v.filter((x) => x !== t))} className="text-fg-muted hover:text-fg">
                    <Icon icon={Cancel01Icon} size={14} />
                  </button>
                </span>
              ))}
            </div>
          </FieldShell>
          <div className="grid grid-cols-2 gap-4">
            <FieldShell id="nc-assign" label="Assign to">
              <FloatingMenu
                align="start"
                matchWidth
                estimatedHeight={330}
                trigger={({ open, toggle, ref }) => (
                  <button ref={ref} id="nc-assign" type="button" onClick={toggle} aria-haspopup="dialog" aria-expanded={open} className={cn('flex h-12 w-full items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-4 text-left text-base', open ? 'border-line-focus' : 'border-line-control hover:border-line-strong')}>
                    {assignee && <Avatar initials={initialsOf(assignee)} />}
                    <span className="flex-1 truncate">{assignee ?? 'Unassigned'}</span>
                    <Icon icon={ArrowDown01Icon} size={18} className={cn('text-fg-secondary transition-transform', open && 'rotate-180')} />
                  </button>
                )}
              >
                {({ close, width }) => <AssignPanel people={people.data ?? []} value={assignee} org={org || undefined} width={width} allowUnassign onPick={(n) => (setAssignee(n), close())} />}
              </FloatingMenu>
            </FieldShell>
            <FieldShell id="nc-priority" label="Priority">
              <MenuSelect id="nc-priority" label="Priority" value={severity} onChange={(v) => setSeverity(v as Severity)} options={[...severityOrder].reverse().map((s) => ({ value: s, label: severityLabel[s] }))} />
            </FieldShell>
          </div>
          <FieldShell id="nc-tags" label="Tags" required error={e.tags}>
            <div className="flex flex-wrap items-center gap-2" aria-invalid={!!e.tags || undefined}>
              <FloatingMenu align="start" trigger={({ open, toggle, ref }) => <AddMore onClick={toggle} label="Add tags" expanded={open} btnRef={ref} />}>
                {() => (
                  <TagsPanel
                    tags={tagsQ.data ?? []}
                    value={tags}
                    onToggle={(t, on) => setTags((v) => (on ? [...v, t] : v.filter((x) => x !== t)))}
                    onCreate={(n) => api.cases.createTag(n).then(() => (tagsQ.refetch(), setTags((v) => [...v, n]), toast({ tone: 'success', title: 'Tag created', body: `“${n}” was added to the tag list.` })))}
                  />
                )}
              </FloatingMenu>
              {tags.map((t) => (
                <span key={t} className="animate-pop inline-flex h-8 items-center gap-1 rounded-md bg-control px-2 text-sm font-medium text-fg-secondary">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => setTags((v) => v.filter((x) => x !== t))} className="text-fg-muted hover:text-fg">
                    <Icon icon={Cancel01Icon} size={14} />
                  </button>
                </span>
              ))}
            </div>
          </FieldShell>
          <FieldShell id="nc-files" label="Case Attachments">
            <Attachments files={files} setFiles={setFiles} />
          </FieldShell>
        </Section>
        {fromThreat && (
          <Section title="Approval">
            <p className="-mt-2 text-sm text-fg-secondary">Cases from AI verdicts are created only on explicit per-item approval. Manually opened cases work as before.</p>
            <ul className="-mt-2 flex flex-col gap-3 text-sm">
              <li className="flex items-center gap-2">
                <Badge tone="green" dot>
                  Passed
                </Badge>
                Evaluation record: Reviewed by the quality gate.
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="green" dot>
                  Passed
                </Badge>
                Internal-artifact leak check: No internal details found.
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="green" dot>
                  Passed
                </Badge>
                Length: {desc.replace(/\s/g, '').length || 272} characters, excluding spaces.
              </li>
              <li className="flex items-center gap-2">
                <Badge tone="yellow" dot>
                  Review
                </Badge>
                Recent case on the same activity: An open case on the same activity was filed 18h 58m ago: CASE-310
              </li>
            </ul>
          </Section>
        )}
      </div>
      <div className="sticky bottom-0 z-10 flex items-center justify-between rounded-[20px] border border-line bg-alpha-70 p-6 backdrop-blur">
        <Button variant="secondary" size="lg" className="border-line-focus" leftIcon={<Icon icon={Cancel01Icon} size={20} />} onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button size="lg" loading={busy} onClick={save}>
          Save
        </Button>
      </div>
    </div>
  )
}
