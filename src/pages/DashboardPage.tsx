import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Add01Icon,
  Archive02Icon,
  ArrowDown01Icon,
  Copy01Icon,
  DashboardSquare01Icon,
  Delete02Icon,
  Download01Icon,
  LinkSquare02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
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
import { isNewTenant } from '@/mocks/dashboards'
import { defaultLayout, sections, widgetCatalog, type CustomDashboard, type DashboardWidget, type SectionId } from '@/mocks/data/dashboard'
import type { DateRange } from '@/mocks/data/home'
import type { Severity } from '@/mocks/types'
import { AiLauncher } from '@/patterns/dashboard/AiLauncher'
import { useDashboardDialog } from '@/patterns/dashboard/DashboardDialogs'
import { DashboardSwitcher } from '@/patterns/dashboard/DashboardSwitcher'
import { ThreatsListPanel } from '@/patterns/dashboard/ThreatsListPanel'
import { WidgetCard } from '@/patterns/dashboard/WidgetCard'
import { DateRangeFilter } from '@/patterns/home/DateRangeFilter'

const defaultWidgets: DashboardWidget[] = defaultLayout.flat().map((widget) => ({ uid: widget, widget }))

/** Widgets grouped into the Figma sections (Threats / Cases / Assets / Telemetry / Top lists), order kept. */
function groupBySection(widgets: DashboardWidget[]) {
  const out: { id: SectionId; title: string; to: string; widgets: DashboardWidget[] }[] = []
  for (const s of sections) {
    const ws = widgets.filter((w) => widgetCatalog[w.widget].section === s.id)
    if (ws.length) out.push({ ...s, widgets: ws })
  }
  return out
}

