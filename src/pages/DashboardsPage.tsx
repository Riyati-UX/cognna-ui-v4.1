import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Add01Icon,
  Archive02Icon,
  ArchiveArrowUpIcon,
  Copy01Icon,
  DashboardSquare01Icon,
  Delete02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  SparklesIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { DropListDivider, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { usedSlots } from '@/mocks/dashboards'
import { DASHBOARD_LIMIT, widgetCatalog, type CustomDashboard } from '@/mocks/data/dashboard'
import { useDashboardDialog } from '@/patterns/dashboard/DashboardDialogs'

/**
 * Figma: AI Custom Dashboards (1:15489) — manage view at /dashboards. Your dashboards (N of 10),
 * Shared with you (read-only) and Archived (Restore / Delete). Loading, empty, error, and the
 * 10 of 10 limit (?dashboards=full); ?dashboards=none starts empty.
 */
export function DashboardsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const fn = useCallback(() => api.dashboards.list(), [])
  const q = useMockQuery(fn)
  const dialog = useDashboardDialog()
  const [busy, setBusy] = useState<string | null>(null)
  const all = q.status === 'success' ? q.data : []
  const used = usedSlots(all)
  const full = used >= DASHBOARD_LIMIT
  const mine = all.filter((d) => d.owner === 'you' && !d.archived)
  const shared = all.filter((d) => d.owner !== 'you' && !d.archived)
  const archived = all.filter((d) => d.archived)

  const restore = async (d: CustomDashboard) => {
    if (full) {
      toast({ tone: 'warning', title: `You’ve reached ${DASHBOARD_LIMIT} custom dashboards`, body: 'Delete or archive a dashboard to restore this one.' })
      return
    }
    setBusy(d.id)
    try {
      await api.dashboards.archive(d.id, false)
      toast({ tone: 'success', title: 'Dashboard restored', body: `${d.name} is back in your Dashboard switcher.` })
      q.refetch()
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t restore this dashboard', body: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }
  const setDefault = async (d: CustomDashboard) => {
    setBusy(d.id)
    try {
      await api.dashboards.setDefault(d.isDefault ? null : d.id)
      toast({
        tone: 'success',
        title: d.isDefault ? 'Default removed' : 'Default dashboard set',
        body: d.isDefault ? 'Home › Dashboard opens the Default Dashboard.' : `${d.name} opens when you go to Home › Dashboard.`,
      })
      q.refetch()
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t change your default', body: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  const card = (d: CustomDashboard, i: number) => {
    const readOnly = d.owner !== 'you'
    return (
      <li
        key={d.id}
        className={cn('lift animate-enter stagger group relative flex flex-col gap-4 rounded-2xl border border-line-brand bg-alpha-50 p-5', d.archived && 'opacity-80', busy === d.id && 'pointer-events-none opacity-60')}
        style={{ ['--i' as string]: i }}
      >
        <div className="flex items-start gap-3">
          <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', d.createdByAi ? 'bg-[var(--ai-bg)] text-[var(--ai-fg)]' : 'bg-error-bg text-error')}>
            <Icon icon={d.createdByAi ? SparklesIcon : DashboardSquare01Icon} size={20} />
          </span>
          <button
            type="button"
            onClick={() => navigate(withFlags(`/dashboard/${d.id}`))}
            disabled={d.archived}
            className="flex min-w-0 flex-1 flex-col text-left after:absolute after:inset-0 after:rounded-2xl disabled:after:hidden"
          >
            <span className="truncate text-base font-medium">{d.name}</span>
            <span className="truncate text-xs text-fg-muted">
              {readOnly ? `Shared by ${d.owner} · read-only` : d.updated}
              {d.isDefault && ' · Default'}
              {d.createdByAi && ' · Built with Cognna AI'}
            </span>
          </button>
          <Popover
            align="end"
            className="relative z-10"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                aria-label={`Actions for ${d.name}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
                className={cn('grid size-8 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover', open && 'bg-control-hover')}
              >
                <Icon icon={MoreHorizontalIcon} size={18} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={210} label={`${d.name} actions`} className="animate-pop origin-top-right !bg-raised">
                {d.archived ? (
                  <>
                    <DropListItem label="Restore" icon={ArchiveArrowUpIcon} onSelect={() => (close(), restore(d))} />
                    <DropListDivider />
                    <DropListItem label="Delete" icon={Delete02Icon} destructive onSelect={() => (close(), dialog.open('delete', d))} />
                  </>
                ) : (
                  <>
                    {!readOnly && <DropListItem label={d.isDefault ? 'Remove as default' : 'Set as default'} icon={StarIcon} onSelect={() => (close(), setDefault(d))} />}
                    {!readOnly && <DropListItem label="Edit" icon={PencilEdit02Icon} onSelect={() => (close(), navigate(withFlags(`/dashboards/${d.id}/edit`)))} />}
                    {!readOnly && <DropListItem label="Rename" icon={PencilEdit02Icon} onSelect={() => (close(), dialog.open('rename', d))} />}
                    <DropListItem label="Duplicate" icon={Copy01Icon} disabled={full} onSelect={() => (close(), dialog.open('duplicate', d))} />
                    {!readOnly && (
                      <>
                        <DropListItem label="Archive" icon={Archive02Icon} onSelect={() => (close(), dialog.open('archive', d))} />
                        <DropListDivider />
                        <DropListItem label="Delete" icon={Delete02Icon} destructive onSelect={() => (close(), dialog.open('delete', d))} />
                      </>
                    )}
                  </>
                )}
              </DropListPanel>
            )}
          </Popover>
        </div>
        {d.description && <p className="line-clamp-2 text-sm text-fg-secondary">{d.description}</p>}
        <div className="mt-auto flex flex-wrap gap-1.5">
          {d.widgets.slice(0, 3).map((w) => (
            <span key={w.uid} className="rounded-md border border-line-overlay bg-control px-2 py-0.5 text-xs text-fg-secondary">
              {w.title || widgetCatalog[w.widget].title}
            </span>
          ))}
          {d.widgets.length > 3 && <span className="px-1 py-0.5 text-xs text-fg-muted">+{d.widgets.length - 3} more</span>}
          {d.widgets.length === 0 && <span className="text-xs text-fg-muted">No widgets yet</span>}
        </div>
        {d.archived && (
          <Button variant="secondary" size="sm" onClick={() => restore(d)} leftIcon={<Icon icon={ArchiveArrowUpIcon} size={16} />} className="relative z-10 self-start">
            Restore
          </Button>
        )}
      </li>
    )
  }

  const section = (title: string, items: CustomDashboard[], badge?: string) =>
    items.length > 0 && (
      <section className="flex flex-col gap-4" aria-label={title}>
        <h2 className="flex items-center gap-2 text-lg font-medium">
          {title}
          {badge && <span className="rounded-md border border-line-overlay bg-control px-2 py-0.5 text-xs font-medium text-fg-secondary">{badge}</span>}
        </h2>
        <ul className="grid grid-cols-3 gap-[30px]">{items.map(card)}</ul>
      </section>
    )

  return (
    <div className="flex flex-col gap-[30px]">
      <PageHeader
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'AI Custom Dashboards' }]}
        title="AI Custom Dashboards"
        description="Build dashboards with Cognna AI or from the widget library, and choose which one opens by default."
        actions={
          <Button onClick={() => navigate(withFlags('/dashboards/new'))} disabled={q.status !== 'success' || full} leftIcon={<Icon icon={Add01Icon} size={20} />}>
            Create new dashboard
          </Button>
        }
      />

      {q.status === 'loading' && (
        <ul className="grid grid-cols-3 gap-[30px]" role="status" aria-label="Loading dashboards">
          {[0, 1, 2].map((i) => (
            <li key={i} className="skeleton h-[180px] rounded-2xl" />
          ))}
        </ul>
      )}

      {q.status === 'error' && (
        <NotificationBanner tone="error" title="Couldn’t load your dashboards" action={<Button variant="secondary" size="sm" onClick={q.refetch}>Try again</Button>}>
          The dashboard service did not respond. Your saved dashboards are safe.
        </NotificationBanner>
      )}

      {q.status === 'success' && (
        <>
          {full && (
            <NotificationBanner tone="warning" title={`You’ve reached ${DASHBOARD_LIMIT} custom dashboards`}>
              Delete or archive a dashboard to create a new one.
            </NotificationBanner>
          )}
          {mine.length === 0 ? (
            <div className="animate-enter flex flex-col items-center gap-3 rounded-2xl border border-line-brand bg-alpha-50 px-6 py-20 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-[var(--ai-bg)] text-[var(--ai-fg)]">
                <Icon icon={SparklesIcon} size={28} />
              </span>
              <h2 className="text-xl font-medium">No custom dashboards yet</h2>
              <p className="max-w-md text-sm text-fg-muted">Describe a dashboard and Cognna AI builds it from your data, or pick widgets from the library.</p>
              <Button className="mt-2" onClick={() => navigate(withFlags('/dashboards/new'))} leftIcon={<Icon icon={Add01Icon} size={20} />}>
                Create your first dashboard
              </Button>
            </div>
          ) : (
            section('Your dashboards', mine, `${used} of ${DASHBOARD_LIMIT}`)
          )}
          {section('Shared with you', shared)}
          {section('Archived', archived)}
        </>
      )}

      {dialog.render(all, () => q.refetch())}
    </div>
  )
}
