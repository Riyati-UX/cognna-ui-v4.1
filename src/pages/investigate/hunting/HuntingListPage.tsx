import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AddCircleIcon, Alert02Icon, Cancel01Icon, Loading03Icon, PlusSignIcon, Search01Icon, Target02Icon } from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { HuntSummary } from '@/mocks/investigate/hunting'
import { huntOrgs, huntUsers, me } from '@/mocks/investigate/huntingData'
import { currentRole } from '@/mocks/session'
import { ExportMenu } from '@/patterns/hunting/ExportMenu'
import { HuntCard, type HuntCardAction } from '@/patterns/hunting/HuntCard'
import { HuntDetailsPanel } from '@/patterns/hunting/HuntDetailsPanel'
import { ConfirmDialog, HuntLimitDialog, useAction } from '@/patterns/hunting/HuntDialogs'
import { emptyFilters, filterChips, HuntFilterMenu, type FilterKey, type FilterOption, type HuntFilters } from '@/patterns/hunting/HuntFilterMenu'
import { severityOptions } from '@/patterns/hunting/meta'

type Tab = 'all' | 'cognna' | 'mine'

const filterOptions: Partial<Record<FilterKey, FilterOption[]>> = {
  status: [
    { value: 'Published', label: 'Published' },
    { value: 'Unpublished', label: 'Unpublished' },
  ],
  severity: severityOptions,
  user: huntUsers.filter((u) => currentRole() !== 'client' || ['Cognna', 'Nexus Financial'].includes(u.org)).map((u) => ({ value: u.name, label: u.name, description: u.email })),
  org: huntOrgs.map((o) => ({ value: o, label: o })),
  type: [
    { value: 'Custom Hunt', label: 'Custom Hunt' },
    { value: 'Threat Intelligence Hunt', label: 'Threat Intelligence Hunt' },
  ],
}

/** Figma's "[1] All Hunts" filter bar (Status Unpublished · Date · Custom Hunt · Medium) — `?filtered=1`. */
const figmaFilters = (): HuntFilters => {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 120)
  return { ...emptyFilters, status: ['Unpublished'], type: ['Custom Hunt'], severity: ['medium'], created: { from: from.toISOString(), to: to.toISOString() } }
}

/**
 * Figma: Investigate › Hunting (page 1:15510) — "[1] All Hunts" (354:1400), "[2] Cognna Hunts" (354:2870),
 * "[3] My Hunts" (354:3853), Hunt details side panel "[4]" (354:6218) / "[4.1]" (354:8931),
 * states "[1.1] Loading" · "[1.2] Empty" · "[1.3] No results" · "[1.4] Error", overlays [5]–[7].
 *
 * Review flags:
 *   ?tab=all|cognna|mine                tabs [1]–[3]
 *   ?state=loading|empty|error          [1.1] / [1.2] / [1.4]
 *   ?search=Kerberoast                  search → [1.3] no results (not ?q=, which Log Discovery uses and links carry over)
 *   ?filtered=1                         All Hunts with the Figma filter chips
 *   ?panel=HNT-101[&collapsed=1]        Hunt details side panel [4] / [4.1]
 *   ?modal=delete&id=HNT-101            [5.1] Delete hunt (?delete=error → failure, ?delay=3000 → [5.2] submitting)
 *   ?limit=reached                      Start Hunting → [5.4] Can not Start Hunting
 *   ?role=super|mssp|client             "Created by Organization" filter for Super User / MSSP only
 */