/** "25 new threats" / "25 new cases" pills (Badge Soft, red / yellow) in the Dashboard bar. */
function CounterPill({ tone, children, to }: { tone: 'red' | 'yellow'; children: string; to: string }) {
  return (
    <Link
      to={withFlags(to)}
      className="animate-pop inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-[filter] hover:brightness-125"
      style={{ background: `var(--tone-${tone}-bg)`, color: `var(--tone-${tone}-fg)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} aria-hidden />
      {children}
    </Link>
  )
}

/**
 * Figma: Home › Dashboard (Dashboard UI v4, 1:15488) — [1] Default 226:234, switcher, card menus,
 * Threats list side panel, Help / Profile menus, floating Cognna AI — and a custom dashboard view
 * (AI Custom Dashboards 1:15489, "Executive threat report").
 *
 * Routes: /dashboard (the user's default: Cognna's, or the custom one they set as default),
 * /dashboard/cognna (always Cognna's), /dashboard/:id (a custom dashboard).
 * Every card loads, empties and fails on its own. Flags: ?state=, ?tenant=new, ?fail=<widget>.
 */
export function DashboardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [range, setRange] = useState<DateRange>('7d')
  const [threats, setThreats] = useState<Severity | null>(null)
  const [docked, setDocked] = useState(false)
  const dialog = useDashboardDialog()

  const list = useMockQuery(api.dashboards.list)
  const counters = useMockQuery(api.getDashboardCounters)

  // Which dashboard: explicit id, else the user's default custom dashboard, else Cognna's.
  const targetId = id === 'cognna' ? null : (id ?? null)
  const resolvedId = targetId ?? (id === 'cognna' ? null : (list.data?.find((d) => d.isDefault && !d.archived)?.id ?? null))
  const custom = resolvedId ? (list.data?.find((d) => d.id === resolvedId) ?? null) : null
  const waitingForList = (id === undefined || !!targetId) && list.status === 'loading'
  const missing = !!targetId && list.status === 'success' && !custom

  const widgets = custom ? custom.widgets : defaultWidgets
  const groups = useMemo(() => groupBySection(widgets), [widgets])
  const readOnly = !!custom && custom.owner !== 'you'
  const newTenant = isNewTenant()

  const closeThreats = useCallback(() => setThreats(null), [])

  const after = (r: CustomDashboard | null, kind: string, src: CustomDashboard) => {
    list.refetch()
    if (kind === 'duplicate' && r) navigate(withFlags(`/dashboard/${r.id}`))
    if (kind === 'delete' || kind === 'archive') navigate(withFlags('/dashboard/cognna'))
    void src
  }

  const setDefault = async (d: CustomDashboard) => {
    try {
      const next = d.isDefault ? null : d.id
      await api.dashboards.setDefault(next)
      list.refetch()
      toast(
        next
          ? { tone: 'success', title: 'Default dashboard updated', body: `${d.name} now opens when you go to Home › Dashboard.` }
          : { tone: 'success', title: 'Default dashboard updated', body: 'The Cognna Default Dashboard opens when you go to Home › Dashboard.' },
      )
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t update your default', body: (e as Error).message })
    }
  }

  const exportAs = (f: string) => {
    toast({ tone: 'info', title: `Preparing ${f}…`, body: `${custom?.name ?? 'Dashboard'} · ${widgets.length} widgets` })
    setTimeout(() => toast({ tone: 'success', title: `${f} exported`, body: `${custom?.name ?? 'Default Dashboard'}.${f.toLowerCase()} is in your downloads.` }), 1600)
  }

  const title = custom ? custom.name : 'Welcome back, Ahmed Sami'
  const description = custom
    ? `Custom dashboard · ${custom.owner === 'you' ? 'created by you' : `shared by ${custom.owner}`} · ${custom.widgets.length} widgets`
    : 'Threats, cases, assets and telemetry across your organization.'

  return (
    <div className="transition-[margin] duration-300 ease-[var(--ease-out-expo)]" style={{ marginRight: docked ? 'var(--layout-drawer-width)' : 0 }}>
      <div className="flex flex-col gap-10">
        <PageHeader
          breadcrumb={[{ label: 'Home', to: withFlags('/') }, { label: custom ? custom.name : 'Dashboard' }]}
          title={waitingForList ? '' : missing ? 'Dashboard not found' : title}
          description={waitingForList || missing ? undefined : description}
          actions={
            custom && (
              <>
                <Popover
                  align="end"
                  trigger={({ open, toggle }) => (
                    <Button variant="secondary" aria-haspopup="menu" aria-expanded={open} onClick={toggle} leftIcon={<Icon icon={Download01Icon} size={20} />} rightIcon={<Icon icon={ArrowDown01Icon} size={16} />}>
                      Export
                    </Button>
                  )}
                >
                  {({ close }) => (
                    <DropListPanel width={200} label="Export" className="animate-pop origin-top-right">
                      {['PDF', 'PNG', 'CSV'].map((f) => (
                        <DropListItem
                          key={f}
                          label={`Export as ${f}`}
                          onSelect={() => {
                            close()
                            exportAs(f)
                          }}
                        />
                      ))}
                    </DropListPanel>
                  )}
                </Popover>
                {!readOnly && (
                  <Button onClick={() => navigate(withFlags(`/dashboards/${custom.id}/edit`))} leftIcon={<Icon icon={Add01Icon} size={20} />}>
                    Edit dashboard
                  </Button>
                )}
                <Popover
                  align="end"
                  trigger={({ open, toggle }) => (
                    <button
                      type="button"
                      aria-label="More dashboard actions"
                      aria-haspopup="menu"
                      aria-expanded={open}
                      onClick={toggle}
                      className={cn('grid size-10 place-items-center rounded-md border border-line-overlay bg-control transition-colors hover:bg-secondary-hover', open && 'bg-secondary-hover')}
                    >
                      <Icon icon={MoreHorizontalIcon} size={20} />
                    </button>
                  )}
                >
                  {({ close }) => (
                    <DropListPanel width={220} label="Dashboard actions" className="animate-pop origin-top-right">
                      {!readOnly && (
                        <DropListItem
                          label={custom.isDefault ? 'Remove as default' : 'Set as default'}
                          icon={StarIcon}
                          onSelect={() => {
                            close()
                            setDefault(custom)
                          }}
                        />
                      )}
                      {!readOnly && <DropListItem label="Rename" icon={PencilEdit02Icon} onSelect={() => (close(), dialog.open('rename', custom))} />}
                      <DropListItem label="Duplicate" icon={Copy01Icon} onSelect={() => (close(), dialog.open('duplicate', custom))} />
                      {!readOnly && (
                        <>
                          <DropListItem label="Archive" icon={Archive02Icon} onSelect={() => (close(), dialog.open('archive', custom))} />
                          <DropListDivider />
                          <DropListItem label="Delete" icon={Delete02Icon} destructive onSelect={() => (close(), dialog.open('delete', custom))} />
                        </>
                      )}
                    </DropListPanel>
                  )}
                </Popover>
              </>
            )
          }
        />

        {/* Dashboard bar */}
        <div className="flex items-center justify-between gap-6">
          <DashboardSwitcher current={custom} dashboards={list.data} loading={list.status === 'loading'} />
          <div className="flex items-center gap-4">
            {counters.status === 'loading' && (
              <>
                <span className="skeleton h-7 w-32" />
                <span className="skeleton h-7 w-28" />
              </>
            )}
            {counters.status === 'success' && counters.data.newThreats > 0 && <CounterPill tone="red" to="/detect/threats?status=new">{`${counters.data.newThreats} new threats`}</CounterPill>}
            {counters.status === 'success' && counters.data.newCases > 0 && <CounterPill tone="yellow" to="/respond/cases?kpi=open">{`${counters.data.newCases} new cases`}</CounterPill>}
            <DateRangeFilter value={range} onChange={setRange} />
          </div>
        </div>

        {newTenant && !missing && (
          <NotificationBanner
            tone="info"
            title="Your dashboard fills in as data arrives"
            className="animate-enter -mt-4"
            action={
              <Button size="sm" variant="secondary" onClick={() => navigate(withFlags('/settings/integrations'))}>
                Connect data sources
              </Button>
            }
          >
            Cognna needs about 24 hours of telemetry to show threats, cases and assets. Connect more sources to speed this up.
          </NotificationBanner>
        )}

        {custom?.archived && (
          <NotificationBanner
            tone="warning"
            title="This dashboard is archived"
            className="-mt-4"
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await api.dashboards.archive(custom.id, false)
                  list.refetch()
                  toast({ tone: 'success', title: 'Dashboard restored', body: `${custom.name} is back in your Dashboard switcher.` })
                }}
              >
                Restore
              </Button>
            }
          >
            It’s hidden from the Dashboard switcher. Restore it to use it again.
          </NotificationBanner>
        )}

        {readOnly && (
          <NotificationBanner tone="info" title={`Shared by ${custom!.owner} · read-only`} className="-mt-4">
            Duplicate it to make your own editable copy.
          </NotificationBanner>
        )}

        {missing && (
          <StateMessage
            icon={DashboardSquare01Icon}
            title="This dashboard doesn’t exist"
            body="It may have been deleted or archived by its owner. Open the Default Dashboard or pick another one from the switcher."
            action={<Button onClick={() => navigate(withFlags('/dashboard/cognna'))}>Open Default Dashboard</Button>}
          />
        )}

        {list.status === 'error' && targetId && (
          <StateMessage
            icon={DashboardSquare01Icon}
            tone="error"
            title="Couldn’t load this dashboard"
            body="The dashboards service didn’t respond. Your widgets and settings are safe."
            action={<Button onClick={list.refetch}>Retry</Button>}
          />
        )}

        {waitingForList && (
          <div className="grid grid-cols-3 gap-[30px]" aria-busy aria-label="Loading dashboard">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-[380px] rounded-2xl" />
            ))}
          </div>
        )}

        {!waitingForList &&
          !missing &&
          !(list.status === 'error' && targetId) &&
          (custom && custom.widgets.length === 0 ? (
            <StateMessage
              icon={DashboardSquare01Icon}
              title="No widgets on this dashboard"
              body="Add widgets from the library, or describe what you need and Cognna AI builds it."
              action={!readOnly && <Button onClick={() => navigate(withFlags(`/dashboards/${custom.id}/edit`))}>Edit dashboard</Button>}
            />
          ) : (
            groups.map((g, gi) => (
              <section key={g.id} aria-labelledby={`sec-${g.id}`} className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <h2 id={`sec-${g.id}`} className="text-xl font-bold">
                    {g.title}
                  </h2>
                  <Button variant="secondary" onClick={() => navigate(withFlags(g.to))} rightIcon={<Icon icon={LinkSquare02Icon} size={20} />}>
                    View all
                  </Button>
                </div>
                <div className={cn('grid gap-[30px]', docked ? 'grid-cols-2' : 'grid-cols-3')}>
                  {g.widgets.map((w, i) => (
                    <WidgetCard
                      key={w.uid}
                      uid={w.uid}
                      widget={w.widget}
                      title={w.title}
                      viz={w.viz}
                      range={w.range ?? range}
                      index={gi * 3 + i}
                      onSelectSeverity={widgetCatalog[w.widget].kind === 'severity-stat' ? setThreats : undefined}
                      onViewDetails={() => (widgetCatalog[w.widget].kind === 'severity-stat' ? setThreats('critical') : navigate(withFlags(g.to)))}
                    />
                  ))}
                </div>
              </section>
            ))
          ))}
      </div>

      {threats && <ThreatsListPanel severity={threats} range={range} onClose={closeThreats} />}
      {list.data && dialog.render(list.data, after)}
      <AiLauncher onDockedChange={setDocked} />
    </div>
  )
}
