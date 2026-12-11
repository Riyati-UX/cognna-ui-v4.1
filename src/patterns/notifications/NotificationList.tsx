import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircleIcon, Cancel01Icon, FilterIcon, RefreshIcon, Settings01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { DropListFooter, DropListFooterButton, DropListGroupLabel, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { notificationStore, useNotifications, type AppNotification, type NotificationCategory } from '@/mocks/notifications'
import type { Severity } from '@/mocks/types'
import { NotificationIllustration } from './NotificationIllustration'
import { NotificationItem } from './NotificationItem'

type Tab = 'all' | NotificationCategory
const tabs: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'updates', label: 'Updates' },
  { id: 'system', label: 'System' },
]
const cap = (n: number) => (n > 99 ? '99+' : String(n))

/* ---------- filters ---------- */

export interface NotificationFilters {
  status: ('unread' | 'read')[]
  severity: Severity[]
  user: string[]
  organization: string[]
  created: ('Today' | 'Earlier')[]
  hunt: string[]
}
const noFilters: NotificationFilters = { status: [], severity: [], user: [], organization: [], created: [], hunt: [] }

function applyFilters(list: AppNotification[], f: NotificationFilters) {
  return list.filter(
    (n) =>
      (!f.status.length || f.status.includes(n.unread ? 'unread' : 'read')) &&
      (!f.severity.length || (n.severity && f.severity.includes(n.severity))) &&
      (!f.user.length || (n.actor && f.user.includes(n.actor))) &&
      (!f.organization.length || (n.organization && f.organization.includes(n.organization))) &&
      (!f.created.length || f.created.includes(n.group)) &&
      (!f.hunt.length || (n.type === 'hunt' && f.hunt.includes('Hunting'))),
  )
}

/**
 * Figma: "Drop list / Menu / Filter by" (234:8315) — Status, Severity, Created by user, Created by
 * organization, Created on, Hunt type. A row is checked when it has a selection; its chevron opens
 * the options beside it.
 */
function FilterMenu({ value, onChange, source, compact }: { value: NotificationFilters; onChange: (f: NotificationFilters) => void; source: AppNotification[]; compact?: boolean }) {
  const [sub, setSub] = useState<keyof NotificationFilters | null>(null)
  const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter(Boolean) as string[])].sort()
  const groups: { key: keyof NotificationFilters; label: string; options: { id: string; label: string }[] }[] = [
    { key: 'status', label: 'Status', options: [{ id: 'unread', label: 'Unread' }, { id: 'read', label: 'Read' }] },
    { key: 'severity', label: 'Severity', options: (['critical', 'high', 'medium', 'low'] as const).map((s) => ({ id: s, label: s[0].toUpperCase() + s.slice(1) })) },
    { key: 'user', label: 'Created by user', options: uniq(source.map((n) => n.actor)).map((u) => ({ id: u, label: u })) },
    { key: 'organization', label: 'Created by organization', options: uniq(source.map((n) => n.organization)).map((o) => ({ id: o, label: o })) },
    { key: 'created', label: 'Created on', options: [{ id: 'Today', label: 'Today' }, { id: 'Earlier', label: 'Earlier' }] },
    { key: 'hunt', label: 'Hunt type', options: [{ id: 'Hunting', label: 'Hunting' }] },
  ]
  const toggle = (k: keyof NotificationFilters, id: string) => {
    const cur = value[k] as string[]
    onChange({ ...value, [k]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] })
  }
  return (
    <DropListPanel width={260} label="Filter by" className="animate-pop origin-top-right">
      <DropListGroupLabel>Filter by</DropListGroupLabel>
      {groups.map((g) => (
        <div key={g.key} className="relative" onMouseEnter={() => setSub(g.key)} onMouseLeave={() => setSub(null)}>
          <DropListItem
            label={g.label}
            selection="checkbox"
            checked={(value[g.key] as string[]).length > 0}
            submenu
            active={sub === g.key}
            onSelect={() => setSub(sub === g.key ? null : g.key)}
          />
          {sub === g.key && (
            <div className={cn('absolute top-0 z-10', compact ? 'right-full pr-1' : 'left-full pl-1')}>
              <DropListPanel width={220} label={g.label} className="animate-pop !bg-raised">
                {g.options.length === 0 && <p className="px-2 py-2 text-xs text-fg-muted">No options in these notifications.</p>}
                {g.options.map((o) => (
                  <DropListItem key={o.id} label={o.label} selection="checkbox" checked={(value[g.key] as string[]).includes(o.id)} onSelect={() => toggle(g.key, o.id)} />
                ))}
              </DropListPanel>
            </div>
          )}
        </div>
      ))}
      <DropListFooter>
        <DropListFooterButton variant="reset" onClick={() => onChange(noFilters)}>
          Reset
        </DropListFooterButton>
      </DropListFooter>
    </DropListPanel>
  )
}

