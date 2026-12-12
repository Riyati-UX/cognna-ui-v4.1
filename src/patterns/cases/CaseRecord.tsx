import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AddCircleIcon, ArrowDown01Icon, Cancel01Icon, Link01Icon, LinkSquare02Icon, MoreHorizontalIcon, Notification03Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import { assetNames, type CaseRecord } from '@/mocks/respond/cases'
import { Avatar, Field, fmtDate, fmtDur, initialsOf, severityLabel, SeveritySelector, StatusSelector } from './caseMeta'
import type { CaseAction } from './CaseDialogs'
import { FloatingMenu } from './FloatingMenu'
import { AssignPanel, TagsPanel, WatchersPanel } from './Pickers'

export type MenuAction = CaseAction | 'view' | 'export' | 'export-csv' | 'export-pdf' | 'timeline' | 'open-page'

/** Figma: "Drop list / Panel" Case actions — open case [5] / closed case [5.1] (row ⋯ and drawer ⋯). */
export function rowMenuItems(c: CaseRecord, withView = true): { id: MenuAction; label: string; destructive?: boolean }[] {
  const fp = c.falsePositive ? { id: 'unmark-false-positive' as const, label: 'Unmark as False Positive' } : { id: 'false-positive' as const, label: 'Mark as False Positive' }
  if (c.status === 'closed') return [fp, { id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete Case', destructive: true }]
  return [
    ...(withView ? [{ id: 'view' as const, label: 'View Details' }] : []),
    fp,
    { id: 'export', label: 'Export' },
    { id: 'quarantine', label: 'Quarantine' },
    { id: 'command', label: 'Run a command' },
    { id: 'delete', label: 'Delete Case', destructive: true },
  ]
}

/** Figma: "Actions" drop list on the case page [6]. */
export function pageMenuItems(c: CaseRecord): { id: MenuAction; label: string; destructive?: boolean }[] {
  return [
    { id: 'quarantine', label: 'Quarantine' },
    { id: 'command', label: 'Run a command' },
    { id: 'edit', label: 'Edit Case' },
    { id: 'timeline', label: 'Timeline History' },
    c.falsePositive ? { id: 'unmark-false-positive', label: 'Unmark as False Positive' } : { id: 'false-positive', label: 'Mark as False Positive' },
    { id: 'export-pdf', label: 'Export as PDF' },
    ...(c.resolution ? [{ id: 'delete-resolution' as const, label: 'Delete Resolution Description', destructive: true }] : []),
    { id: 'delete', label: 'Delete Case', destructive: true },
  ]
}

export function ActionsList({ items, onPick, close }: { items: { id: MenuAction; label: string; destructive?: boolean }[]; onPick: (a: MenuAction) => void; close: () => void }) {
  return (
    <DropListPanel width={260} label="Case actions">
      {items.map((a) => (
        <DropListItem key={a.id} label={a.label} destructive={a.destructive} onSelect={() => (close(), onPick(a.id))} />
      ))}
    </DropListPanel>
  )
}

/** Watchers count (eye) → Watchers popover [16]; toasts [16.1] / [16.2]. */
function Watchers({ c, onChange }: { c: CaseRecord; onChange: (c: CaseRecord) => void }) {
  const toast = useToast()
  const people = useMockQuery(api.cases.analysts)
  const [busy, setBusy] = useState<'watch' | 'add' | undefined>()
  return (
    <FloatingMenu
      align="start"
      estimatedHeight={480}
      trigger={({ open, toggle, ref }) => (
        <button ref={ref} type="button" onClick={toggle} aria-expanded={open} aria-haspopup="dialog" aria-label={`${c.watchers.length} watchers`} className={cn('flex items-center gap-1 rounded-md px-1 text-sm hover:bg-control-hover', c.watching && 'text-link')}>
          {c.watchers.length}
          <Icon icon={ViewIcon} size={18} />
        </button>
      )}
    >
      {() => (
        <WatchersPanel
          watchers={c.watchers}
          people={people.data ?? []}
          watching={c.watching}
          busy={busy}
          onWatch={(on) => {
            setBusy('watch')
            api.cases
              .setWatching(c.id, on)
              .then((u) => {
                onChange(u)
                toast(on ? { tone: 'success', title: 'You’re watching this case', body: `You’ll get updates on ${c.id}.` } : { tone: 'success', title: 'You stopped watching', body: `You won’t get updates on ${c.id}.` })
              })
              .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t update watching', body: e.message }))
              .finally(() => setBusy(undefined))
          }}
          onAdd={(email) => {
            setBusy('add')
            return api.cases
              .addWatcher(c.id, email)
              .then((u) => {
                onChange(u)
                toast({ tone: 'success', title: 'Watcher added', body: `${email} will get updates on ${c.id}.` })
              })
              .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t add the watcher', body: e.message }))
              .finally(() => setBusy(undefined))
          }}
        />
      )}
    </FloatingMenu>
  )
}

/**
 * Header of "Pattern / Respond / Case drawer" and of the case page record card: CASE-ID (copy link),
 * watchers, title, severity + status selectors, and the ⋯ menu (drawer) or Actions split button (page).
 */
export function CaseHeader({
  c,
  variant,
  onChange,
  onAction,
  onSeverity,
  onStatus,
  onClose,
}: {
  c: CaseRecord
  variant: 'drawer' | 'page'
  onChange: (c: CaseRecord) => void
  onAction: (a: MenuAction) => void
  onSeverity: () => void
  onStatus: (s: CaseRecord['status']) => void
  onClose?: () => void
}) {
  const toast = useToast()
  const pageLink = withFlags(`/respond/cases/${c.id}`)
  const copy = () => {
    void navigator.clipboard?.writeText(`${window.location.origin}/respond/cases/${c.id}`).catch(() => undefined)
    toast({ tone: 'success', title: 'Link copied', body: `The link to ${c.id} is on your clipboard.` })
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h2 id={`${c.id}-title`} className="text-base font-medium">
          {variant === 'drawer' ? (
            <Link to={pageLink} className="underline underline-offset-4 hover:text-link">
              {c.id}
            </Link>
          ) : (
            <span className="underline underline-offset-4">{c.id}</span>
          )}
        </h2>
        <button type="button" aria-label="Copy link to case" onClick={copy} className="grid size-6 place-items-center rounded-md hover:bg-control-hover">
          <Icon icon={Link01Icon} size={16} />
        </button>
        <Watchers c={c} onChange={onChange} />
        <span className="flex-1" />
        {variant === 'drawer' ? (
          <FloatingMenu
            trigger={({ open, toggle, ref }) => (
              <button ref={ref} type="button" aria-label="Case actions" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
                <Icon icon={MoreHorizontalIcon} size={20} />
              </button>
            )}
          >
            {({ close }) => <ActionsList items={[{ id: 'open-page', label: 'Open case page' }, ...rowMenuItems(c, false)]} onPick={onAction} close={close} />}
          </FloatingMenu>
        ) : (
          <FloatingMenu
            estimatedHeight={340}
            trigger={({ open, toggle, ref }) => (
              <div className="flex overflow-hidden rounded-md border border-line-focus">
                <button type="button" onClick={toggle} className="h-9 px-4 text-sm font-medium hover:bg-control-hover">
                  Actions
                </button>
                <button ref={ref} type="button" aria-label="Open case actions" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="grid h-9 w-9 place-items-center border-l border-line-focus hover:bg-control-hover">
                  <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
                </button>
              </div>
            )}
          >
            {({ close }) => <ActionsList items={pageMenuItems(c)} onPick={onAction} close={close} />}
          </FloatingMenu>
        )}
        {onClose && (
          <button type="button" aria-label={variant === 'drawer' ? 'Close panel' : 'Back to cases'} onClick={onClose} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
            <Icon icon={Cancel01Icon} size={20} />
          </button>
        )}
      </div>
      {variant === 'drawer' ? (
        <Link to={pageLink} className="flex items-center gap-2 text-lg font-medium text-link hover:underline">
          {c.title}
          {currentRole() !== 'client' && <span> — {c.org}</span>}
          <Icon icon={LinkSquare02Icon} size={18} />
        </Link>
      ) : (
        <p className="text-base font-medium text-link">{c.title}</p>
      )}
      <div className="flex items-center gap-2">
        <SeveritySelector level={c.severity} onClick={onSeverity} />
        <StatusSelector status={c.status} onPick={onStatus} />
      </div>
    </div>
  )
}

/** "Filed from an AI verdict" accordion (drawer overview). */
export function VerdictCard({ c }: { c: CaseRecord }) {
  const [open, setOpen] = useState(true)
  if (!c.verdict) return null
  const v = c.verdict
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-alpha-50">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center border-b border-line px-4 py-4 text-left">
        <span className="flex-1 text-sm font-medium">Filed from an AI verdict</span>
        <Icon icon={ArrowDown01Icon} size={18} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 p-4">
          <Field label="Disposition">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line-brand px-2">
              <span className="size-1.5 rounded-full bg-fg-secondary" /> {v.disposition}
            </span>
          </Field>
          <Field label="Action">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-error-border px-2 text-error">
              <span className="size-1.5 rounded-full bg-error-solid" /> {v.action}
            </span>
          </Field>
          <Field label="Decision">{v.decision}</Field>
          <Field label="Approved by">
            {v.approvedBy} · {v.at}
          </Field>
          <Link to={withFlags(`/detect/threats/${v.threat}`)} className="col-span-2 text-center text-sm font-medium text-link underline underline-offset-4">
            Open the verdict on {v.threat}
          </Link>
        </div>
      )}
    </section>
  )
}

