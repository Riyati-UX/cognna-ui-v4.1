import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Alert02Icon, ArrowDown01Icon, Edit02Icon } from '@hugeicons/core-free-icons'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { FieldShell, TextAreaField } from '@/components/forms/Fields'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { Asset } from '@/mocks/discover/assets'
import { ContainModal } from '@/patterns/assets/AssetDialogs'
import { closeReasons, type CaseRecord, type CaseStatus, type ThreatRef } from '@/mocks/respond/cases'
import type { Severity } from '@/mocks/types'
import { MenuSelect, severityLabel, severityOrder, statusMeta } from './caseMeta'
import { FloatingMenu } from './FloatingMenu'
import { TagsPanel, ThreatsPanel } from './Pickers'

/* ---------------- shared bits ---------------- */

function FooterPair({ onCancel, busy, label, onConfirm, tone = 'primary', disabled }: { onCancel: () => void; busy?: boolean; label: string; onConfirm: () => void; tone?: 'primary' | 'danger'; disabled?: boolean }) {
  return (
    <div className="flex w-full gap-3 [&>*]:flex-1">
      <Button variant="secondary" size="lg" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
      <Button variant={tone} size="lg" loading={busy} onClick={onConfirm} disabled={disabled}>
        {label}
      </Button>
    </div>
  )
}

/** Field showing selected chips (first two + "+n") that opens a picker — Edit Case [9] / Add new threat [14]. */
export function ChipSelect({ label, required, values, render, children, error }: { label: string; required?: boolean; values: string[]; render?: (v: string) => string; children: (close: () => void) => ReactNode; error?: string }) {
  const shown = values.slice(0, 2)
  return (
    <FieldShell id={`chips-${label}`} label={label} required={required} error={error}>
      <FloatingMenu
        align="start"
        matchWidth
        trigger={({ open, toggle, ref }) => (
          <button
            ref={ref}
            id={`chips-${label}`}
            type="button"
            onClick={toggle}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(
              'flex min-h-12 w-full items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-4 py-2 text-left',
              error ? 'border-error-solid' : open ? 'border-line-focus' : 'border-line-control hover:border-line-strong',
            )}
          >
            <span className="flex flex-1 flex-wrap items-center gap-1.5">
              {!values.length && <span className="text-fg-muted">Select from list</span>}
              {shown.map((v) => (
                <span key={v} className="inline-flex h-6 items-center rounded-md bg-control px-2 text-xs font-medium text-fg-secondary">
                  {render ? render(v) : v}
                </span>
              ))}
              {values.length > 2 && <span className="inline-flex h-6 items-center rounded-md border border-line-brand px-2 text-xs font-medium">+{values.length - 2}</span>}
            </span>
            <Icon icon={ArrowDown01Icon} size={18} className={cn('text-fg-secondary transition-transform', open && 'rotate-180')} />
          </button>
        )}
      >
        {({ close }) => <div className="[&>[role=dialog]]:!w-full">{children(close)}</div>}
      </FloatingMenu>
    </FieldShell>
  )
}

/* ---------------- modals ---------------- */

type Done = (c: CaseRecord | null) => void

