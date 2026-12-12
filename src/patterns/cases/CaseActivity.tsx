import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AiMagicIcon,
  Alert02Icon,
  ArrowDown01Icon,
  ArrowRight02Icon,
  Bug01Icon,
  FileExportIcon,
  FilterHorizontalIcon,
  FlagIcon,
  InformationCircleIcon,
  Message01Icon,
  MoreHorizontalIcon,
  SortingIcon,
  UserIcon,
  UserSwitchIcon,
  WorkflowSquare01Icon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery, type QueryState } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { param } from '@/mocks/respond'
import type { AuditRow, CaseRecord, TimelineEvent, TimelineKind } from '@/mocks/respond/cases'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { Avatar, initialsOf, severityLabel } from './caseMeta'
import { FloatingMenu } from './FloatingMenu'

/** ?tab=loading|empty|error forces the state of the case tab contents only (timeline, audit trail …). */
export function tabOverride<T>(q: QueryState<T> & { refetch: () => void }, empty: T): QueryState<T> & { refetch: () => void } {
  const f = param('tabState')
  if (f === 'loading') return { status: 'loading', refetch: q.refetch }
  if (f === 'error') return { status: 'error', error: new Error('Something went wrong on our side. Try again in a moment.'), refetch: q.refetch }
  if (f === 'empty' && q.status === 'success') return { status: 'success', data: empty, refetch: q.refetch }
  return q
}

const kindMeta: Record<TimelineKind, { icon: IconSvgElement; tone: string; label: string }> = {
  comment: { icon: Message01Icon, tone: 'blue', label: 'Comments' },
  severity: { icon: Alert02Icon, tone: 'orange', label: 'Severity changes' },
  ai: { icon: AiMagicIcon, tone: 'blue', label: 'Cognna AI' },
  opened: { icon: FlagIcon, tone: 'blue', label: 'Case opened' },
  status: { icon: WorkflowSquare01Icon, tone: 'violet', label: 'Status changes' },
  assigned: { icon: UserSwitchIcon, tone: 'cyan', label: 'Assignments' },
  threats: { icon: Bug01Icon, tone: 'red', label: 'Threats' },
}

function Event({ e, last }: { e: TimelineEvent; last: boolean }) {
  const m = kindMeta[e.kind]
  return (
    <li className="animate-enter relative flex gap-3 pb-6">
      {!last && <span aria-hidden className="absolute top-8 bottom-0 left-[13px] w-px bg-line" />}
      <span
        className="relative z-[1] grid size-7 shrink-0 place-items-center rounded-full"
        style={{ background: e.kind === 'severity' ? 'var(--tone-orange-solid)' : `var(--tone-${m.tone}-bg)`, color: e.kind === 'severity' ? 'var(--text-primary)' : `var(--tone-${m.tone}-fg)`, border: `1px solid var(--tone-${m.tone}-border)` }}
      >
        <Icon icon={m.icon} size={14} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-medium">{e.title}</span>
          <span className="text-xs text-fg-muted">• {e.at}</span>
          {e.status && (
            <Badge tone="blue" dot>
              {e.status}
            </Badge>
          )}
        </p>
        {e.kind === 'severity' && e.from && e.to && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium">Severity changed</span>
            <span className="flex items-center gap-2">
              <SeverityBadge level={e.from} label={severityLabel[e.from]} />
              <Icon icon={ArrowRight02Icon} size={14} className="text-fg-muted" />
              <SeverityBadge level={e.to} label={severityLabel[e.to]} />
            </span>
          </div>
        )}
        {e.body && e.kind !== 'severity' && (
          <div className={cn('rounded-lg px-3 py-2 text-sm text-fg-secondary', e.kind === 'ai' ? 'border border-[var(--ai-border)] bg-[var(--ai-bg)]' : 'bg-alpha-50')}>
            {e.kind === 'ai' && (
              <span className="mb-1 flex items-center gap-1 text-xs text-[var(--ai-fg)]">
                <Icon icon={AiMagicIcon} size={12} /> Cognna AI summary
              </span>
            )}
            {e.body.split(/(@[A-Z][a-z]+ [A-Z][a-z]+)/).map((p, i) =>
              p.startsWith('@') ? (
                <span key={i} className="text-link">
                  {p}
                </span>
              ) : (
                p
              ),
            )}
          </div>
        )}
        <span className="flex items-center gap-2">
          {e.kind === 'opened' ? (
            <span className="grid size-6 place-items-center rounded-full bg-control text-fg-secondary">
              <Icon icon={UserIcon} size={12} />
            </span>
          ) : (
            <Avatar initials={e.actor === 'Cognna AI' ? 'AI' : initialsOf(e.actor)} />
          )}
          <span className="flex flex-col">
            <span className="text-xs font-medium">{e.actor}</span>
            <span className="text-2xs text-fg-muted">{e.actorRole}</span>
          </span>
        </span>
      </div>
    </li>
  )
}