export function HuntingListPage() {
  const mod = moduleById('investigate')
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = (['cognna', 'mine'].includes(params.get('tab') ?? '') ? params.get('tab') : 'all') as Tab
  const [query, setQuery] = useState(params.get('search') ?? '')
  const [filters, setFilters] = useState<HuntFilters>(() => (params.get('filtered') ? figmaFilters() : emptyFilters))
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [deleting, setDeleting] = useState<HuntSummary | null>(null)
  const [limit, setLimit] = useState(false)
  const [starting, setStarting] = useState<string | null>(null)
  const del = useAction()

  const fetch = useCallback(() => api.hunting.listHunts(), [])
  const q = useMockQuery(fetch)
  const [removed, setRemoved] = useState<string[]>([])
  const all = useMemo(() => (q.data ?? []).filter((h) => !removed.includes(h.id)), [q.data, removed])

  const panelId = params.get('panel')
  const panelHunt = all.find((h) => h.id === panelId)
  const modalDeleteId = params.get('modal') === 'delete' ? params.get('id') : null
  const deleteTarget = deleting ?? all.find((h) => h.id === modalDeleteId) ?? null

  const setParam = (k: string, v: string | null) =>
    setParams(
      (p) => {
        if (v === null) p.delete(k)
        else p.set(k, v)
        if (k === 'panel' && v === null) p.delete('collapsed')
        return p
      },
      { replace: true },
    )

  const filterKeys: FilterKey[] =
    tab === 'all'
      ? ['status', 'severity', 'user', ...(currentRole() === 'client' ? [] : (['org'] as FilterKey[])), 'created', 'type']
      : ['status', 'severity', 'created', 'type']

  const tabRows = all.filter((h) => (tab === 'cognna' ? h.createdBy.org === 'Cognna' : tab === 'mine' ? h.createdBy.name === me.name : true))
  const effective: HuntFilters = tab === 'all' ? filters : { ...filters, user: [], org: [] }
  const rows = tabRows.filter((h) => {
    const t = query.trim().toLowerCase()
    if (t && ![h.name, h.uuid, h.id, h.createdBy.name, h.createdBy.org].some((x) => x.toLowerCase().includes(t))) return false
    if (effective.status.length && !effective.status.includes(h.status)) return false
    if (effective.severity.length && !effective.severity.includes(h.severity)) return false
    if (effective.user.length && !effective.user.includes(h.createdBy.name)) return false
    if (effective.org.length && !effective.org.includes(h.createdBy.org)) return false
    if (effective.type.length && !effective.type.includes(h.huntType)) return false
    if (effective.created) {
      const c = new Date(h.createdAt).getTime()
      const to = new Date(effective.created.to)
      to.setHours(23, 59, 59)
      if (c < new Date(effective.created.from).setHours(0, 0, 0, 0) || c > to.getTime()) return false
    }
    return true
  })
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const cur = Math.min(page, pages)
  const visible = rows.slice((cur - 1) * pageSize, cur * pageSize)
  const chips = tab === 'all' ? filterChips(filters, filterOptions) : filterChips(effective, filterOptions)
  const noResults = q.status === 'success' && tabRows.length > 0 && rows.length === 0

  const start = async (h: HuntSummary) => {
    setStarting(h.id)
    const ok = await api.hunting.canStartHunt()
    setStarting(null)
    if (!ok) return setLimit(true)
    navigate(withFlags(`/investigate/hunting/new/start?hunt=${h.id}`, ['state', 'panel', 'collapsed', 'modal', 'id', 'tab', 'search', 'filtered']))
  }

  const onAction = (h: HuntSummary, a: HuntCardAction) => {
    if (a === 'details') setParam('panel', h.id)
    if (a === 'edit') navigate(withFlags(`/investigate/hunting/${h.id}`, ['state', 'panel', 'collapsed', 'modal', 'id', 'tab', 'search', 'filtered']))
    if (a === 'publish') navigate(withFlags(`/investigate/hunting/new/publish?hunt=${h.id}`, ['state', 'panel', 'collapsed', 'modal', 'id', 'tab', 'search', 'filtered']))
    if (a === 'delete') {
      del.reset()
      setDeleting(h)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const ok = await del.run(() => api.hunting.deleteHunt(deleteTarget.id))
    if (!ok) return
    setRemoved((r) => [...r, deleteTarget.id])
    toast({ tone: 'success', title: 'Hunt deleted', body: `“${deleteTarget.name}” was removed from your hunts.` })
    setDeleting(null)
    if (modalDeleteId) setParam('modal', null)
    if (panelId === deleteTarget.id) setParam('panel', null)
  }

  const exportRows = () =>
    rows.map((h) => ({ ID: h.uuid, Name: h.name, Status: h.status, Severity: h.severity, 'Hunt type': h.huntType, 'Created by': h.createdBy.name, Created: h.createdAt }))

  const newHunt = () => navigate(withFlags('/investigate/hunting/new'))

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: 'Hunting' }]} />

      <div className="flex items-center justify-between gap-4">
        <Tabs
          label="Hunts"
          value={tab}
          onChange={(t) => {
            setPage(1)
            setParam('tab', t === 'all' ? null : t)
          }}
          items={[
            { id: 'all', label: 'All Hunts' },
            { id: 'cognna', label: 'Cognna Hunts' },
            { id: 'mine', label: 'My Hunts' },
          ]}
        />
        <Button size="lg" onClick={newHunt} leftIcon={<Icon icon={AddCircleIcon} size={24} />}>
          New Hunt
        </Button>
      </div>

      <div className="flex min-h-[75px] items-center gap-4 rounded-[20px] border border-line bg-alpha-50 px-5">
        <h2 className="text-lg font-medium whitespace-nowrap">
          {q.status === 'success' ? `${tabRows.length} Hunts` : 'Hunts'}
        </h2>
        <div className="ml-auto flex items-center gap-4">
          <label
            className={cn(
              'flex h-10 w-[320px] items-center gap-2 rounded-md border pr-2 pl-3 text-fg-muted transition-colors',
              noResults && query ? 'border-error-solid' : 'border-transparent border-l-line rounded-none',
            )}
          >
            <Icon icon={Search01Icon} size={20} />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              disabled={q.status !== 'success' || tabRows.length === 0}
              placeholder="Search by name, ID or creator"
              aria-label="Search hunts"
              className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted"
            />
            {query && (
              <>
                <span className={cn('text-xs whitespace-nowrap', rows.length ? 'text-fg-muted' : 'text-error')}>{rows.length} results</span>
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="text-fg-muted hover:text-fg">
                  <Icon icon={Cancel01Icon} size={16} />
                </button>
              </>
            )}
          </label>
          <div className="flex items-center gap-2 border-l border-line pl-4">
            <HuntFilterMenu
              keys={filterKeys}
              options={filterOptions}
              value={filters}
              onApply={(f) => {
                setFilters(f)
                setPage(1)
              }}
            />
          </div>
          <div className="border-l border-line pl-4">
            <ExportMenu name="hunts" rows={exportRows} disabled={q.status !== 'success' || rows.length === 0} />
          </div>
        </div>
      </div>

      {chips.length > 0 && q.status === 'success' && (
        <div className="-mt-2 flex flex-wrap items-center gap-2 border-b border-line pb-4" aria-label="Applied filters">
          {chips.map((c) => (
            <span key={c.key} className="animate-pop inline-flex h-8 items-center gap-1.5 rounded-md border border-line-brand bg-alpha-50 px-3 text-xs">
              <span className="text-fg-muted">{c.name}:</span>
              <span className="font-medium">{c.value}</span>
              <button
                type="button"
                aria-label={`Remove filter ${c.name}`}
                onClick={() => setFilters((f) => ({ ...f, [c.key]: c.key === 'created' ? null : [] }))}
                className="ml-1 text-fg-secondary hover:text-fg"
              >
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => setFilters(emptyFilters)} className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-error uppercase hover:underline">
            <Icon icon={Cancel01Icon} size={14} /> Reset
          </button>
        </div>
      )}

      {q.status === 'loading' && (
        <div className="flex flex-col items-center gap-4 py-16" role="status">
          <Icon icon={Loading03Icon} size={48} className="animate-spin text-link" />
          <p className="text-sm text-fg-secondary">Loading hunts…</p>
        </div>
      )}

      {q.status === 'error' && (
        <EmptyBox
          icon={Alert02Icon}
          title="We couldn’t load your hunts"
          body={q.error.message}
          action={
            <Button variant="secondary" onClick={q.refetch}>
              Try again
            </Button>
          }
        />
      )}

      {q.status === 'success' && tabRows.length === 0 && (
        <EmptyBox
          icon={Target02Icon}
          title={tab === 'mine' ? 'No hunts yet' : tab === 'cognna' ? 'No Cognna hunts yet' : 'No hunts yet'}
          body="Create a hunt to search your assets for threats."
          action={
            <Button onClick={newHunt} leftIcon={<Icon icon={PlusSignIcon} size={18} />}>
              New Hunt
            </Button>
          }
        />
      )}

      {noResults && (
        <EmptyBox
          icon={Search01Icon}
          title={query ? `No hunts match “${query}”` : 'No hunts match these filters'}
          body={query ? 'Try a hunt name, ID or creator.' : 'Clear or change the filters to see more hunts.'}
          action={
            <Button
              variant="secondary"
              leftIcon={<Icon icon={Cancel01Icon} size={18} />}
              onClick={() => (query ? setQuery('') : setFilters(emptyFilters))}
            >
              {query ? 'Clear search' : 'Reset filters'}
            </Button>
          }
        />
      )}

      {q.status === 'success' && rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-6">
            {visible.map((h, i) => (
              <HuntCard
                key={h.id}
                hunt={h}
                style={{ ['--i' as string]: i }}
                onOpen={() => setParam('panel', h.id)}
                onAction={(a) => onAction(h, a)}
                onStart={() => start(h)}
                starting={starting === h.id}
                canPublish={currentRole() !== 'client'}
              />
            ))}
          </div>
          <Pagination
            page={cur}
            pageSize={pageSize}
            pageSizes={[6, 12, 24]}
            total={rows.length}
            onPage={setPage}
            onPageSize={(s) => {
              setPageSize(s)
              setPage(1)
            }}
          />
        </>
      )}

      {panelHunt && (
        <HuntDetailsPanel
          hunt={panelHunt}
          collapsed={!!params.get('collapsed')}
          onClose={() => setParam('panel', null)}
          onOpenPage={() => navigate(withFlags(`/investigate/hunting/${panelHunt.id}`, ['state', 'panel', 'collapsed']))}
          onCopyUrl={() => {
            void navigator.clipboard?.writeText(api.huntBuilder.sensorUrl(panelHunt.id)).catch(() => {})
            toast({ tone: 'success', title: 'URL copied', body: 'The sensor download link is on your clipboard.' })
          }}
          onDownloadSensor={() => navigate(withFlags('/settings/sensors', ['state', 'panel', 'collapsed']))}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Hunt"
          description="This permanently deletes the hunt and its rules. Its past runs stay in Hunt Results."
          busy={del.busy}
          error={del.error}
          onConfirm={confirmDelete}
          onClose={() => {
            setDeleting(null)
            if (modalDeleteId) setParam('modal', null)
          }}
        />
      )}

      {(limit || params.get('modal') === 'limit') && (
        <HuntLimitDialog
          onClose={() => {
            setLimit(false)
            setParam('modal', null)
          }}
          onBilling={() => navigate(withFlags('/settings/billing', ['state', 'modal', 'limit']))}
        />
      )}
    </div>
  )
}

/** Figma: "Table Empty State" (2594:10092) inside a bordered box, as in [1.2] / [1.3] / [1.4]. */
function EmptyBox({ icon, title, body, action }: { icon: Parameters<typeof Icon>[0]['icon']; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-[426px] flex-col items-center justify-center gap-3 rounded-[20px] border border-line bg-alpha-50 px-6 text-center" role={icon === Alert02Icon ? 'alert' : undefined}>
      <span className="grid size-14 place-items-center rounded-full bg-control text-fg-secondary">
        <Icon icon={icon} size={24} />
      </span>
      <p className="mt-2 text-base font-medium">{title}</p>
      <p className="text-sm text-fg-muted">{body}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