/** Threat chips (links to Detect) + ADD MORE; on the page each chip can be removed. */
export function ThreatChips({ c, onAdd, onRemove }: { c: CaseRecord; onAdd?: () => void; onRemove?: (id: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {c.threats.map((t) => (
        <span key={t} className="animate-pop inline-flex h-8 items-center gap-1 rounded-md bg-control px-2 text-sm font-medium text-fg-secondary">
          <Link to={withFlags(`/detect/threats/${t}`)} className="hover:text-link hover:underline">
            {t}
          </Link>
          {onRemove && (
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onRemove(t)} className="text-fg-muted hover:text-fg">
              <Icon icon={Cancel01Icon} size={14} />
            </button>
          )}
        </span>
      ))}
      {!c.threats.length && <span className="text-sm text-fg-muted">No threats linked — manual case.</span>}
      {onAdd && <AddMore onClick={onAdd} label="Add threats" />}
    </div>
  )
}

export function AddMore({ onClick, label, expanded, btnRef }: { onClick: () => void; label?: string; expanded?: boolean; btnRef?: (el: HTMLElement | null) => void }) {
  return (
    <button
      ref={btnRef}
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className="inline-flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium tracking-wide text-fg uppercase transition-colors hover:bg-primary-hover"
    >
      <Icon icon={AddCircleIcon} size={18} /> Add more
    </button>
  )
}

