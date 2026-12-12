import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AiBrain01Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  LinkSquare02Icon,
  Loading03Icon,
  Notification03Icon,
  PencilEdit02Icon,
  RefreshIcon,
  Search01Icon,
  SearchRemoveIcon,
  Share08Icon,
  SparklesIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { FieldRow, FieldValue, Section, fmtTime, useCopy } from './meta'

const sevWord = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' }

/** Figma: "Side panel / AI summary" (421:194629) inside "Section · AI Summary" — empty → Summarize → text with feedback, copy, share, regenerate, Full summary. */
export function AiSummarySection({ threat, onChanged, compact }: { threat: Threat; onChanged: (t: Threat) => void; compact?: boolean }) {
  const toast = useToast()
  const copy = useCopy()
  const [busy, setBusy] = useState(false)
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [full, setFull] = useState(false)
  const run = () => {
    setBusy(true)
    api.threats
      .summarize(threat.id)
      .then(onChanged, (e: Error) => toast({ tone: 'error', title: 'Unable to generate', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Section
      title="AI Summary"
      icon={compact ? <Icon icon={SparklesIcon} size={20} className="text-[var(--tone-yellow-fg)]" /> : undefined}
      extra={!compact && <span className="rounded-md bg-fg px-2 py-1 text-2xs font-bold text-page">BETA</span>}
    >
      {busy ? (
        <div className="flex flex-col items-center gap-3 py-6 text-sm text-fg-secondary" role="status">
          <Icon icon={Loading03Icon} size={24} className="animate-spin text-link" />
          Cognna AI is reading the alert…
        </div>
      ) : threat.aiSummary ? (
        <div className="flex flex-col gap-3 px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-fg-muted">Is this accurate and helpful?</span>
            {(['up', 'down'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={vote === v}
                aria-label={v === 'up' ? 'Helpful' : 'Not helpful'}
                onClick={() => (setVote(v), toast({ tone: 'success', title: 'Thanks for your feedback!', body: 'Your rating helps Cognna AI improve future summaries.' }))}
                className={cn('grid size-8 place-items-center rounded-md hover:bg-control-hover', vote === v ? 'text-link' : 'text-fg-secondary')}
              >
                <Icon icon={v === 'up' ? ThumbsUpIcon : ThumbsDownIcon} size={18} />
              </button>
            ))}
          </div>
          <p className="animate-fade text-sm leading-6">{threat.aiSummary}</p>
          <div className="flex items-center gap-2">
            <IconBtn label="Copy summary" icon={Copy01Icon} onClick={() => copy('AI summary', threat.aiSummary!)} />
            <IconBtn label="Share summary" icon={Share08Icon} onClick={() => copy('Share link', `${window.location.origin}/detect/threats/${threat.id}`)} />
            <IconBtn label="Regenerate summary" icon={RefreshIcon} onClick={run} />
            <Button variant="secondary" size="sm" leftIcon={<Icon icon={SparklesIcon} size={16} />} onClick={() => setFull(true)} className="border-primary">
              Full summary
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-6 text-sm text-fg-secondary">
          AI summary will appear {compact ? 'once it’s generated.' : 'here once it’s generated.'}
          <Button size={compact ? 'sm' : 'md'} leftIcon={<Icon icon={SparklesIcon} size={18} />} onClick={run}>
            {compact ? 'Summarize alert' : 'Summarize'}
          </Button>
        </div>
      )}
      {full && threat.aiSummary && (
        <Modal title="Full AI summary" description={`${threat.id} · ${threat.title}`} width={640} onClose={() => setFull(false)} footer={<Button onClick={() => setFull(false)}>Done</Button>}>
          <div className="flex flex-col gap-3 text-sm leading-6">
            <p>{threat.aiSummary}</p>
            <p className="text-fg-secondary">
              Timeline: the first event was seen at {fmtTime(threat.timestamp)} on {threat.host} ({threat.assetIp}). The source address {threat.sourceIp} reached {threat.destIp}. {threat.mitre.length ? `The behaviour maps to ${threat.mitre.map((m) => `${m.technique} (${m.techniqueId})`).join(', ')}.` : 'The destination is on a Cognna threat-intelligence block list.'}
            </p>
            <p className="text-fg-secondary">Recommended next steps: isolate {threat.host}, reset the credentials of {threat.user}, and open a case if the activity is confirmed.</p>
          </div>
        </Modal>
      )}
    </Section>
  )
}

function IconBtn({ label, icon, onClick }: { label: string; icon: typeof Copy01Icon; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg">
      <Icon icon={icon} size={18} />
    </button>
  )
}

/** Figma: "Section · Threat Overview" (Summary / Content / Key-value) — Detection type, organization, description (+ source, tags in the panel). */
export function ThreatOverviewSection({ threat, panel, tagsSlot }: { threat: Threat; panel?: boolean; tagsSlot?: React.ReactNode }) {
  return (
    <Section title={panel ? 'Alert Overview' : 'Threat Overview'}>
      <dl className={cn('grid gap-x-8 gap-y-4', panel ? 'grid-cols-1' : 'grid-cols-2')}>
        {panel && <KV label="Threat description">{threat.description}</KV>}
        <KV label="Detection Type">{threat.detectionType}</KV>
        <KV label="Organization">{threat.org}</KV>
        {panel && (
          <KV label="Detection Source">
            {threat.detectionSource === 'Scheduled Hunt' ? (
              <Link to={withFlags('/investigate/scheduled-hunts')} className="inline-flex items-center gap-1 text-xs font-medium text-link underline">
                Scheduled Hunt <Icon icon={LinkSquare02Icon} size={16} />
              </Link>
            ) : (
              threat.detectionSource
            )}
          </KV>
        )}
        {panel && tagsSlot && <KV label="Tags">{tagsSlot}</KV>}
        {!panel && (
          <div className="col-span-2">
            <KV label="Threat description">{threat.description}</KV>
          </div>
        )}
      </dl>
    </Section>
  )
}

function KV({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-fg-muted">{label}</dt>
      <dd className="text-sm text-fg">{children}</dd>
    </div>
  )
}

/** Figma: "Section · Highlighted fields" — Accordion / Content Row list (two columns in the side panel). */
export function HighlightedFields({ threat, panel }: { threat: Threat; panel?: boolean }) {
  const fields = threat.detectionType === 'Cognna Threat Intelligence' ? threat.fields.filter((f) => !['Process Tree', 'Rule type', 'File Hash SHA2'].includes(f.label)) : threat.fields
  return (
    <Section title="Highlighted fields">
      {panel ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          {fields.slice(0, 9).map((f) => (
            <KV key={f.label} label={f.label}>
              <FieldValue kind={f.kind} value={f.value} hostId={threat.hostId} />
            </KV>
          ))}
        </dl>
      ) : (
        <dl>
          {fields.map((f) => (
            <FieldRow key={f.label} label={f.label}>
              <FieldValue kind={f.kind} value={f.value} hostId={threat.hostId} />
            </FieldRow>
          ))}
        </dl>
      )}
    </Section>
  )
}

/** Figma: "Section · MITRE ATT&CK" with "Side panel / MITRE chain" rows (tactic › technique › sub-technique, each opens attack.mitre.org). */
export function MitreSection({ threat }: { threat: Threat }) {
  const url = (id: string) => `https://attack.mitre.org/${id.startsWith('TA') ? 'tactics' : 'techniques'}/${id.replace('.', '/')}/`
  const Chip = ({ label, id }: { label: string; id: string }) => (
    <a href={url(id)} target="_blank" rel="noreferrer" className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-[var(--tone-blue-bg)] px-2 text-sm font-medium hover:brightness-125">
      {label} ({id}) <Icon icon={LinkSquare02Icon} size={16} />
    </a>
  )
  return (
    <Section title="MITRE ATT&CK">
      <ul className="flex flex-col gap-6">
        {threat.mitre.map((m, i) => (
          <li key={i} className="flex flex-col gap-1">
            <Chip label={m.tactic} id={m.tacticId} />
            <span className="flex items-center gap-1 pl-1">
              <span className="h-3 w-3 border-b border-l border-line-strong" aria-hidden />
              <Chip label={m.technique} id={m.techniqueId} />
            </span>
            {m.sub && m.subId && (
              <span className="flex items-center gap-1 pl-8">
                <span className="h-3 w-3 border-b border-l border-line-strong" aria-hidden />
                <Chip label={m.sub} id={m.subId} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}

/** Figma: "[1.3] Threat details · Marked as false positive" banner with Edit Reason. */
export function FalsePositiveBanner({ threat, onEdit, panel }: { threat: Threat; onEdit: () => void; panel?: boolean }) {
  const fp = threat.falsePositive!
  if (panel)
    return (
      <div className="animate-enter flex flex-col gap-3 rounded-xl bg-primary p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-6 place-items-center rounded-sm border border-fg text-2xs font-bold">FP</span>
          <span className="flex-1 font-medium">Marked as False Positive</span>
          <Button variant="secondary" size="sm" leftIcon={<Icon icon={PencilEdit02Icon} size={16} />} onClick={onEdit}>
            Edit
          </Button>
        </div>
        <p className="text-sm">
          Marked as false positive by <b>{fp.by}</b> on <b>{fmtTime(fp.at)}</b> due to the following reason:
          <br />
          <b>{fp.reason}</b>
        </p>
      </div>
    )
  return (
    <div className="animate-enter flex gap-3 rounded-lg border border-line-strong bg-raised p-4">
      <Icon icon={Notification03Icon} size={20} className="mt-0.5 text-fg-secondary" />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Marked as False Positive</p>
        <p className="text-sm text-fg-secondary">
          Marked as false positive by {fp.by} on {fmtTime(fp.at)} due to {fp.reason.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.
        </p>
        <Button variant="secondary" className="w-fit border-primary" onClick={onEdit}>
          Edit Reason
        </Button>
      </div>
    </div>
  )
}

/** Figma: "[3] Alert details" (329:17142) · "[3.1] Threat Intelligence" · "[3.2] No results" — field/value filter + copy actions. */
export function AlertDetails({ threat, panel }: { threat: Threat; panel?: boolean }) {
  const fn = useCallback(() => api.threats.alertFields(threat.id), [threat.id])
  const q = useMockQuery(fn)
  const [filter, setFilter] = useState('')
  const term = filter.trim().toLowerCase()
  const rows = (q.data ?? []).filter((f) => !term || `${f.label} ${f.value}`.toLowerCase().includes(term))
  const search = (
    <label className={cn('flex h-10 items-center gap-2 text-fg-muted', panel ? 'border-b border-line px-1' : 'w-80')}>
      <Icon icon={Search01Icon} size={20} />
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by field or description…" aria-label="Filter by field or description" className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted" />
    </label>
  )
  const body =
    q.status === 'loading' ? (
      <div className="flex flex-col gap-4 py-2" role="status" aria-label="Loading alert details">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex gap-6">
            <span className="skeleton h-3 w-28" />
            <span className="skeleton h-3 w-48" />
          </div>
        ))}
      </div>
    ) : q.status === 'error' ? (
      <EmptyBlock icon={SearchRemoveIcon} title="We couldn’t load the alert fields" body="Something went wrong on our side." action={<Button variant="secondary" size="sm" onClick={q.refetch} leftIcon={<Icon icon={RefreshIcon} size={16} />}>Retry</Button>} />
    ) : rows.length === 0 ? (
      <EmptyBlock icon={SearchRemoveIcon} title={term ? 'Nothing Found' : 'No alert fields'} body={term ? 'Try another word to search.' : 'This alert has no raw fields.'} action={term ? <Button variant="ghost" size="sm" onClick={() => setFilter('')}>Clear filter</Button> : undefined} />
    ) : (
      <dl>
        {rows.map((f) => (
          <FieldRow key={f.label} label={f.label}>
            <FieldValue kind={f.kind} value={f.value} hostId={threat.hostId} copy={f.label} />
          </FieldRow>
        ))}
      </dl>
    )
  if (panel)
    return (
      <div className="flex flex-col gap-2">
        {search}
        {body}
      </div>
    )
  return (
    <Section title="Alert details" extra={search}>
      {body}
    </Section>
  )
}

export function EmptyBlock({ icon, title, body, action }: { icon: typeof SearchRemoveIcon; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="animate-fade flex flex-col items-center gap-2 py-12 text-center" role="status">
      <span className="mb-2 grid size-16 place-items-center rounded-full bg-[var(--tone-blue-bg)] text-link">
        <Icon icon={icon} size={24} />
      </span>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-fg-muted">{body}</p>
      {action}
    </div>
  )
}

/* ───────────── AI Investigation ───────────── */

const agents = ['Catalogue Check', 'Prior Work', 'Evidence pull', 'Threat Intelligence', 'Refute probes', 'Verdict']

/** Figma: "[2] AI Investigation · Start" (329:7659) — Start AI Triage runs six agents in order. */
export function AiTriageStart({ threat, onDone }: { threat: Threat; onDone: (t: Threat) => void }) {
  const toast = useToast()
  const [step, setStep] = useState(-1)
  const [error, setError] = useState('')
  useEffect(() => {
    if (step < 0 || step >= agents.length - 1) return
    const t = setTimeout(() => setStep((s) => s + 1), 900)
    return () => clearTimeout(t)
  }, [step])
  const start = () => {
    setError('')
    setStep(0)
    api.threats.startTriage(threat.id).then(
      (t) => {
        toast({ tone: 'success', title: 'AI triage complete', body: `${t.id}: ${t.ai?.disposition} · ${t.ai?.action}.` })
        onDone(t)
      },
      (e: Error) => (setError(e.message), setStep(-1)),
    )
  }
  return (
    <div className="animate-fade flex flex-col items-center gap-4 py-16 text-center">
      <span className={cn('grid size-32 place-items-center rounded-full bg-control text-[var(--tone-violet-fg)]', step >= 0 && 'animate-breathe')}>
        <Icon icon={AiBrain01Icon} size={64} />
      </span>
      {step < 0 ? (
        <>
          {error && <NotificationBanner tone="error" title="AI triage failed">{error}</NotificationBanner>}
          <Button size="lg" onClick={start}>
            {error ? 'Try again' : 'Start AI Triage'}
          </Button>
          <p className="text-sm text-fg-secondary">COGNNA Agentic Working To Triaging This Alert For you.</p>
          <a href="https://cognna.example/docs/ai-triage" target="_blank" rel="noreferrer" className="text-base font-medium text-link underline underline-offset-4">
            Know more
          </a>
        </>
      ) : (
        <ol className="mt-2 flex w-[420px] flex-col gap-2 text-left" aria-live="polite">
          {agents.map((a, i) => (
            <li key={a} className={cn('flex items-center gap-3 rounded-md border px-4 py-3 text-sm transition-colors', i < step ? 'border-success-border text-fg' : i === step ? 'border-line-focus bg-selected text-fg' : 'border-line text-fg-muted')}>
              <Icon icon={i < step ? CheckmarkCircle02Icon : i === step ? Loading03Icon : AiBrain01Icon} size={18} className={cn(i < step && 'text-success', i === step && 'animate-spin text-link')} />
              <span className="flex-1">
                Agent {i + 1} · {a}
              </span>
              <span className="text-xs">{i < step ? 'Done' : i === step ? 'Running…' : 'Queued'}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export { sevWord }