/** Figma: "Modal · Edit Case" [9] / [9.1] submitting. Threats and tags. */
export function EditCaseModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const threatsQ = useMockQuery(api.cases.threats)
  const tagsQ = useMockQuery(api.cases.tags)
  const [threats, setThreats] = useState(c.threats)
  const [tags, setTags] = useState(c.tags)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const orgThreats = (threatsQ.data ?? []).filter((t) => t.org === c.org || threats.includes(t.id))
  const save = () => {
    if (!tags.length) return setErr('Add at least one tag.')
    setBusy(true)
    api.cases
      .update(c.id, { threats, tags })
      .then((u) => {
        toast({ tone: 'success', title: 'Case updated', body: `Threats and tags on ${c.id} were saved.` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t update the case', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal title="Edit Case" width={400} onClose={onClose} busy={busy} footer={<FooterPair onCancel={onClose} busy={busy} label="Save" onConfirm={save} />}>
      <div className="flex flex-col gap-6">
        <ChipSelect label="Threat(s) Included" values={threats}>
          {() => <ThreatsPanel threats={orgThreats} value={threats} onToggle={(id, on) => setThreats((v) => (on ? [...v, id] : v.filter((x) => x !== id)))} />}
        </ChipSelect>
        <ChipSelect label="Tags" required values={tags} error={err ?? undefined}>
          {() => (
            <TagsPanel
              tags={tagsQ.data ?? []}
              value={tags}
              onToggle={(t, on) => (setErr(null), setTags((v) => (on ? [...v, t] : v.filter((x) => x !== t))))}
              onCreate={(n) => api.cases.createTag(n).then(() => (tagsQ.refetch(), setTags((v) => [...v, n])))}
            />
          )}
        </ChipSelect>
      </div>
    </Modal>
  )
}

/** Figma: "Edit Case Severity" [9.3] with the Severity list [9.4]. */
export function SeverityModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const [sev, setSev] = useState<Severity>(c.severity)
  const [busy, setBusy] = useState(false)
  const save = () => {
    if (sev === c.severity) return onClose()
    setBusy(true)
    api.cases
      .update(c.id, { severity: sev })
      .then((u) => {
        toast({ tone: 'success', title: 'Severity changed', body: `${c.id} is now ${severityLabel[sev]}. The SLA target was updated.` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t change the severity', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal title="Edit Case Severity" width={400} onClose={onClose} busy={busy} footer={<FooterPair onCancel={onClose} busy={busy} label="Save" onConfirm={save} />}>
      <FieldShell id="sev" label="Severity">
        <MenuSelect id="sev" label="Severity" value={sev} onChange={(v) => setSev(v as Severity)} options={severityOrder.map((s) => ({ value: s, label: severityLabel[s] }))} />
      </FieldShell>
    </Modal>
  )
}

/** Figma: "Hold the case" [10] · validation [10.1] · reassigned [10.2] · submitting [10.3] · toast [10.4]. */
export function HoldModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const people = useMockQuery(api.cases.analysts)
  const [reason, setReason] = useState('')
  const [assignee, setAssignee] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const save = () => {
    if (!reason.trim()) return setErr('Hold reason is required.')
    setBusy(true)
    api.cases
      .hold(c.id, reason.trim(), assignee || undefined)
      .then((u) => {
        toast({ tone: 'success', title: 'Case on hold', body: `The case ${c.id} has been transferred to On hold successfully.${assignee ? ` It’s now assigned to ${assignee}.` : ''}` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t hold the case', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal
      title="Hold the case"
      description="Could you please describe why you want to hold this case?"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={<FooterPair onCancel={onClose} busy={busy} label="Confirm" onConfirm={save} />}
    >
      <div className="flex flex-col gap-6">
        <TextAreaField label="Hold reason" required placeholder="Description…" value={reason} error={err ?? undefined} onChange={(e) => (setReason(e.target.value), setErr(null))} maxLength={1000} />
        <FieldShell id="reassign" label="Reassign this case">
          <MenuSelect
            id="reassign"
            label="Reassign this case"
            value={assignee}
            onChange={setAssignee}
            options={(people.data ?? []).map((p) => ({ value: p.name, label: p.name, description: `${p.email} · ${p.org}` }))}
          />
        </FieldShell>
      </div>
    </Modal>
  )
}

/** Figma: "Close case" [11] · Reason list [11.1] · Root cause list [11.2] · filled [11.3] · validation [11.4] · submitting [11.5] · toast [11.6]. */
export function CloseCaseModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [root, setRoot] = useState('')
  const [comment, setComment] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const save = () => {
    setTried(true)
    if (!reason || !root) return
    setBusy(true)
    api.cases
      .close(c.id, reason, root, comment.trim() || undefined)
      .then((u) => {
        toast({ tone: 'success', title: 'Case closed', body: `${c.id} was closed as ${reason} · ${root}.` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t close the case', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal title="Close case" width={400} onClose={onClose} busy={busy} footer={<FooterPair onCancel={onClose} busy={busy} label="Close" onConfirm={save} />}>
      <div className="flex flex-col gap-6">
        <FieldShell id="close-reason" label="Reason" required error={tried && !reason ? 'Reason is required.' : undefined}>
          <MenuSelect id="close-reason" label="Reason" value={reason} error={tried && !reason} onChange={(v) => (setReason(v), setRoot(''))} options={Object.keys(closeReasons).map((r) => ({ value: r, label: r }))} />
        </FieldShell>
        <FieldShell id="close-root" label="Root case" required error={tried && !root ? 'Root cause is required.' : undefined}>
          <MenuSelect
            id="close-root"
            label="Root case"
            value={root}
            error={tried && !root}
            disabled={!reason}
            placeholder={reason ? 'Select from list' : 'Choose a reason first'}
            onChange={setRoot}
            options={(closeReasons[reason] ?? []).map((r) => ({ value: r, label: r }))}
          />
        </FieldShell>
        <TextAreaField label="Comment" placeholder="Add any comment or note …" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
      </div>
    </Modal>
  )
}

/** Figma: "Modal · Delete CASE-5204" [5.2] / [5.3] submitting / [12]; toast [5.4]. */
export function DeleteCaseModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const del = () => {
    setBusy(true)
    api.cases
      .remove(c.id)
      .then(() => {
        toast({ tone: 'success', title: 'Case deleted', body: `${c.id} was removed from the cases list.` })
        onDone(null)
      })
      .catch((e: Error) => (toast({ tone: 'error', title: 'Couldn’t delete the case', body: e.message }), setBusy(false)))
  }
  return (
    <Modal
      icon={Alert02Icon}
      tone="destructive"
      title={`Delete ${c.id}`}
      description="Are you sure you want to delete this case?"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" size="lg" loading={busy} onClick={del}>
            {busy ? '' : 'Delete case'}
          </Button>
        </>
      }
    />
  )
}

/** Figma: "Delete Resolution Description" [12.1] → toast [12.2] (case goes back to In progress). */
export function DeleteResolutionModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const del = () => {
    setBusy(true)
    api.cases
      .deleteResolution(c.id)
      .then((u) => {
        toast({ tone: 'success', title: 'Resolution description deleted', body: `${c.id} is back In progress.` })
        onDone(u)
      })
      .catch((e: Error) => (toast({ tone: 'error', title: 'Couldn’t delete the resolution', body: e.message }), setBusy(false)))
  }
  return (
    <Modal
      icon={Alert02Icon}
      tone="destructive"
      title="Delete Resolution Description"
      description="Deleting the Resolution Description will also change the Case Status. Are you sure you want to continue?"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" size="lg" loading={busy} onClick={del}>
            Delete
          </Button>
        </>
      }
    />
  )
}

/** Mark / unmark as false positive — same flow as Detect › Threat detections [4.5]–[4.12]. */
export function FalsePositiveModal({ c, onClose, onDone, unmark }: { c: CaseRecord; onClose: () => void; onDone: Done; unmark?: boolean }) {
  const toast = useToast()
  const [reason, setReason] = useState(c.falsePositive?.reason ?? '')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const save = () => {
    if (!unmark && !reason.trim()) return setErr('Reason is required.')
    setBusy(true)
    api.cases
      .markFalsePositive(c.id, reason.trim(), !unmark)
      .then((u) => {
        toast({ tone: 'success', title: unmark ? 'False positive removed' : 'Marked as false positive', body: `${c.id} was ${unmark ? 'unmarked' : 'marked as false positive'}.` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t save', body: e.message }))
      .finally(() => setBusy(false))
  }
  if (unmark)
    return (
      <Modal
        icon={Alert02Icon}
        tone="warning"
        title="Unmark as false positive?"
        description={`${c.id} will count as a real incident again in reports and SLA.`}
        onClose={onClose}
        busy={busy}
        footer={<FooterPair onCancel={onClose} busy={busy} label="Unmark" onConfirm={save} />}
      />
    )
  return (
    <Modal
      title={c.falsePositive ? 'Edit false positive reason' : 'Mark as False Positive'}
      description="The reason shows on the case and in its audit trail."
      width={400}
      onClose={onClose}
      busy={busy}
      footer={<FooterPair onCancel={onClose} busy={busy} label={c.falsePositive ? 'Save' : 'Mark'} onConfirm={save} />}
    >
      <TextAreaField label="Reason" required placeholder="e.g. Scheduled maintenance by the IT team" value={reason} error={err ?? undefined} onChange={(e) => (setReason(e.target.value), setErr(null))} maxLength={500} />
    </Modal>
  )
}

/**
 * Quarantine / Run a command — Figma reuses Discover › Assets Management [7] ("Pattern / Assets / Containment form").
 * Loads the case's assets; with more than one, asks which host first, then opens the shared ContainModal
 * (Quarantine preselected, or the action list for Run a command).
 */
export function CaseContainModal({ c, kind, onClose }: { c: CaseRecord; kind: 'quarantine' | 'command'; onClose: () => void }) {
  const fetch = useCallback(() => Promise.all(c.assets.map((id) => api.assets.get(id))), [c.assets])
  const q = useMockQuery(fetch)
  const [picked, setPicked] = useState<Asset | null>(null)
  const only = q.status === 'success' && q.data.length === 1 ? q.data[0] : null
  const target = picked ?? only
  if (target) return <ContainModal asset={target} initialAction={kind === 'quarantine' ? 'quarantine' : undefined} onClose={onClose} onDone={() => undefined} />
  const title = kind === 'quarantine' ? 'Quarantine an asset' : 'Run a command'
  if (!c.assets.length || (q.status === 'success' && !q.data.length))
    return (
      <Modal icon={Alert02Icon} tone="warning" title={title} description={`No assets are linked to ${c.id}. Link a threat with an affected host first.`} onClose={onClose} footer={<Button variant="secondary" size="lg" onClick={onClose}>Close</Button>} />
    )
  return (
    <Modal title={title} description={`${c.id} has ${c.assets.length} linked assets. Choose the host to act on.`} width={500} onClose={onClose} footer={<Button variant="secondary" size="lg" className="w-full" onClick={onClose}>Cancel</Button>}>
      {q.status === 'error' ? (
        <NotificationBanner tone="error" title="Couldn’t load the linked assets" action={<Button size="sm" variant="secondary" onClick={q.refetch}>Retry</Button>}>
          {q.error.message}
        </NotificationBanner>
      ) : q.status === 'loading' ? (
        <div className="flex flex-col gap-3" aria-busy aria-label="Loading assets">
          {c.assets.map((a) => <span key={a} className="skeleton h-[68px] rounded-lg" />)}
        </div>
      ) : (
        <div role="list" className="flex flex-col gap-3">
          {q.data.map((a) => (
            <button
              key={a.id}
              type="button"
              role="listitem"
              onClick={() => setPicked(a)}
              className="flex items-center gap-4 rounded-lg border border-line px-4 py-3 text-left transition-colors hover:border-line-strong hover:bg-control-hover"
            >
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-base font-medium">{a.hostname}</span>
                <span className="text-sm text-fg-muted">
                  {a.type} · {a.privateIps[0]}
                  {a.protectedTarget ? ' · Protected target' : ''}
                </span>
              </span>
              <span className="rounded-md bg-control px-2 py-1 text-xs font-medium">{a.status}</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

/** Figma: "Add new threat" [14] · search results [14.1] · toast [14.2]. */
export function AddThreatModal({ c, onClose, onDone }: { c: CaseRecord; onClose: () => void; onDone: Done }) {
  const toast = useToast()
  const threatsQ = useMockQuery(api.cases.threats)
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const options: ThreatRef[] = (threatsQ.data ?? []).filter((t) => t.org === c.org && !c.threats.includes(t.id))
  const add = () => {
    if (!picked.length) return setErr('Select at least one threat.')
    setBusy(true)
    api.cases
      .addThreats(c.id, picked)
      .then((u) => {
        toast({ tone: 'success', title: 'Threats added', body: `${picked.length} threat${picked.length > 1 ? 's were' : ' was'} added to ${c.id}.` })
        onDone(u)
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t add the threats', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal
      title="Add new threat"
      description="You can add many threats at the same time, also you can remove them later"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={<FooterPair onCancel={onClose} busy={busy} label="Add" onConfirm={add} />}
    >
      <ChipSelect label="Threat(s) Included" values={picked} error={err ?? undefined}>
        {() => <ThreatsPanel threats={options} value={picked} onToggle={(id, on) => (setErr(null), setPicked((v) => (on ? [...v, id] : v.filter((x) => x !== id))))} />}
      </ChipSelect>
    </Modal>
  )
}

/* ---------------- controller ---------------- */

export type CaseAction =
  | 'edit'
  | 'severity'
  | 'hold'
  | 'close'
  | 'delete'
  | 'delete-resolution'
  | 'false-positive'
  | 'unmark-false-positive'
  | 'quarantine'
  | 'command'
  | 'add-threats'

/**
 * One place that opens the case action modals for the list, the drawer and the case page.
 * `run(action, case)`; `setStatus` handles the Status selector (On hold / Closed open their modals).
 */
export function useCaseActions({ onChanged, onDeleted }: { onChanged: (c: CaseRecord) => void; onDeleted?: (id: string) => void }) {
  const toast = useToast()
  const [open, setOpen] = useState<{ action: CaseAction; c: CaseRecord } | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const run = useCallback((action: CaseAction, c: CaseRecord) => setOpen({ action, c }), [])
  const done = useCallback(
    (u: CaseRecord | null) => {
      const id = open?.c.id
      setOpen(null)
      if (u) onChanged(u)
      else if (id) onDeleted?.(id)
    },
    [open, onChanged, onDeleted],
  )
  const setStatus = useCallback(
    (c: CaseRecord, s: CaseStatus) => {
      if (s === 'on_hold') return run('hold', c)
      if (s === 'closed') return run('close', c)
      api.cases
        .setStatus(c.id, s)
        .then((u) => {
          toast({ tone: 'success', title: 'Status changed', body: `${c.id} is now ${statusMeta[s].label}.` })
          onChanged(u)
        })
        .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t change the status', body: e.message }))
    },
    [run, toast, onChanged],
  )
  const element = useMemo(() => {
    if (!open) return null
    const p = { c: open.c, onClose: close, onDone: done }
    switch (open.action) {
      case 'edit':
        return <EditCaseModal {...p} />
      case 'severity':
        return <SeverityModal {...p} />
      case 'hold':
        return <HoldModal {...p} />
      case 'close':
        return <CloseCaseModal {...p} />
      case 'delete':
        return <DeleteCaseModal {...p} />
      case 'delete-resolution':
        return <DeleteResolutionModal {...p} />
      case 'false-positive':
        return <FalsePositiveModal {...p} />
      case 'unmark-false-positive':
        return <FalsePositiveModal {...p} unmark />
      case 'quarantine':
        return <CaseContainModal c={open.c} kind="quarantine" onClose={close} />
      case 'command':
        return <CaseContainModal c={open.c} kind="command" onClose={close} />
      case 'add-threats':
        return <AddThreatModal {...p} />
    }
  }, [open, close, done])
  return { run, setStatus, element }
}

/** "System - Closed" style note and the false positive banner, shared by the drawer and the case page. */
export function FalsePositiveBanner({ c, onEdit, editLabel = 'Edit' }: { c: CaseRecord; onEdit: () => void; editLabel?: string }) {
  if (!c.falsePositive) return null
  return (
    <NotificationBanner tone="info" title="Marked as False Positive" className="animate-enter">
      <p>
        Marked as false positive by {c.falsePositive.by} on {c.falsePositive.at.includes('T') ? new Date(c.falsePositive.at).toUTCString().slice(5, 22) : c.falsePositive.at} due to the following reason: {c.falsePositive.reason}
      </p>
      <Button size="md" className="mt-3" leftIcon={<Icon icon={Edit02Icon} size={16} />} onClick={onEdit}>
        {editLabel}
      </Button>
    </NotificationBanner>
  )
}