/** Tag chips + ADD MORE → Tags drop list [13] (create [13.1], no match [13.2]). */
export function TagChips({ c, onChange, removable = true }: { c: CaseRecord; onChange: (c: CaseRecord) => void; removable?: boolean }) {
  const toast = useToast()
  const all = useMockQuery(api.cases.tags)
  const save = (tags: string[], msg: string) =>
    api.cases
      .update(c.id, { tags })
      .then((u) => (onChange(u), toast({ tone: 'success', title: 'Tags updated', body: msg })))
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message }))
  return (
    <div className="flex flex-wrap items-center gap-2">
      {c.tags.map((t) => (
        <span key={t} className="animate-pop inline-flex h-8 items-center gap-1 rounded-md bg-control px-2 text-sm font-medium text-fg-secondary">
          {t}
          {removable && (
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => save(c.tags.filter((x) => x !== t), `“${t}” was removed from ${c.id}.`)} className="text-fg-muted hover:text-fg">
              <Icon icon={Cancel01Icon} size={14} />
            </button>
          )}
        </span>
      ))}
      <FloatingMenu
        align="start"
        trigger={({ open, toggle, ref }) => <AddMore onClick={toggle} label="Add tags" expanded={open} btnRef={ref} />}
      >
        {() => (
          <TagsPanel
            tags={all.data ?? []}
            value={c.tags}
            onToggle={(t, on) => save(on ? [...c.tags, t] : c.tags.filter((x) => x !== t), on ? `“${t}” was added to ${c.id}.` : `“${t}” was removed from ${c.id}.`)}
            onCreate={(n) => api.cases.createTag(n).then(() => (all.refetch(), save([...c.tags, n], `“${n}” was created and added to ${c.id}.`)))}
          />
        )}
      </FloatingMenu>
    </div>
  )
}

