import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown01Icon, Calendar03Icon, LayoutTableIcon, MoreHorizontalIcon, Tick02Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { PageHeader } from '@/components/layout/PageHeader'
import { Checkbox } from '@/components/ui/Checkbox'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { ScheduledRow } from '@/mocks/investigate/hunting'
import { currentRole } from '@/mocks/session'
import { Calendar, startOfDay } from '@/patterns/hunting/Calendar'
import { ExportMenu } from '@/patterns/hunting/ExportMenu'
import { ConfirmDialog, RescheduledDialog, useAction } from '@/patterns/hunting/HuntDialogs'
import { fmtDay, fmtDots, fmtShort, HuntSeverityBadge, HuntStatusBadge, severityLabel, severityOptions } from '@/patterns/hunting/meta'
import { IconAction } from '@/patterns/hunt-builder/RulesTable'
import { ScheduleHuntModal } from '@/patterns/hunting/ScheduleHuntModal'
import { AnchoredMenu } from '@/patterns/users/AnchoredMenu'

type Preset = 'today' | 'week' | 'next-week' | 'month' | 'next-month' | 'custom'
const presets: { id: Preset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Current week' },
  { id: 'next-week', label: 'Next week' },
  { id: 'month', label: 'Current month' },
  { id: 'next-month', label: 'Next month' },
  { id: 'custom', label: 'Custom' },
]

function presetRange(p: Preset): { from: Date; to: Date } {
  const t = startOfDay(new Date())
  const monday = new Date(t)
  monday.setDate(t.getDate() - ((t.getDay() + 6) % 7))
  const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
  switch (p) {
    case 'week':
      return { from: monday, to: add(monday, 6) }
    case 'next-week':
      return { from: add(monday, 7), to: add(monday, 13) }
    case 'month':
      return { from: new Date(t.getFullYear(), t.getMonth(), 1), to: new Date(t.getFullYear(), t.getMonth() + 1, 0) }
    case 'next-month':
      return { from: new Date(t.getFullYear(), t.getMonth() + 1, 1), to: new Date(t.getFullYear(), t.getMonth() + 2, 0) }
    case 'custom':
      return { from: add(t, -7), to: add(t, 30) }
    default:
      return { from: t, to: t }
  }
}

type ColKey = 'id' | 'start' | 'created' | 'title' | 'by' | 'severity' | 'type' | 'status' | 'org'
const colLabels: Record<ColKey, string> = {
  id: 'ID',
  start: 'Starting date',
  created: 'Created date',
  title: 'Hunt title',
  by: 'Scheduled by',
  severity: 'Severity',
  type: 'Hunt type',
  status: 'Status',
  org: 'Organization',
}

/**
 * Figma: Investigate › Scheduled Hunting (page 1:15511) — "[1] Scheduled Hunting" (356:2720),
 * "[1.1] Custom range + filters" (356:4692), states [1.2]–[1.5], overlays [5]–[5.6].
 *
 * Review flags:
 *   ?range=today|week|next-week|month|next-month|custom   starting-date preset (default Today)
 *   ?date=2026-12-18                  that day only (custom range) — linked from the hunt builder after scheduling
 *   ?filtered=1                       [1.1] custom range with Severity / Status / Organization filters
 *   ?state=loading|empty|error        [1.4] / [1.2] / [1.5]  (no search results: type in the search)
 *   ?modal=cancel&id=01               [5.2] / [5.3] cancel (repeating hunts ask which occurrences) · ?cancel=error fails
 *   ?modal=reschedule&id=01           [5.5] Reschedule Hunt · ?reschedule=error fails · success → [5.6]
 *   ?role=super|mssp|client           Organization column available to Super User / MSSP
 */
