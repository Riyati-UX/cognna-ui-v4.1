import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Add01Icon, Alert02Icon, DragDropVerticalIcon } from '@hugeicons/core-free-icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { usedSlots } from '@/mocks/dashboards'
import {
  aiPromptSuggestions,
  DASHBOARD_LIMIT,
  libraryOrder,
  widgetCatalog,
  type DashboardWidget,
  type Viz,
  type WidgetId,
} from '@/mocks/data/dashboard'
import { AiAvatar } from '@/patterns/home/AiAvatar'
import { useDashboardDialog } from '@/patterns/dashboard/DashboardDialogs'
import { WidgetCard } from '@/patterns/dashboard/WidgetCard'
import { AiPromptBar } from '@/patterns/dashboard/builder/AiPromptBar'
import {
  DashboardSettingsPanel,
  MyDashboardsPanel,
  WidgetSettingsPanel,
} from '@/patterns/dashboard/builder/BuilderPanels'
import {
  dashboardNameError,
  SaveDashboardModal,
} from '@/patterns/dashboard/builder/SaveDashboardModal'
import { DRAG_TYPE, WidgetLibrary } from '@/patterns/dashboard/builder/WidgetLibrary'

const MAX_WIDGETS = 12
const CARD_TYPE = 'application/x-cognna-card'
const uid = (w: WidgetId) =>
  `${w}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

type Ai =
  | { s: 'idle' }
  | { s: 'building'; prompt: string }
  | { s: 'done'; n: number }
  | { s: 'error'; prompt: string }

interface Draft {
  name: string
  description: string
  isDefault: boolean
  widgets: DashboardWidget[]
}

const vizWords: [RegExp, Viz][] = [
  [/\bline|trend|over time/i, 'line'],
  [/donut|pie|share/i, 'donut'],
  [/table|list/i, 'table'],
  [/\bkpi|single number|total/i, 'kpi'],
  [/\bbar|column/i, 'bar'],
]

/**
 * Figma: AI Custom Dashboards (1:15489) — builder. /dashboards/new and /dashboards/:id/edit.
 * AI prompt bar, widget library (click or drag), 2-column canvas (drag to reorder, click to select),
 * and a right panel that is My dashboards (new), Widget settings (a card is selected) or
 * Dashboard settings (editing). Unsaved changes are guarded (Discard confirm + route blocker).
 *
 * Edge cases: 10 of 10 limit (?dashboards=full), AI can't build (?ai=error or an unmatched prompt),
 * save fails (?save=error), list fails (?state=error), widget fails (?fail=<id>), dashboard
 * missing / shared read-only / archived, 12-widget cap, ?widget=<id> pre-adds a widget.
 */
export function DashboardBuilderPage() {
  const { id } = useParams()
  const editing = !!id
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const listFn = useCallback(() => api.dashboards.list(), [])
  const list = useMockQuery(listFn)
  const all = useMemo(() => (list.status === 'success' ? list.data : []), [list])
  const source = editing ? all.find((d) => d.id === id) : undefined
  const used = usedSlots(all)
  const full = !editing && list.status === 'success' && used >= DASHBOARD_LIMIT

  const [draft, setDraft] = useState<Draft | null>(null)
  const [saved, setSaved] = useState<string>('')
  const [selected, setSelected] = useState<string | null>(null)
  const [ai, setAi] = useState<Ai>({ s: 'idle' })
  const [dragNew, setDragNew] = useState<WidgetId | null>(null)
  const [dragCard, setDragCard] = useState<string | null>(null)
  const [overCard, setOverCard] = useState<string | null>(null)
  const [overZone, setOverZone] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const [nameTouched, setNameTouched] = useState(false)
  const aiRun = useRef(0)
  const leaving = useRef(false)
  const dialog = useDashboardDialog()

  // Seed the draft once the list arrives (and again when the route changes dashboard).
  const seedKey = `${id ?? 'new'}:${list.status}`
  const [seeded, setSeeded] = useState('')
  if (list.status === 'success' && seeded !== seedKey) {
    const pre = params.get('widget') as WidgetId | null
    const d: Draft = source
      ? {
          name: source.name,
          description: source.description,
          isDefault: source.isDefault,
          widgets: source.widgets,
        }
      : {
          name: 'Untitled dashboard',
          description: '',
          isDefault: false,
          widgets: pre && widgetCatalog[pre] ? [{ uid: uid(pre), widget: pre }] : [],
        }
    setSeeded(seedKey)
    setDraft(d)
    setSaved(JSON.stringify(source ? d : { ...d, widgets: [] }))
    setSelected(null)
    setAi({ s: 'idle' })
  }

  const dirty = !!draft && JSON.stringify(draft) !== saved
  const widgets = draft?.widgets ?? []
  const selItem = widgets.find((w) => w.uid === selected)
  const atCap = widgets.length >= MAX_WIDGETS
  const readOnly = !!source && source.owner !== 'you'

  /* ---------- guard unsaved changes ---------- */
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const go = (to: string) => {
    leaving.current = true
    navigate(withFlags(to))
    setTimeout(() => (leaving.current = false))
  }

  /* ---------- edits ---------- */
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d))
  const setWidgets = (fn: (w: DashboardWidget[]) => DashboardWidget[]) =>
    setDraft((d) => (d ? { ...d, widgets: fn(d.widgets) } : d))

  const add = (w: WidgetId, at?: number) => {
    if (atCap) {
      toast({
        tone: 'warning',
        title: `A dashboard holds up to ${MAX_WIDGETS} widgets`,
        body: 'Delete a widget to add another one.',
      })
      return
    }
    const item = { uid: uid(w), widget: w }
    setWidgets((ws) => {
      const next = [...ws]
      next.splice(at ?? next.length, 0, item)
      return next
    })
    setSelected(item.uid)
    if (ai.s === 'done' || ai.s === 'error') setAi({ s: 'idle' })
  }

  const remove = (u: string) => {
    const i = widgets.findIndex((w) => w.uid === u)
    const item = widgets[i]
    if (!item) return
    setWidgets((ws) => ws.filter((w) => w.uid !== u))
    setSelected(null)
    toast({
      tone: 'info',
      title: 'Widget deleted',
      body: `${item.title || widgetCatalog[item.widget].title} was removed from the canvas.`,
      action: {
        label: 'Undo',
        onClick: () => setWidgets((ws) => [...ws.slice(0, i), item, ...ws.slice(i)]),
      },
    })
  }

  const move = (from: string, to: string) => {
    if (from === to) return
    setWidgets((ws) => {
      const a = ws.findIndex((w) => w.uid === from)
      const b = ws.findIndex((w) => w.uid === to)
      if (a < 0 || b < 0) return ws
      const next = [...ws]
      const [m] = next.splice(a, 1)
      next.splice(b, 0, m)
      return next
    })
  }

  /* ---------- Cognna AI ---------- */
  const build = async (prompt: string) => {
    const run = ++aiRun.current
    setSelected(null)
    setAi({ s: 'building', prompt })
    try {
      const r = await api.generateDashboard(prompt)
      if (run !== aiRun.current) return
      const added = r.widgets
        .slice(0, MAX_WIDGETS - widgets.length)
        .map((w) => ({ uid: uid(w), widget: w }))
      setDraft((d) =>
        d
          ? {
              ...d,
              name: d.name === 'Untitled dashboard' ? r.name : d.name,
              widgets: [...d.widgets, ...added],
            }
          : d,
      )
      setAi({ s: 'done', n: added.length })
    } catch {
      if (run === aiRun.current) setAi({ s: 'error', prompt })
    }
  }
  const stop = () => {
    aiRun.current++
    setAi({ s: 'idle' })
    toast({
      tone: 'info',
      title: 'Stopped',
      body: 'Cognna AI stopped building. Nothing was added.',
    })
  }

  const askWidget = async (prompt: string) => {
    setAsking(true)
    try {
      add(await api.suggestWidget(prompt))
      toast({
        tone: 'success',
        title: 'Widget added',
        body: 'Cognna AI added a widget that matches your description.',
      })
    } catch {
      toast({
        tone: 'error',
        title: 'Couldn’t build this widget',
        body: 'Try a more specific description, or pick a widget from the library.',
      })
    } finally {
      setAsking(false)
    }
  }

  const applyAi = async (u: string, prompt: string): Promise<string | null> => {
    const viz = vizWords.find(([re]) => re.test(prompt))?.[1]
    try {
      if (viz) {
        await new Promise((r) => setTimeout(r, 1200))
        if (new URLSearchParams(window.location.search).get('ai') === 'error') throw new Error()
        setWidgets((ws) => ws.map((w) => (w.uid === u ? { ...w, viz } : w)))
      } else {
        const next = await api.suggestWidget(prompt)
        setWidgets((ws) =>
          ws.map((w) => (w.uid === u ? { ...w, widget: next, title: undefined } : w)),
        )
      }
      toast({ tone: 'success', title: 'Widget updated', body: 'Cognna AI applied your change.' })
      return null
    } catch {
      return 'Cognna AI couldn’t apply this change. Try describing it differently.'
    }
  }

  /* ---------- save ---------- */
  const nameErr = nameTouched
    ? (dashboardNameError(draft?.name ?? '', all, source?.id) ?? undefined)
    : undefined

  const saveExisting = async () => {
    if (!draft || !source) return
    setNameTouched(true)
    if (dashboardNameError(draft.name, all, source.id)) {
      setSelected(null)
      return
    }
    setSaving(true)
    try {
      const out = await api.dashboards.save(source.id, { ...draft, name: draft.name.trim() })
      setSaved(
        JSON.stringify({
          name: out.name,
          description: out.description,
          isDefault: out.isDefault,
          widgets: out.widgets,
        }),
      )
      setDraft({
        name: out.name,
        description: out.description,
        isDefault: out.isDefault,
        widgets: out.widgets,
      })
      toast({ tone: 'success', title: 'Changes saved', body: `${out.name} is up to date.` })
      list.refetch()
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t save your changes', body: (e as Error).message })
    } finally {
      setSaving(false)
    }
  }

  const createNew = async (v: { name: string; description: string; isDefault: boolean }) => {
    try {
      const out = await api.dashboards.create({
        ...v,
        widgets,
        createdByAi: ai.s === 'done' || undefined,
      })
      toast({
        tone: 'success',
        title: 'Dashboard saved',
        body: `${out.name} is in your Dashboard switcher.`,
      })
      setSaveOpen(false)
      go(`/dashboard/${out.id}`)
      return null
    } catch (e) {
      return (e as Error).message
    }
  }

  const onSave = () => {
    if (editing) return saveExisting()
    if (!widgets.length) {
      toast({
        tone: 'warning',
        title: 'Add at least one widget',
        body: 'Describe a dashboard for Cognna AI or add widgets from the library.',
      })
      return
    }
    setSaveOpen(true)
  }

  const exitTo = editing && source ? `/dashboard/${source.id}` : '/dashboards'
  const onDiscard = () => (dirty ? setDiscardOpen(true) : go(exitTo))

  /* keyboard: Esc deselects, Delete removes the selected card */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return
      if (e.key === 'Escape') setSelected(null)
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) remove(selected)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  /* ---------- page states ---------- */
  const title = draft?.name.trim() || 'Untitled dashboard'
  const header = (
    <PageHeader
      breadcrumb={[
        { label: 'Home', to: '/' },
        { label: 'AI Custom Dashboards', to: withFlags('/dashboards') },
        { label: editing ? `Edit ${title}` : title },
      ]}
      title={editing ? `Edit ${title}` : title}
      description={
        editing
          ? 'Add, rearrange or change widgets, then save your changes.'
          : 'Describe a dashboard for Cognna AI to build, or add widgets from the library.'
      }
      actions={
        list.status === 'success' &&
        !readOnly &&
        (!editing || source) && (
          <>
            <Button variant="secondary" onClick={onDiscard} disabled={saving}>
              {dirty ? 'Discard' : 'Cancel'}
            </Button>
            <Button
              onClick={onSave}
              loading={saving}
              disabled={full || ai.s === 'building' || (editing && !dirty)}
              leftIcon={!editing && <Icon icon={Add01Icon} size={20} />}
            >
              {editing ? 'Save changes' : 'Save dashboard'}
            </Button>
          </>
        )
      }
    />
  )

  if (list.status === 'error')
    return (
      <div className="flex flex-col gap-[30px]">
        {header}
        <NotificationBanner
          tone="error"
          title="Couldn’t load your dashboards"
          action={
            <Button variant="secondary" size="sm" onClick={list.refetch}>
              Try again
            </Button>
          }
        >
          The dashboard service did not respond. Your saved dashboards are safe.
        </NotificationBanner>
      </div>
    )

  if (list.status === 'success' && editing && (!source || readOnly || source.archived))
    return (
      <div className="flex flex-col gap-[30px]">
        {header}
        <div className="animate-enter flex flex-col items-center gap-3 rounded-2xl border border-line-brand bg-alpha-50 px-6 py-20 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-[var(--tone-yellow-border)] bg-[var(--tone-yellow-bg)] text-[var(--tone-yellow-fg)]">
            <Icon icon={Alert02Icon} size={24} />
          </span>
          <h2 className="text-xl font-medium">
            {!source
              ? 'This dashboard no longer exists'
              : readOnly
                ? 'You can’t edit this dashboard'
                : 'This dashboard is archived'}
          </h2>
          <p className="max-w-md text-sm text-fg-muted">
            {!source
              ? 'It may have been deleted. Pick another dashboard or create a new one.'
              : readOnly
                ? `${source.owner} shared it with you as read-only. Duplicate it to make your own editable copy.`
                : 'Restore it from AI Custom Dashboards › Archived to edit it.'}
          </p>
          <div className="mt-2 flex gap-3">
            <Button variant="secondary" onClick={() => go('/dashboards')}>
              View all dashboards
            </Button>
            {source && readOnly && (
              <Button onClick={() => dialog.open('duplicate', source)}>Duplicate</Button>
            )}
          </div>
        </div>
        {dialog.render(all, (r) => r && go(`/dashboards/${r.id}/edit`))}
      </div>
    )

  const building = ai.s === 'building'
  const dragging = !!dragNew

  return (
    <div className="flex flex-col gap-[30px]">
      {header}

      <AiPromptBar
        suggestions={aiPromptSuggestions}
        onSubmit={build}
        onStop={stop}
        busy={building}
        disabled={full || list.status === 'loading'}
        disabledReason={full ? 'Delete or archive a dashboard to build a new one' : 'Loading…'}
      />

      {full && (
        <NotificationBanner
          tone="warning"
          title={`You’ve reached ${DASHBOARD_LIMIT} custom dashboards`}
          action={
            <Button variant="secondary" size="sm" onClick={() => go('/dashboards')}>
              Manage dashboards
            </Button>
          }
        >
          Delete or archive a dashboard to create a new one.
        </NotificationBanner>
      )}
      {building && (
        <div
          role="status"
          className="animate-enter flex flex-col gap-3 rounded-md border border-[var(--ai-border)] bg-[var(--ai-bg)] px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <AiAvatar size={24} busy />
            <div className="flex-1 text-sm">
              <p className="font-bold">Cognna AI is building your dashboard…</p>
              <p className="text-fg-secondary">Matching “{ai.prompt}” to your data sources.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={stop}>
              Stop
            </Button>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-inset">
            <div
              className="h-full rounded-full bg-[var(--ai-solid)]"
              style={{ animation: 'ai-progress 2.6s ease-out forwards' }}
            />
          </div>
        </div>
      )}
      {ai.s === 'done' && (
        <NotificationBanner
          tone="ai"
          title={`Cognna AI added ${ai.n} ${ai.n === 1 ? 'widget' : 'widgets'}`}
          action={
            <Button variant="ghost" size="sm" onClick={() => setAi({ s: 'idle' })}>
              Dismiss
            </Button>
          }
        >
          Review, rearrange or edit them, then save your dashboard.
        </NotificationBanner>
      )}
      {ai.s === 'error' && (
        <NotificationBanner
          tone="error"
          title="Couldn’t build this dashboard"
          action={
            <>
              <Button variant="ghost" size="sm" onClick={() => setAi({ s: 'idle' })}>
                Dismiss
              </Button>
              <Button variant="secondary" size="sm" onClick={() => build(ai.prompt)}>
                Try again
              </Button>
            </>
          }
        >
          Cognna AI couldn’t match the request to your data. Try a more specific prompt, or add
          widgets from the library.
        </NotificationBanner>
      )}

      <div className="flex items-start gap-[30px]">
        <WidgetLibrary
          className="sticky top-[100px] max-h-[calc(100vh-130px)]"
          onAdd={(w) => add(w)}
          onAsk={askWidget}
          asking={asking}
          onDragState={setDragNew}
          disabled={building}
        />

        {/* Canvas */}
        <section
          aria-label="Dashboard canvas"
          onClick={(e) => e.target === e.currentTarget && setSelected(null)}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes(DRAG_TYPE)) {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'copy'
            }
          }}
          onDrop={(e) => {
            const w = e.dataTransfer.getData(DRAG_TYPE) as WidgetId
            if (w) {
              e.preventDefault()
              add(w)
            }
            setDragNew(null)
            setOverZone(false)
          }}
          className={cn(
            'relative grid min-h-[640px] min-w-0 flex-1 auto-rows-min grid-cols-2 content-start gap-[30px] rounded-2xl border border-dashed p-6 transition-colors',
            dragging ? 'border-line-focus bg-selected-wash' : 'border-line-subtle',
          )}
        >
          {list.status === 'loading' &&
            [0, 1].map((i) => <div key={i} className="skeleton h-[340px] rounded-2xl" />)}

          {list.status === 'success' && widgets.length === 0 && !building && !dragging && (
            <div className="animate-fade col-span-2 flex flex-col items-center justify-center gap-3 py-24 text-center">
              <span className="grid size-16 place-items-center rounded-full border border-line-subtle bg-inset text-fg-secondary">
                <Icon icon={DragDropVerticalIcon} size={28} />
              </span>
              <h2 className="text-base font-medium">Your canvas is empty</h2>
              <p className="max-w-sm text-sm text-fg-muted">
                Describe a dashboard above for Cognna AI to build, or drag widgets from the library.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => add(libraryOrder[0])}
                disabled={full}
              >
                Add {widgetCatalog[libraryOrder[0]].title}
              </Button>
            </div>
          )}

          {widgets.map((w, i) => (
            <div
              key={w.uid}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(CARD_TYPE, w.uid)
                e.dataTransfer.effectAllowed = 'move'
                setDragCard(w.uid)
              }}
              onDragEnd={() => {
                setDragCard(null)
                setOverCard(null)
              }}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes(CARD_TYPE)) {
                  e.preventDefault()
                  setOverCard(w.uid)
                } else if (e.dataTransfer.types.includes(DRAG_TYPE)) {
                  e.preventDefault()
                  e.stopPropagation()
                  setOverCard(w.uid)
                }
              }}
              onDragLeave={() => setOverCard((c) => (c === w.uid ? null : c))}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                const from = e.dataTransfer.getData(CARD_TYPE)
                const nw = e.dataTransfer.getData(DRAG_TYPE) as WidgetId
                if (from) move(from, w.uid)
                else if (nw) add(nw, i)
                setOverCard(null)
                setDragNew(null)
              }}
              onClickCapture={(e) => {
                if ((e.target as HTMLElement).closest('[role="menu"], button[aria-haspopup]'))
                  return
                setSelected(w.uid)
              }}
              onKeyDown={(e) =>
                e.key === 'Enter' && e.target === e.currentTarget && setSelected(w.uid)
              }
              tabIndex={0}
              role="button"
              aria-pressed={selected === w.uid}
              aria-label={`${w.title || widgetCatalog[w.widget].title} widget. Enter to edit, drag to move.`}
              className={cn(
                'relative cursor-grab rounded-2xl outline-none transition-[box-shadow,opacity,transform] active:cursor-grabbing',
                selected === w.uid && 'ring-2 ring-[var(--border-focus)]',
                'focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]',
                dragCard === w.uid && 'opacity-40',
                overCard === w.uid &&
                  dragCard !== w.uid &&
                  'translate-x-1 ring-2 ring-[var(--border-focus)]',
              )}
            >
              <WidgetCard
                widget={w.widget}
                uid={w.uid}
                range={w.range ?? '7d'}
                title={w.title}
                viz={w.viz}
                index={i}
                compact
                menuExtra={(close) => (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => (close(), setSelected(w.uid))}
                      className="flex h-9 w-full items-center px-3 text-left text-sm hover:bg-control-hover"
                    >
                      Widget settings
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => (close(), remove(w.uid))}
                      className="flex h-9 w-full items-center px-3 text-left text-sm text-error hover:bg-control-hover"
                    >
                      Delete widget
                    </button>
                  </>
                )}
              />
            </div>
          ))}

          {building &&
            [0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-enter stagger flex h-[340px] flex-col gap-4 rounded-2xl border border-[var(--ai-border)] bg-alpha-50 p-5"
                style={{ ['--i' as string]: i }}
              >
                <span className="skeleton h-4 w-1/2" />
                <span className="skeleton h-3 w-1/3" />
                <div className="flex flex-1 items-end gap-3">
                  {[55, 80, 40, 95, 65].map((h, j) => (
                    <span
                      key={j}
                      className="skeleton flex-1 rounded-md"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
                <p className="text-center text-xs text-fg-muted">Loading chart data…</p>
              </div>
            ))}

          {dragging && (
            <div
              onDragOver={(e) => (e.preventDefault(), setOverZone(true))}
              onDragLeave={() => setOverZone(false)}
              className={cn(
                'animate-fade grid h-[340px] place-items-center rounded-2xl border-2 border-dashed text-center text-base font-medium transition-colors',
                overZone ? 'border-[var(--border-focus)] bg-selected' : 'border-line-focus',
                widgets.length === 0 && 'col-span-2',
              )}
            >
              {atCap
                ? `A dashboard holds up to ${MAX_WIDGETS} widgets`
                : `Drop to add “${widgetCatalog[dragNew].title}”`}
            </div>
          )}
        </section>

        {/* Right panel */}
        <div className="sticky top-[100px] self-start">
          {selItem ? (
            <WidgetSettingsPanel
              key={selItem.uid}
              item={selItem}
              range="7d"
              onChange={(p) =>
                setWidgets((ws) => ws.map((w) => (w.uid === selItem.uid ? { ...w, ...p } : w)))
              }
              onApplyAi={(p) => applyAi(selItem.uid, p)}
              onDelete={() => remove(selItem.uid)}
              onClose={() => setSelected(null)}
            />
          ) : editing && draft ? (
            <DashboardSettingsPanel
              name={draft.name}
              description={draft.description}
              isDefault={draft.isDefault}
              nameError={nameErr}
              onChange={(p) => {
                if (p.name !== undefined) setNameTouched(true)
                patch(p)
              }}
              onSave={saveExisting}
              saving={saving}
              dirty={dirty}
              onAction={(k) => source && dialog.open(k, source)}
            />
          ) : (
            <MyDashboardsPanel
              status={list.status}
              list={all}
              used={used}
              currentId={source?.id}
              onRetry={list.refetch}
              onOpen={(d) => go(`/dashboard/${d.id}`)}
              onEdit={(d) => go(`/dashboards/${d.id}/edit`)}
              onAction={(k, d) => dialog.open(k, d)}
              onCreate={() => go('/dashboards/new')}
            />
          )}
        </div>
      </div>

      {saveOpen && draft && (
        <SaveDashboardModal
          initial={draft}
          all={all}
          used={used}
          widgetCount={widgets.length}
          onClose={() => setSaveOpen(false)}
          onSave={createNew}
        />
      )}

      {(discardOpen || blocker.state === 'blocked') && (
        <Modal
          icon={Alert02Icon}
          tone="warning"
          title="Discard unsaved changes?"
          description={`Your ${widgets.length} ${widgets.length === 1 ? 'widget' : 'widgets'} and settings won’t be saved.`}
          onClose={() => {
            setDiscardOpen(false)
            if (blocker.state === 'blocked') blocker.reset()
          }}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setDiscardOpen(false)
                  if (blocker.state === 'blocked') blocker.reset()
                }}
              >
                Keep editing
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setDiscardOpen(false)
                  if (blocker.state === 'blocked') blocker.proceed()
                  else go(exitTo)
                }}
              >
                Discard
              </Button>
            </>
          }
        />
      )}

      {dialog.render(all, (r, kind, src) => {
        list.refetch()
        if (src.id !== source?.id) return
        if (kind === 'duplicate' && r) go(`/dashboards/${r.id}/edit`)
        else if (kind === 'delete' || kind === 'archive') go('/dashboards')
        else if (kind === 'rename' && r) {
          patch({ name: r.name })
          setSaved((s) => JSON.stringify({ ...JSON.parse(s), name: r.name }))
        }
      })}
    </div>
  )
}
