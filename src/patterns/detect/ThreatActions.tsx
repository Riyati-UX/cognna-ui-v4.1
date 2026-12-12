import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert02Icon, Delete02Icon, Shield01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { SelectField, TextAreaField, InputField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { DropListDivider, DropListFooter, DropListFooterButton, DropListGroupLabel, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat, ThreatStatus } from '@/mocks/detect/threats'
import type { Severity } from '@/mocks/types'
import { AddToExistingCaseModal } from '@/patterns/cases/AddToExistingCaseModal'
import { severityLabel, threatStatuses, threatStatusMeta, threatTags } from './meta'

/* ───────────── Menus (Figma "Threat actions (overlays only)" 324:42248) ───────────── */

export type MoreAction = 'export-pdf' | 'export-csv' | 'fp' | 'fp-unmark' | 'quarantine' | 'command' | 'containment' | 'new-case' | 'add-case'

/**
 * Figma: "[4] More actions" (324:42857) / "[4.1] · Marked as false positive" (324:43098) and the
 * threat page "Actions menu" [4] / [4.1] (329:19902 · 329:20143). `full` adds Containment alert and
 * Add to existing case (side panel ⋯ and row menu). Export opens "[4.15] Export as" (PDF / CSV).
 */
export function MoreActionsMenu({ threat, full = true, onAction }: { threat: Threat; full?: boolean; onAction: (a: MoreAction) => void }) {
  const [exp, setExp] = useState(false)
  const fp = !!threat.falsePositive
  if (exp)
    return (
      <DropListPanel width={260} className="animate-pop origin-top-right" label="Export as">
        <DropListItem label="PDF" onSelect={() => onAction('export-pdf')} />
        <DropListItem label="CSV" onSelect={() => onAction('export-csv')} />
      </DropListPanel>
    )
  return (
    <DropListPanel width={260} className="animate-pop origin-top-right" label="Threat actions">
      <DropListItem label="Export" submenu onSelect={() => setExp(true)} />
      {!fp && <DropListItem label="Mark as False Positive" onSelect={() => onAction('fp')} />}
      <DropListItem label="Quarantine" onSelect={() => onAction('quarantine')} />
      <DropListItem label="Run a command" onSelect={() => onAction('command')} />
      {fp && <DropListItem label="Unmark False Positive" onSelect={() => onAction('fp-unmark')} />}
      {full && !fp && <DropListItem label="Containment alert" onSelect={() => onAction('containment')} />}
      <DropListItem label="Start new case" onSelect={() => onAction('new-case')} />
      {full && <DropListItem label="Add to existing case" onSelect={() => onAction('add-case')} />}
    </DropListPanel>
  )
}

/** Figma: "[4.2] Status menu" (324:43589) — single select with a check. */
export function StatusMenu({ value, onPick }: { value?: ThreatStatus; onPick: (s: ThreatStatus) => void }) {
  return (
    <DropListPanel width={260} className="animate-pop" label="Status">
      {threatStatuses.filter((s) => s !== 'closed' || value === 'closed').map((s) => (
        <DropListItem key={s} label={threatStatusMeta[s].label} active={s === value} onSelect={() => onPick(s)} trailing={s === value ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
      ))}
    </DropListPanel>
  )
}

/** Figma: "[4.3] Severity menu" (324:43995). */
export function SeverityMenu({ value, onPick }: { value?: Severity; onPick: (s: Severity) => void }) {
  return (
    <DropListPanel width={260} className="animate-pop" label="Severity">
      {(['critical', 'high', 'medium', 'low'] as Severity[]).map((s) => (
        <DropListItem key={s} label={severityLabel[s]} active={s === value} onSelect={() => onPick(s)} trailing={s === value ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
      ))}
    </DropListPanel>
  )
}

/** Figma: "[4.4] Tags menu" (324:44642) / threat page "[4.2] Tags action" (329:20789) — checkboxes + Clear / Apply. */
export function TagsMenu({ value, onApply, label = 'Tags' }: { value: string[]; onApply: (tags: string[]) => void; label?: string }) {
  const [sel, setSel] = useState(value)
  return (
    <DropListPanel width={260} className="animate-pop" label={label}>
      <DropListGroupLabel>{label}</DropListGroupLabel>
      {threatTags.map((t) => (
        <DropListItem key={t} label={t} selection="checkbox" checked={sel.includes(t)} onSelect={() => setSel((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))} />
      ))}
      <DropListFooter>
        <span className="flex-1 text-xs whitespace-nowrap text-fg-muted">{sel.length} selected</span>
        <DropListFooterButton variant="secondary" onClick={() => setSel([])}>
          Clear
        </DropListFooterButton>
        <DropListFooterButton variant="primary" onClick={() => onApply(sel)}>
          Apply
        </DropListFooterButton>
      </DropListFooter>
    </DropListPanel>
  )
}

/** Figma: "[4.15] Export as" (324:45551). */
export function ExportMenu({ onPick }: { onPick: (f: 'PDF' | 'CSV') => void }) {
  return (
    <DropListPanel width={260} className="animate-pop origin-top-right" label="Export as">
      <DropListItem label="PDF" onSelect={() => onPick('PDF')} />
      <DropListItem label="CSV" onSelect={() => onPick('CSV')} />
    </DropListPanel>
  )
}

/* ───────────── Dialogs ───────────── */

export type ThreatDialog =
  | { kind: 'fp' | 'fp-update' | 'fp-unmark' | 'ai-feedback' | 'verdict-feedback' | 'override' | 'quarantine' | 'command' | 'containment'; threat: Threat }
  | { kind: 'add-case'; threats: Threat[] }
  | { kind: 'delete'; threats: Threat[] }

/**
 * All threat dialogs in one place (Figma [4.5]–[4.14] on the threats list, reused by the threat page
 * and side panel, plus "Override the verdict" and "Feedback" from the AI verdict review).
 * `onChanged` receives the updated threat so the caller patches its rows without a reload.
 */
export function ThreatDialogs({
  dialog,
  onClose,
  onChanged,
  onDeleted,
  setDialog,
}: {
  dialog: ThreatDialog | null
  onClose: () => void
  onChanged: (t: Threat) => void
  onDeleted?: (ids: string[]) => void
  setDialog: (d: ThreatDialog | null) => void
}) {
  if (!dialog) return null
  switch (dialog.kind) {
    case 'fp':
    case 'fp-update':
      return <FalsePositiveModal threat={dialog.threat} update={dialog.kind === 'fp-update'} onClose={onClose} onDone={(t) => (onChanged(t), dialog.kind === 'fp' && t.ai ? setDialog({ kind: 'ai-feedback', threat: t }) : onClose())} />
    case 'fp-unmark':
      return <UnmarkModal threat={dialog.threat} onClose={onClose} onDone={(t) => (onChanged(t), onClose())} />
    case 'ai-feedback':
      return <AiFeedbackModal threat={dialog.threat} onClose={onClose} />
    case 'verdict-feedback':
      return <VerdictFeedbackModal threat={dialog.threat} onClose={onClose} onDone={(t) => (onChanged(t), onClose())} />
    case 'override':
      return <OverrideVerdictModal threat={dialog.threat} onClose={onClose} onDone={(t) => (onChanged(t), onClose())} />
    case 'quarantine':
    case 'command':
    case 'containment':
      return <ContainmentModal kind={dialog.kind} threat={dialog.threat} onClose={onClose} />
    case 'add-case':
      return <AddToExistingCaseModal threatIds={dialog.threats.map((t) => t.id)} org={dialog.threats[0]?.org} onClose={onClose} onDone={(c) => dialog.threats.forEach((t) => onChanged({ ...t, cases: [...new Set([...t.cases, c.id])] }))} />
    case 'delete':
      return <DeleteThreatsModal threats={dialog.threats} onClose={onClose} onDone={(ids) => (onDeleted?.(ids), onClose())} />
  }
}

/** Shared busy / error handling for dialog submits. */
function useSubmit() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async <T,>(fn: () => Promise<T>, ok: (r: T) => void) => {
    setBusy(true)
    try {
      ok(await fn())
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t save', body: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, run, toast }
}

/** Figma: "[4.5] Mark as false positive" · "[4.6] Validation" · "[4.7] Submitting" · "[4.8] Toast" · "[4.9] Update" · "[4.10] Toast". */
export function FalsePositiveModal({ threat, update, onClose, onDone }: { threat: Threat; update?: boolean; onClose: () => void; onDone: (t: Threat) => void }) {
  const [reason, setReason] = useState(update ? (threat.falsePositive?.reason ?? '') : '')
  const [error, setError] = useState('')
  const { busy, run, toast } = useSubmit()
  const submit = () => {
    if (!reason.trim()) return setError('Add a reason — it’s required to mark a threat as false positive')
    run(
      () => (update ? api.threats.updateFalsePositive(threat.id, reason.trim()) : api.threats.markFalsePositive(threat.id, reason.trim())),
      (t) => {
        toast(update ? { tone: 'success', title: 'False positive updated', body: `The new reason is saved on ${t.id}.` } : { tone: 'success', title: 'Marked as false positive', body: `${t.id} moves to False Positive and its priority drops to Low.` })
        onDone(t)
      },
    )
  }
  return (
    <Modal
      title={update ? 'Update False positive' : 'Mark as false positive'}
      description={update ? 'Edit the reason saved with this false positive.' : 'Are you sure you want to mark this threat alert as false positive?'}
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} className="min-w-[104px]">
            {update ? 'Update' : 'Confirm'}
          </Button>
        </>
      }
    >
      <TextAreaField
        label="Reason"
        required
        maxLength={250}
        rows={3}
        placeholder="Why do you think this threat alert is a false positive?"
        value={reason}
        onChange={(e) => (setReason(e.target.value), setError(''))}
        error={error}
        help="Visible to the customer in the case report"
        disabled={busy}
      />
    </Modal>
  )
}

/** Figma: "[4.11] Unmark as false positive" → "[4.12] Toast · Unmarked". */
function UnmarkModal({ threat, onClose, onDone }: { threat: Threat; onClose: () => void; onDone: (t: Threat) => void }) {
  const { busy, run, toast } = useSubmit()
  return (
    <Modal
      title="Unmark as false positive"
      tone="warning"
      icon={Alert02Icon}
      description="Are you sure you want to unmark this threat alert as false positive? It returns to the threats list with its original priority."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={() => run(() => api.threats.unmarkFalsePositive(threat.id), (t) => (toast({ tone: 'success', title: 'Unmarked as false positive', body: `${t.id} is back in the threats list.` }), onDone(t)))}>
            Confirm
          </Button>
        </>
      }
    />
  )
}

/** Figma: "[4.13] AI feedback (optional)" → "[4.14] Toast · Thanks for your feedback". */
function AiFeedbackModal({ threat, onClose }: { threat: Threat; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const { busy, run, toast } = useSubmit()
  return (
    <Modal
      title="Feedback (Optional)"
      description="Tell us what the AI got wrong so we can improve the next triage."
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Skip
          </Button>
          <Button
            loading={busy}
            onClick={() => {
              if (!reason.trim()) return setError('Write what the AI should have concluded, or Skip')
              run(() => api.threats.aiFeedback(threat.id, reason), () => (toast({ tone: 'success', title: 'Thanks for your feedback!', body: 'Your rating helps Cognna AI improve future triage.' }), onClose()))
            }}
          >
            Submit
          </Button>
        </>
      }
    >
      <TextAreaField label="Reason" required maxLength={250} rows={2} placeholder="What should the AI have concluded?" value={reason} onChange={(e) => (setReason(e.target.value), setError(''))} error={error} help="Visible to the customer in the case report" />
    </Modal>
  )
}

const feedbackReasons = ['Inaccurate threat analysis', 'Didn’t add value beyond manual review', 'Final verdict was not correct']

/** Figma: "Feedback" (AI verdict 👎, 418:769956) — reason radios + optional details. */
function VerdictFeedbackModal({ threat, onClose, onDone }: { threat: Threat; onClose: () => void; onDone: (t: Threat) => void }) {
  const [reason, setReason] = useState(feedbackReasons[0])
  const [note, setNote] = useState('')
  const { busy, run, toast } = useSubmit()
  return (
    <Modal
      title="Feedback"
      width={374}
      onClose={onClose}
      busy={busy}
      footer={
        <Button className="w-full" loading={busy} onClick={() => run(() => api.threats.verdictFeedback(threat.id, 'down', { reason, note }), (t) => (toast({ tone: 'success', title: 'Thanks for your feedback!', body: 'Your rating helps Cognna AI improve future triage.' }), onDone(t)))}>
          Submit
        </Button>
      }
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">What was wrong?</legend>
        {feedbackReasons.map((r) => (
          <label key={r} className={cn('flex cursor-pointer items-center gap-3 text-sm', reason === r ? 'font-medium text-fg' : 'text-fg-secondary')}>
            <input type="radio" name="fb" checked={reason === r} onChange={() => setReason(r)} className="size-5 accent-[var(--color-primary)]" />
            {r}
          </label>
        ))}
      </fieldset>
      <TextAreaField className="mt-4" label="Additional Details (Optional)" maxLength={300} rows={3} placeholder="Briefly explain what was unclear or missing…" value={note} onChange={(e) => setNote(e.target.value)} />
    </Modal>
  )
}

/** Figma: "Override the verdict" (418:773530) — disposition + action + reason (+ cited claim). */
export function OverrideVerdictModal({ threat, onClose, onDone }: { threat: Threat; onClose: () => void; onDone: (t: Threat) => void }) {
  const navigate = useNavigate()
  const [disposition, setDisposition] = useState(threat.ai?.disposition ?? 'Confirmed Incident')
  const [action, setAction] = useState('Create case')
  const [reason, setReason] = useState('')
  const [claim, setClaim] = useState('')
  const [error, setError] = useState('')
  const { busy, run, toast } = useSubmit()
  const toCase = action === 'Create case'
  const submit = () => {
    if (!reason.trim()) return setError('Add a reason for the override')
    run(
      () => api.threats.overrideVerdict(threat.id, { disposition, action, reason }),
      (t) => {
        if (toCase) navigate(withFlags(`/respond/cases/new?from=${t.id}`))
        else toast({ tone: 'success', title: 'Verdict overridden', body: `${t.id}: ${disposition} · ${action}. The original verdict is kept.` })
        onDone(t)
      },
    )
  }
  return (
    <Modal
      title="Override the verdict"
      description="Records your own disposition and action with a reason, which can cite a specific claim. The original verdict is kept."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            {toCase ? 'Continue to new case' : 'Save override'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <SelectField label="Disposition" required value={disposition} onChange={(e) => setDisposition(e.target.value as typeof disposition)} options={['Confirmed Incident', 'False Positive', 'Benign', 'Expected-Authorized', 'Escalated'].map((v) => ({ value: v, label: v }))} />
          <SelectField label="Action" required value={action} onChange={(e) => setAction(e.target.value)} options={['Create case', 'Monitor', 'Hold', 'Close'].map((v) => ({ value: v, label: v }))} />
        </div>
        <TextAreaField label="Reason" required maxLength={255} rows={4} placeholder="Add any comment or note …" value={reason} onChange={(e) => (setReason(e.target.value), setError(''))} error={error} />
        <SelectField label="Cites claim" value={claim} onChange={(e) => setClaim(e.target.value)} help="Cite the ledger claim your override disagrees with (optional)." options={[{ value: '', label: 'No claim cited' }, { value: 'c1', label: 'Step 7 · IT collected the dump as sanctioned troubleshooting' }, { value: 'c2', label: 'Step 7 · The 3 alerts are one activity' }]} />
      </div>
    </Modal>
  )
}

const containCopy = {
  quarantine: { title: 'Quarantine host', cta: 'Quarantine', toast: 'Host quarantined', body: (t: Threat) => `${t.host} is isolated from the network. Only Cognna can reach it until you release it.` },
  containment: { title: 'Send containment alert', cta: 'Send alert', toast: 'Containment alert sent', body: (t: Threat) => `The ${t.org} security team was alerted to contain ${t.host}.` },
  command: { title: 'Run a command', cta: 'Run command', toast: 'Command sent', body: (t: Threat) => `The command is queued on ${t.host}. Results appear in the threat activity.` },
}

/** Quarantine (reuses Discover › Assets [7]) / Run a command / Containment alert. */
function ContainmentModal({ kind, threat, onClose }: { kind: 'quarantine' | 'command' | 'containment'; threat: Threat; onClose: () => void }) {
  const c = containCopy[kind]
  const [cmd, setCmd] = useState('')
  const [error, setError] = useState('')
  const { busy, run, toast } = useSubmit()
  const submit = () => {
    if (kind === 'command' && !cmd.trim()) return setError('Enter a command to run')
    run(() => api.threats.containment(threat.id, kind, cmd), () => (toast({ tone: 'success', title: c.toast, body: c.body(threat) }), onClose()))
  }
  return (
    <Modal
      title={c.title}
      tone={kind === 'command' ? 'default' : 'warning'}
      icon={kind === 'command' ? undefined : Shield01Icon}
      description={kind === 'quarantine' ? `Isolate ${threat.host} from the network? Running processes keep running, but the host can only talk to Cognna.` : kind === 'containment' ? `Ask the ${threat.org} team to contain ${threat.host} now?` : `Runs on ${threat.host} through the Cognna sensor.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            {c.cta}
          </Button>
        </>
      }
    >
      {kind === 'command' ? <InputField label="Command" required placeholder="e.g. Get-Process -Name rundll32" value={cmd} onChange={(e) => (setCmd(e.target.value), setError(''))} error={error} className="font-mono" /> : null}
    </Modal>
  )
}

function DeleteThreatsModal({ threats, onClose, onDone }: { threats: Threat[]; onClose: () => void; onDone: (ids: string[]) => void }) {
  const { busy, run, toast } = useSubmit()
  const n = threats.length
  return (
    <Modal
      title={`Delete ${n} threat${n > 1 ? 's' : ''}?`}
      tone="destructive"
      icon={Delete02Icon}
      description="They’re removed from the threats list for everyone in your organization. Linked cases keep their copy."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={() => run(() => api.threats.remove(threats.map((t) => t.id)), (ids) => (toast({ tone: 'success', title: `${n} threat${n > 1 ? 's' : ''} deleted` }), onDone(ids)))}>
            Delete
          </Button>
        </>
      }
    />
  )
}

/** Runs a MoreActionsMenu action: navigation and export directly, the rest through ThreatDialogs. */
export function useMoreAction(setDialog: (d: ThreatDialog) => void) {
  const navigate = useNavigate()
  const toast = useToast()
  return (threat: Threat, a: MoreAction) => {
    if (a === 'export-pdf' || a === 'export-csv') {
      const f = a === 'export-pdf' ? 'PDF' : 'CSV'
      api.threats.exportAs(f, 1).then(
        () => toast({ tone: 'success', title: `Exported as ${f}`, body: `${threat.id} downloads in a moment.` }),
        (e: Error) => toast({ tone: 'error', title: 'Export failed', body: e.message }),
      )
    } else if (a === 'new-case') navigate(withFlags(`/respond/cases/new?threats=${threat.id}`))
    else if (a === 'add-case') setDialog({ kind: 'add-case', threats: [threat] })
    else setDialog({ kind: a, threat })
  }
}

/** Small helper so callers can render a menu inside a Popover with a trigger. */
export type MenuRender = (close: () => void) => ReactNode
export { DropListDivider }