export function ScheduledHuntsPage() {
  const mod = moduleById('investigate')
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const figma = !!params.get('filtered')
  // ?date=2026-12-18 (from the hunt builder's "Hunt scheduled" toast) opens that day as a custom range.
  const dateParam = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date')! : null
  const [preset, setPreset] = useState<Preset>(() => (figma || dateParam ? 'custom' : ((presets.find((p) => p.id === params.get('range'))?.id ?? 'today') as Preset)))
  const [range, setRange] = useState(() => {
    if (!dateParam) return presetRange(preset)
    const [y, m, d] = dateParam.split('-').map(Number)
    return { from: new Date(y, m - 1, d), to: new Date(y, m - 1, d) }
  })
  const [pending, setPending] = useState<Date | null>(null)
  const [cols, setCols] = useState<ColKey[]>(() =>
    figma ? ['id', 'start', 'created', 'title', 'by', 'severity', 'type', 'status', 'org'] : ['id', 'start', 'created', 'title', 'by', 'severity', 'type'],
  )
  const [cancelId, setCancelId] = useState<string | null>(params.get('modal') === 'cancel' ? params.get('id') : null)
  const [scope, setScope] = useState<'one' | 'following'>('one')
  const [reschedId, setReschedId] = useState<string | null>(params.get('modal') === 'reschedule' ? params.get('id') : null)
  const [done, setDone] = useState<{ id: string; summary: string } | null>(params.get('modal') === 'rescheduled' ? { id: '01', summary: 'Weekly, on Mon, Tue, and Fri at 10:25 AM' } : null)
  const act = useAction()
  const startAct = useAction()

  const q = useMockQuery(useCallback(() => api.hunting.listScheduled(), []))
  const [local, setLocal] = useState<Record<string, Partial<ScheduledRow> | null>>({})
  const all = useMemo(
    () => (q.data ?? []).filter((r) => local[r.id] !== null).map((r) => ({ ...r, ...(local[r.id] ?? {}) }) as ScheduledRow),
    [q.data, local],
  )
  const inRange = all.filter((r) => {
    const d = startOfDay(new Date(r.startAt)).getTime()
    return d >= range.from.getTime() && d <= range.to.getTime()
  })
  const marks = useMemo(() => new Set(all.map((r) => startOfDay(new Date(r.startAt)).toDateString())), [all])
  const byId = (id: string | null) => all.find((r) => r.id === id)
  const cancelRow = byId(cancelId)
  const reschedRow = byId(reschedId)

  const clearModal = () =>
    params.get('modal') &&
    setParams(
      (p) => {
        p.delete('modal')
        p.delete('id')
        return p
      },
      { replace: true },
    )

  const choosePreset = (p: Preset) => {
    setPreset(p)
    setRange(presetRange(p))
    setPending(null)
  }
  const pickDay = (d: Date) => {
    setPreset('custom')
    if (!pending) {
      setPending(d)
      setRange({ from: d, to: d })
    } else {
      setRange(d < pending ? { from: d, to: pending } : { from: pending, to: d })
      setPending(null)
    }
  }

  const confirmCancel = async () => {
    if (!cancelRow) return
    const ok = await act.run(() => api.hunting.cancelScheduled(cancelRow.id, scope))
    if (!ok) return
    setLocal((l) => ({ ...l, [cancelRow.id]: null }))
    toast({
      tone: 'success',
      title: 'Scheduled hunt cancelled',
      body: scope === 'following' && cancelRow.repeat ? `“${cancelRow.title}” and its following runs were cancelled.` : `“${cancelRow.title}” won’t run on ${fmtDay(cancelRow.startAt)}.`,
    })
    setCancelId(null)
    clearModal()
  }

  const startNow = async (id: string) => {
    const huntId = await startAct.run(() => api.hunting.huntNow(id))
    if (huntId === undefined) return toast({ tone: 'error', title: 'Couldn’t start the hunt', body: 'Try again in a moment.' })
    toast({ tone: 'success', title: 'Hunt started', body: 'Results will appear in Hunt Results as hosts report back.' })
    navigate(withFlags(`/investigate/hunt-results?hunt=${huntId}`, ['state', 'modal', 'id', 'filtered', 'range']))
  }

  const allColumns: Record<ColKey, Column<ScheduledRow>> = {
    id: { key: 'id', header: 'ID', width: '96px', cell: (r) => r.id, searchValue: (r) => r.id },
    start: { key: 'start', header: 'Starting date', cell: (r) => <span className="whitespace-nowrap">{fmtShort(r.startAt)}</span> },
    created: { key: 'created', header: 'Created date', cell: (r) => <span className="whitespace-nowrap">{fmtShort(r.createdAt)}</span> },
    title: {
      key: 'title',
      header: 'Hunt title',
      cell: (r) => (
        <span className="block max-w-[180px] truncate" title={r.title}>
          {r.title}
        </span>
      ),
      searchValue: (r) => r.title,
    },
    by: { key: 'by', header: 'Scheduled by', cell: (r) => r.scheduledBy, filter: { value: (r) => r.scheduledBy } },
    severity: { key: 'severity', header: 'Severity', cell: (r) => <HuntSeverityBadge level={r.severity} />, filter: { value: (r) => r.severity, options: severityOptions } },
    type: { key: 'type', header: 'Hunt type', cell: (r) => (r.huntType === 'Custom Hunt' ? 'Custom hunt' : 'Threat Intelligence'), filter: { value: (r) => r.huntType } },
    status: { key: 'status', header: 'Status', cell: (r) => <HuntStatusBadge status={r.status} />, filter: { value: (r) => r.status } },
    org: { key: 'org', header: 'Organization', cell: (r) => r.organization, filter: { value: (r) => r.organization, search: true } },
  }
  const available = (Object.keys(colLabels) as ColKey[]).filter((k) => k !== 'org' || currentRole() !== 'client')
  const columns: Column<ScheduledRow>[] = [
    ...available.filter((k) => cols.includes(k)).map((k) => allColumns[k]),
    {
      key: 'action',
      header: 'Action',
      width: '124px',
      cell: (r) => (
        <div className="flex gap-2">
          <IconAction icon={ViewIcon} tone="primary" label={`View ${r.title}`} onClick={() => navigate(withFlags(`/investigate/scheduled-hunts/${r.id}`, ['state', 'filtered', 'range']))} />
          <AnchoredMenu
            estimatedHeight={100}
            trigger={({ open, toggle, anchorRef }) => (
              <button
                ref={anchorRef}
                type="button"
                aria-label={`More actions for ${r.title}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={(e) => (e.stopPropagation(), toggle())}
                className={cn('grid size-10 place-items-center rounded-md border border-primary hover:bg-control-hover', open && 'bg-control')}
              >
                <Icon icon={MoreHorizontalIcon} size={20} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={260} label="Row actions">
                <DropListItem label="Reschedule" onSelect={() => (close(), act.reset(), setReschedId(r.id))} />
                <DropListItem label="Cancel" destructive onSelect={() => (close(), act.reset(), setScope('one'), setCancelId(r.id))} />
              </DropListPanel>
            )}
          </AnchoredMenu>
        </div>
      ),
    },
  ]

  const rangeText = preset === 'today' || range.from.getTime() === range.to.getTime() ? fmtDots(range.from) : `${fmtDots(range.from)} - ${fmtDots(range.to)}`

  return (
    <div className="flex flex-col gap-[30px]">
      <PageHeader title="Scheduled Hunting" breadcrumb={[{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: 'Scheduled Hunting' }]} />
      <div className="flex items-start gap-6">
        <section className="flex w-[400px] shrink-0 flex-col gap-4 rounded-[20px] border border-line bg-card p-6" aria-label="Threat Hunting Schedule">
          <h2 className="text-sm">
            <span className="font-bold">Threat Hunting Schedule</span>
            <span className="ml-2 border-l border-line-strong pl-2 text-fg-muted">Starting date</span>
          </h2>
          <div className="flex gap-3">
            <Popover
              className="flex-1"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label="Starting date preset"
                  onClick={toggle}
                  className="flex h-10 w-full items-center justify-between rounded-[var(--input-radius)] border border-line-control bg-inset px-3 text-sm hover:border-line-strong"
                >
                  {presets.find((p) => p.id === preset)!.label}
                  <Icon icon={ArrowDown01Icon} size={16} className={cn('text-fg-muted transition-transform', open && 'rotate-180')} />
                </button>
              )}
            >
              {({ close }) => (
                <DropListPanel width={260} label="Starting date" className="animate-pop origin-top-left">
                  {presets.map((p) => (
                    <DropListItem
                      key={p.id}
                      label={p.label}
                      active={p.id === preset}
                      trailing={p.id === preset ? <Icon icon={Tick02Icon} size={16} className="text-fg-secondary" /> : undefined}
                      onSelect={() => (choosePreset(p.id), close())}
                    />
                  ))}
                </DropListPanel>
              )}
            </Popover>
            <div className="flex h-10 flex-1 items-center gap-2 truncate rounded-[var(--input-radius)] border border-line-control bg-inset px-3 text-sm" aria-live="polite" title={rangeText}>
              <span className="truncate">{rangeText}</span>
            </div>
          </div>
          <Calendar range={{ from: range.from, to: pending ? null : range.to }} onSelect={pickDay} marks={marks} />
          <p className="flex items-center gap-2 text-xs text-fg-muted">
            <Icon icon={Calendar03Icon} size={14} />
            {pending ? 'Pick the end date of the range.' : 'Pick a day, or two days for a range. Dots mark scheduled hunts.'}
          </p>
        </section>

        <div className="min-w-0 flex-1">
          <TableBlock
            key={`${preset}-${range.from.getTime()}-${range.to.getTime()}`}
            title="Scheduled Hunting list"
            columns={columns}
            rows={q.status === 'success' ? inRange : undefined}
            rowKey={(r) => r.id}
            status={q.status}
            onRetry={q.refetch}
            searchPlaceholder="Search by threat title"
            initialFilters={figma ? { severity: ['critical', 'high', 'low', 'custom'], status: ['Open', 'In progress'] } : undefined}
            toolbar={
              <>
                <ExportMenu
                  name="scheduled-hunts"
                  disabled={!inRange.length}
                  rows={() => inRange.map((r) => ({ ID: r.id, 'Starting date': r.startAt, 'Hunt title': r.title, 'Scheduled by': r.scheduledBy, Severity: severityLabel[r.severity], 'Hunt type': r.huntType }))}
                />
                <Popover
                  align="end"
                  trigger={({ open, toggle }) => (
                    <button type="button" aria-label="Columns" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('flex h-10 items-center gap-1 rounded-md px-2 hover:bg-control-hover', open && 'bg-control')}>
                      <Icon icon={LayoutTableIcon} size={20} />
                      <Icon icon={ArrowDown01Icon} size={16} />
                    </button>
                  )}
                >
                  {() => (
                    <DropListPanel width={220} label="Columns" className="animate-pop origin-top-right">
                      {available.map((k) => (
                        <button
                          key={k}
                          type="button"
                          role="menuitemcheckbox"
                          aria-checked={cols.includes(k)}
                          disabled={k === 'title'}
                          onClick={() => setCols((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))}
                          className="flex min-h-10 items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-sm hover:bg-control-hover disabled:opacity-50"
                        >
                          <Checkbox checked={cols.includes(k)} />
                          {colLabels[k]}
                        </button>
                      ))}
                    </DropListPanel>
                  )}
                </Popover>
              </>
            }
            empty={{ title: 'No scheduled hunts', body: 'No available scheduled hunts on the selected date range', icon: Calendar03Icon }}
            error={{ title: 'We couldn’t load scheduled hunts', body: 'Check your connection and try again.' }}
          />
        </div>
      </div>

      {cancelRow && (
        <ConfirmDialog
          title="Cancel Hunt"
          description="Are you sure you want to cancel the scheduled threat hunting activity? This action cannot be undone."
          busy={act.busy}
          error={act.error}
          onConfirm={confirmCancel}
          onClose={() => (setCancelId(null), clearModal())}
        >
          {cancelRow.repeat && (
            <fieldset className="-mx-6 flex flex-col gap-3 border-y border-line px-6 py-5">
              <legend className="sr-only">Which hunts to cancel</legend>
              {(
                [
                  ['one', 'This hunt only'],
                  ['following', 'This and following hunts'],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="radio" name="scope" checked={scope === v} onChange={() => setScope(v)} className="size-4 accent-[var(--primary)]" />
                  {l}
                </label>
              ))}
            </fieldset>
          )}
        </ConfirmDialog>
      )}

      {reschedRow && (
        <ScheduleHuntModal
          initialStart={new Date(reschedRow.startAt)}
          initialRepeat={reschedRow.repeat}
          busy={act.busy}
          error={act.error}
          onClose={() => (setReschedId(null), clearModal())}
          onSubmit={async (start, repeat, summary) => {
            const ok = await act.run(() => api.hunting.reschedule(reschedRow.id, start.toISOString(), repeat))
            if (!ok) return
            setLocal((l) => ({ ...l, [reschedRow.id]: { startAt: start.toISOString(), repeat } }))
            setReschedId(null)
            clearModal()
            setDone({ id: reschedRow.id, summary })
          }}
        />
      )}

      {done && (
        <RescheduledDialog
          summary={done.summary}
          busy={startAct.busy}
          onClose={() => (setDone(null), clearModal())}
          onStartNow={() => startNow(done.id)}
        />
      )}
    </div>
  )
}