/** Figma: Timeline — case page [3] ("Case timeline · 24 events", filter + sort), loading [3.1]; drawer [4.4]. */
export function CaseTimeline({ caseId, variant = 'page' }: { caseId: string; variant?: 'page' | 'drawer' }) {
  const fetch = useCallback(() => api.cases.timeline(caseId), [caseId])
  const q = tabOverride(useMockQuery(fetch), [])
  const [all, setAll] = useState(false)
  const [kinds, setKinds] = useState<TimelineKind[]>([])
  const [asc, setAsc] = useState(false)
  const events = useMemo(() => {
    const list = (q.data ?? []).filter((e) => !kinds.length || kinds.includes(e.kind))
    return asc ? [...list].reverse() : list
  }, [q.data, kinds, asc])
  const shown = all ? events : events.slice(0, 4)

  const content =
    q.status === 'loading' ? (
      <ul className="flex flex-col gap-6" aria-busy aria-label="Loading timeline">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="flex gap-3">
            <span className="skeleton size-7 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <span className="skeleton h-3 w-48 rounded-sm" />
              <span className="skeleton h-10 w-full rounded-lg" />
              <span className="skeleton h-3 w-32 rounded-sm" />
            </div>
          </li>
        ))}
      </ul>
    ) : q.status === 'error' ? (
      <TableEmptyState type="error" title="Couldn’t load the timeline" body={q.error.message} onAction={q.refetch} />
    ) : !events.length ? (
      <TableEmptyState type={kinds.length ? 'no-filter-results' : 'no-records'} title={kinds.length ? undefined : 'No events yet'} onAction={kinds.length ? () => setKinds([]) : undefined} actionLabel="Reset filters" />
    ) : (
      <ol aria-label="Case timeline">
        {shown.map((e, i) => (
          <Event key={e.id} e={e} last={i === shown.length - 1 && all} />
        ))}
        {!all && events.length > 4 && (
          <li className="flex items-center gap-3">
            <span className="grid size-7 place-items-center rounded-full border border-line text-fg-muted">
              <Icon icon={MoreHorizontalIcon} size={14} />
            </span>
            <button type="button" onClick={() => setAll(true)} className="flex items-center gap-1 text-sm font-medium text-link hover:underline">
              Show {events.length - 4} earlier events <Icon icon={ArrowDown01Icon} size={14} />
            </button>
          </li>
        )}
      </ol>
    )

  return (
    <section className={cn(variant === 'page' && 'rounded-[20px] border border-[var(--table-border)] bg-alpha-50 p-4')}>
      <header className="mb-5 flex items-center gap-2">
        <h2 className="text-sm font-medium">Case timeline</h2>
        {q.status === 'success' && <span className="text-xs text-fg-muted">{events.length} events</span>}
        <span className="flex-1" />
        <FloatingMenu
          estimatedHeight={300}
          trigger={({ open, toggle, ref }) => (
            <button ref={ref} type="button" aria-label="Filter events" aria-expanded={open} onClick={toggle} className={cn('relative grid size-8 place-items-center rounded-md border border-line-brand hover:bg-control-hover', (open || kinds.length > 0) && 'bg-control')}>
              <Icon icon={FilterHorizontalIcon} size={16} />
              {kinds.length > 0 && <span className="absolute -top-1 -right-1 size-2 rounded-full bg-primary" />}
            </button>
          )}
        >
          {() => (
            <DropListPanel width={240} label="Filter events">
              {(Object.keys(kindMeta) as TimelineKind[]).map((k) => (
                <DropListItem key={k} label={kindMeta[k].label} selection="checkbox" checked={kinds.includes(k)} onSelect={() => setKinds((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]))} />
              ))}
            </DropListPanel>
          )}
        </FloatingMenu>
        <button type="button" aria-label={asc ? 'Newest first' : 'Oldest first'} aria-pressed={asc} onClick={() => setAsc((a) => !a)} className={cn('grid size-8 place-items-center rounded-md border border-line-brand hover:bg-control-hover', asc && 'bg-control')}>
          <Icon icon={SortingIcon} size={16} />
        </button>
      </header>
      {content}
    </section>
  )
}