function HeaderButton({ icon, label, onClick, active, ...rest }: { icon: IconSvgElement; label: string; onClick?: () => void; active?: boolean; 'aria-expanded'?: boolean; 'aria-haspopup'?: 'menu' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('relative grid size-10 place-items-center rounded-md border border-primary transition-colors hover:bg-control-hover', active && 'bg-control-hover')}
      {...rest}
    >
      <Icon icon={icon} size={20} />
    </button>
  )
}

/** Figma: Notification center states — Loading (skeleton rows), Empty, Error. */
function Skeleton() {
  return (
    <div role="status" aria-label="Loading notifications" className="flex flex-col">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3 px-5 py-4" style={{ animationDelay: `${i * 90}ms` }}>
          <span className="skeleton size-6 shrink-0 rounded-full" />
          <div className="flex flex-col gap-2">
            <span className="skeleton h-3 w-[120px]" />
            <span className="skeleton h-3 w-24" />
            <span className="skeleton h-6 w-[72px] rounded-md" />
          </div>
        </div>
      ))}
    </div>
  )
}

function Empty({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  const navigate = useNavigate()
  return (
    <div role="status" className="animate-fade flex flex-col items-center gap-3 px-6 py-12 text-center">
      <NotificationIllustration />
      <p className="text-base font-bold">{filtered ? 'No notifications match' : 'You’re all caught up'}</p>
      <p className="text-sm text-fg-muted">
        {filtered ? 'Try another tab, or clear the filters to see every notification.' : 'New alerts, case updates, approvals and mentions will appear here.'}
      </p>
      {filtered ? (
        <Button variant="secondary" className="border-primary bg-transparent" onClick={onClear}>
          Clear filters
        </Button>
      ) : (
        <Button variant="secondary" className="border-primary bg-transparent" onClick={() => navigate(withFlags('/settings/notifications'))}>
          Notification settings
        </Button>
      )}
    </div>
  )
}

function ErrorState() {
  return (
    <div role="alert" className="animate-fade flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="relative grid size-20 place-items-center rounded-2xl border border-line-strong bg-inset">
        <Icon icon={AlertCircleIcon} size={36} className="text-fg-muted" />
        <span className="absolute -right-2 -bottom-2 grid size-8 place-items-center rounded-lg bg-[var(--tone-red-solid)] text-lg font-bold">!</span>
      </span>
      <p className="mt-2 text-base font-bold">Couldn’t load notifications</p>
      <p className="text-sm text-fg-muted">Check your connection, then try again. Toasts still appear for new critical alerts.</p>
      <Button variant="secondary" className="border-primary bg-transparent" leftIcon={<Icon icon={RefreshIcon} size={16} />} onClick={notificationStore.retry}>
        Try again
      </Button>
    </div>
  )
}

/**
 * Figma: "Notification / Center" (418:217592) = Notification / Header + Notification / Item rows
 * grouped by day + Drop list / Footer. Used as the bell Dropdown (420, list capped at 520) and as
 * the Home › Notifications page. Tabs filter by category with unread counts (99+);
 * Mark all as read applies to the current tab and confirms with a Toast.
 */
export function NotificationList({ layout, onClose, footerExtra }: { layout: 'dropdown' | 'page'; onClose?: () => void; footerExtra?: ReactNode }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { visible, status, unread } = useNotifications()
  const [tab, setTab] = useState<Tab>('all')
  const [filters, setFilters] = useState<NotificationFilters>(noFilters)
  const ready = status === 'ready'
  const filtered = useMemo(() => applyFilters(visible.filter((n) => tab === 'all' || n.category === tab), filters), [visible, tab, filters])
  const filterCount = Object.values(filters).reduce((s, v) => s + v.length, 0)
  const total = unread()

  const markAll = () => {
    const c = notificationStore.markAllRead(tab === 'all' ? undefined : tab)
    toast({ tone: 'success', title: 'All notifications marked as read', body: `${c} notification${c === 1 ? '' : 's'} updated.` })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-col">
        <div className={cn('flex items-center gap-2 py-2 pr-2 pl-4', layout === 'page' && 'py-4 pl-5')}>
          <h2 className="text-lg font-bold">Notifications</h2>
          {ready && total > 0 && (
            <span className="animate-pop inline-flex h-6 items-center rounded-md bg-[var(--tone-blue-bg)] px-2 text-xs font-medium text-[var(--tone-blue-fg)]">{cap(total)} new</span>
          )}
          <span className="flex-1" />
          <Popover
            align="end"
            trigger={({ open, toggle }) => (
              <span className="relative">
                <HeaderButton icon={FilterIcon} label="Filter notifications" onClick={toggle} active={open} aria-haspopup="menu" aria-expanded={open} />
                {filterCount > 0 && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-primary text-2xs font-medium">{filterCount}</span>}
              </span>
            )}
          >
            {() => <FilterMenu value={filters} onChange={setFilters} source={visible} compact={layout === 'dropdown'} />}
          </Popover>
          <HeaderButton icon={Settings01Icon} label="Notification settings" onClick={() => navigate(withFlags('/settings/notifications'))} />
          {onClose && <HeaderButton icon={Cancel01Icon} label="Close notifications" onClick={onClose} />}
        </div>
        <div role="tablist" aria-label="Notification categories" className="flex border-b border-[var(--tabs-list-border)] px-2">
          {tabs.map((t) => {
            const count = unread(t.id === 'all' ? undefined : t.id)
            const on = tab === t.id
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                className={cn(
                  'relative flex h-10 items-center gap-2 px-4 text-xs transition-colors',
                  on ? 'font-medium text-fg after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-line-focus' : 'text-fg-muted hover:text-fg-secondary',
                )}
              >
                {t.label}
                {ready && count > 0 && (
                  <span className={cn('grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-2xs font-medium', on ? 'bg-primary text-fg' : 'bg-control-hover text-fg')}>{cap(count)}</span>
                )}
              </button>
            )
          })}
        </div>
        {filterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2">
            {(Object.entries(filters) as [keyof NotificationFilters, string[]][]).flatMap(([k, vs]) =>
              vs.map((v) => (
                <span key={`${k}-${v}`} className="inline-flex h-6 items-center gap-1 rounded-md border border-line-strong px-2 text-xs">
                  {v[0].toUpperCase() + v.slice(1)}
                  <button type="button" aria-label={`Remove ${v}`} onClick={() => setFilters({ ...filters, [k]: (filters[k] as string[]).filter((x) => x !== v) })} className="text-fg-muted hover:text-fg">
                    <Icon icon={Cancel01Icon} size={12} />
                  </button>
                </span>
              )),
            )}
            <button type="button" onClick={() => setFilters(noFilters)} className="text-xs font-medium text-[var(--severity-critical-solid)] uppercase hover:underline">
              Reset
            </button>
          </div>
        )}
      </header>

      <div role="feed" aria-busy={status === 'loading'} aria-label="Notifications" className={cn('min-h-0 overflow-y-auto', layout === 'dropdown' ? 'max-h-[520px]' : 'flex-1')}>
        {status === 'loading' && <Skeleton />}
        {status === 'error' && <ErrorState />}
        {ready && filtered.length === 0 && <Empty filtered={tab !== 'all' || filterCount > 0} onClear={() => { setFilters(noFilters); setTab('all') }} />}
        {ready &&
          (['Today', 'Earlier'] as const).map((g) => {
            const rows = filtered.filter((n) => n.group === g)
            if (!rows.length) return null
            return (
              <section key={g} aria-label={g}>
                <h3 className="sticky top-0 z-[1] bg-raised px-4 py-2 text-xs font-medium text-fg-secondary">{g}</h3>
                {rows.map((n, i) => (
                  <NotificationItem key={n.id} n={n} layout={layout} index={i} />
                ))}
              </section>
            )
          })}
      </div>

      {status !== 'error' && (ready ? visible.length > 0 : true) && (
        <footer className={cn('flex items-center justify-between gap-2 border-t border-line p-2', layout === 'page' && 'p-3')}>
          <Button variant="secondary" className="border-primary bg-transparent" disabled={!ready || unread(tab === 'all' ? undefined : tab) === 0} onClick={markAll}>
            Mark all as read
          </Button>
          {footerExtra}
        </footer>
      )}
    </div>
  )
}