/** Assigned to + "Assign to" drop list [15] → toast "Case reassigned" [15.1]. */
export function AssigneeField({ c, onChange }: { c: CaseRecord; onChange: (c: CaseRecord) => void }) {
  const toast = useToast()
  const people = useMockQuery(api.cases.analysts)
  return (
    <FloatingMenu
      align="start"
      estimatedHeight={330}
      trigger={({ open, toggle, ref }) => (
        <button ref={ref} type="button" onClick={toggle} aria-haspopup="dialog" aria-expanded={open} aria-label={`Assigned to ${c.assignee ?? 'nobody'}. Reassign`} className="-ml-1 flex items-center gap-2 rounded-md px-1 py-0.5 text-left hover:bg-control-hover">
          {c.assignee ? <Avatar initials={initialsOf(c.assignee)} /> : null}
          <span className={cn(!c.assignee && 'text-fg-muted')}>{c.assignee ?? 'Unassigned'}</span>
          <Icon icon={ArrowDown01Icon} size={14} className="text-fg-muted" />
        </button>
      )}
    >
      {({ close }) => (
        <AssignPanel
          people={people.data ?? []}
          value={c.assignee}
          org={c.org}
          width={260}
          onPick={(name) => {
            close()
            if (!name || name === c.assignee) return
            api.cases
              .update(c.id, { assignee: name })
              .then((u) => (onChange(u), toast({ tone: 'success', title: 'Case reassigned', body: `${c.id} is now assigned to ${name}.` })))
              .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t reassign the case', body: e.message }))
          }}
        />
      )}
    </FloatingMenu>
  )
}

/** Record fields grid (Organization, Created by, Assigned to, times, SLA target, duration …). */
export function CaseFields({ c, onChange, cols = 2, extra }: { c: CaseRecord; onChange: (c: CaseRecord) => void; cols?: 2 | 3; extra?: ReactNode }) {
  const durMin = Math.round(((c.closedAt ? new Date(c.closedAt) : new Date('2026-12-12T10:00:00Z')).getTime() - new Date(c.createdAt).getTime()) / 60000)
  const showOrg = currentRole() !== 'client'
  return (
    <div className={cn('grid gap-x-6 gap-y-4', cols === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
      {showOrg && <Field label="Organization">{c.org}</Field>}
      <Field label="Created by">{c.createdBy}</Field>
      <Field label="Assigned to">
        <AssigneeField c={c} onChange={onChange} />
      </Field>
      <Field label="Created Time">{fmtDate(c.createdAt)}</Field>
      <Field label="Last Modified time">{fmtDate(c.updatedAt)}</Field>
      <Field label="Closed on">{fmtDate(c.closedAt)}</Field>
      {cols === 2 && (
        <Field label="SLA Target">
          {c.sla.kind === 'not_tracked' ? 'Not tracked' : `${fmtDur(c.sla.targetMin).replace(/ 00m$/, '')} (${severityLabel[c.severity]}, default policy)`}
        </Field>
      )}
      <Field label="Case duration">{fmtDur(Math.max(0, durMin))}</Field>
      {cols === 2 && <Field label="Classification">{c.close ? `${c.close.reason} · ${c.close.root}` : 'Set when the case is closed'}</Field>}
      <Field label="Assets">
        <span className="flex flex-wrap gap-x-2">
          {c.assets.map((a) => (
            <Link key={a} to={withFlags(`/discover/assets/${a}`)} className="text-link hover:underline">
              {assetNames[a] ?? a}
            </Link>
          ))}
        </span>
      </Field>
      {c.hunts.length > 0 && (
        <Field label="Hunts">
          {c.hunts.map((h) => (
            <Link key={h} to={withFlags(`/investigate/hunting/${h}`)} className="text-link hover:underline">
              {h}
            </Link>
          ))}
        </Field>
      )}
      {extra}
    </div>
  )
}

/** "System - Closed" note on auto-closed cases. */
export function SystemNote({ c }: { c: CaseRecord }) {
  if (!c.systemNote) return null
  return (
    <div className="flex items-start gap-3 rounded-md border border-line-strong bg-control px-4 py-3 text-sm">
      <Icon icon={Notification03Icon} size={20} className="shrink-0" />
      <div>
        <p className="font-bold">{c.systemNote.title}</p>
        <p className="text-fg-secondary">{c.systemNote.body}</p>
      </div>
    </div>
  )
}

export function TextBlock({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-xs font-medium text-fg-muted">
        {label}
        {action}
      </span>
      <p className="text-sm">{children}</p>
    </div>
  )
}