/** Figma: Audit Trail — case page [4] · empty [4.1] · loading [4.2]. Response actions run on the case. */
export function AuditTrail() {
  const toast = useToast()
  const q = tabOverride(useMockQuery(api.cases.audit), [] as AuditRow[])
  const columns: Column<AuditRow>[] = [
    { key: 'ts', header: 'Timestamp', cell: (r) => <span className="whitespace-nowrap">{r.ts}</span>, searchValue: (r) => r.ts },
    { key: 'action', header: 'Action', cell: (r) => r.action, searchValue: (r) => r.action, filter: { value: (r) => r.action } },
    { key: 'target', header: 'Target', cell: (r) => r.target, searchValue: (r) => r.target },
    { key: 'vendor', header: 'Vendor', cell: (r) => r.vendor, filter: { value: (r) => r.vendor } },
    { key: 'initiator', header: 'Initiator', cell: (r) => r.initiator, searchValue: (r) => r.initiator, filter: { value: (r) => r.initiator } },
    {
      key: 'result',
      header: 'Result',
      cell: (r) => (
        <Badge tone={r.result === 'Succeeded' ? 'green' : 'red'} dot>
          {r.result}
        </Badge>
      ),
      filter: { value: (r) => r.result },
    },
  ]
  return (
    <TableBlock
      title="Audit trail"
      columns={columns}
      rows={q.data}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      searchPlaceholder="Search by (action, target, initiator)"
      empty={{ title: 'No actions yet', body: 'Response actions taken on this case (block, quarantine, restart …) show up here.' }}
      error={{ title: 'Couldn’t load the audit trail', body: 'Something went wrong on our side. Try again in a moment.' }}
      toolbar={
        <Button variant="ghost" size="sm" leftIcon={<Icon icon={FileExportIcon} size={16} />} onClick={() => toast({ tone: 'info', title: 'Exporting audit trail…', body: 'The CSV will download when it’s ready.' })}>
          Export
        </Button>
      }
    />
  )
}

/** Figma: Linked Alerts tab — drawer [4] (MTTR start / linked later) and manual case [4.1]. */
export function LinkedAlerts({ c }: { c: CaseRecord }) {
  const fetch = useCallback(() => api.cases.linkedAlerts(c.id), [c.id])
  const q = useMockQuery(fetch)
  if (q.status === 'loading') return <div className="skeleton h-32 rounded-xl" />
  if (q.status === 'error') return <TableEmptyState type="error" body={q.error.message} onAction={q.refetch} />
  if (!q.data.length)
    return (
      <NotificationBanner tone="info" title="No alerts linked — manual case. MTTR starts at case creation time.">
        Case Start uses the earliest alert linked at creation. Alerts linked later never move it.
      </NotificationBanner>
    )
  return (
    <div className="flex flex-col gap-4">
      <NotificationBanner tone="info" title="Case Start uses the earliest alert linked at creation. Alerts linked later never move it." icon={<Icon icon={InformationCircleIcon} size={20} className="shrink-0 text-[var(--tone-blue-fg)]" />} />
      {q.data.map((a) => (
        <article key={a.id} className="animate-enter flex flex-col gap-3 rounded-xl border border-line bg-alpha-50 p-4">
          <header className="flex flex-wrap items-center gap-2">
            <Link to={withFlags(`/detect/threats/${a.id}`)} className="text-sm font-bold hover:text-link hover:underline">
              {a.id}
            </Link>
            <span className="rounded-md border border-line-brand px-2 py-0.5 text-xs font-medium text-fg-secondary">{a.rule}</span>
            {a.mttrStart && (
              <Badge tone="blue" dot>
                MTTR START
              </Badge>
            )}
            {a.late && (
              <Badge tone="gray" dot>
                Linked later — not used for MTTR start
              </Badge>
            )}
          </header>
          <dl className="grid grid-cols-4 gap-3 text-sm">
            {[
              ['Source', a.source],
              ['Event Time', a.eventTime],
              ['Visible in Nexus', a.visibleAt],
              ['Detection Time', a.detection],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-fg-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  )
}
