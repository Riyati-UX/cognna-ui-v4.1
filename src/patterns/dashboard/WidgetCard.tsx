import { useCallback, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Add01Icon,
  DashboardSquareAddIcon,
  Folder01Icon,
  Image01Icon,
  MoreHorizontalIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { ChartCard } from '@/components/charts/ChartCard'
import { DropListDivider, DropListGroupLabel, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { usedSlots } from '@/mocks/dashboards'
import { widgetCatalog, type CustomDashboard, type Viz, type WidgetData, type WidgetId } from '@/mocks/data/dashboard'
import type { DateRange } from '@/mocks/data/home'
import type { Severity } from '@/mocks/types'
import { normalize, WidgetView } from './WidgetView'

function downloadCsv(name: string, data: WidgetData) {
  const rows = normalize(data)
  const csv = ['Name,Value', ...rows.map((r) => `"${r.label.replace(/"/g, '""')}",${r.value}`)].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Shortcut hint on the right of a Drop list item (Figma "Drop list / Item" Trailing=Shortcut). */
const Kbd = ({ children }: { children: string }) => <span className="text-xs text-fg-muted">{children}</span>

/**
 * Figma: "Chart / Card" › More → "Drop list / Panel" (227:18044). View details (Enter),
 * Add to a custom dashboard ›, Export as PNG, Export as CSV ›. Submenus open to the side.
 */
export function WidgetMenu({
  title,
  widget,
  data,
  onViewDetails,
  extra,
}: {
  title: string
  widget: WidgetId
  data?: WidgetData
  onViewDetails?: () => void
  /** Extra items (builder: Widget settings, Remove). */
  extra?: (close: () => void) => ReactNode
}) {
  const toast = useToast()
  const navigate = useNavigate()
  const [sub, setSub] = useState<'add' | 'csv' | null>(null)
  const [list, setList] = useState<CustomDashboard[] | null>(null)
  const [adding, setAdding] = useState<string | null>(null)

  const openAdd = () => {
    setSub((s) => (s === 'add' ? null : 'add'))
    if (!list)
      api.dashboards
        .list()
        .then((l) => setList(l.filter((d) => d.owner === 'you' && !d.archived)))
        .catch(() => setList([]))
  }

  const addTo = async (d: CustomDashboard, close: () => void) => {
    setAdding(d.id)
    try {
      await api.dashboards.save(d.id, { widgets: [...d.widgets, { uid: `${widget}-${Date.now()}`, widget }] })
      toast({ tone: 'success', title: 'Widget added', body: `${title} is now on ${d.name}.` })
      close()
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t add the widget', body: (e as Error).message })
    } finally {
      setAdding(null)
    }
  }

  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-label={`More actions for ${title}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => {
            setSub(null)
            toggle()
          }}
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg',
            open && 'bg-control-hover text-fg',
          )}
        >
          <Icon icon={MoreHorizontalIcon} size={20} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={240} label={`${title} actions`} className="animate-pop origin-top-right">
          {onViewDetails && (
            <DropListItem
              label="View details"
              icon={ViewIcon}
              trailing={<Kbd>Enter</Kbd>}
              onSelect={() => {
                close()
                onViewDetails()
              }}
            />
          )}
          <div className="relative" onMouseLeave={() => sub === 'add' && setSub(null)}>
            <DropListItem label="Add to a custom dashboard" icon={DashboardSquareAddIcon} submenu active={sub === 'add'} onSelect={openAdd} />
            {sub === 'add' && (
              <div className="absolute top-0 right-full pr-1">
                <DropListPanel width={240} label="Add to a custom dashboard" className="animate-pop origin-top-right !bg-raised">
                  <DropListGroupLabel>Your dashboards</DropListGroupLabel>
                  {!list && (
                    <div className="flex flex-col gap-2 p-2" role="status" aria-label="Loading dashboards">
                      <span className="skeleton h-4 w-40" />
                      <span className="skeleton h-4 w-32" />
                    </div>
                  )}
                  {list?.length === 0 && <p className="px-2 py-2 text-xs text-fg-muted">You don’t have custom dashboards yet.</p>}
                  {list?.map((d) => {
                    const has = d.widgets.some((w) => w.widget === widget)
                    return (
                      <DropListItem
                        key={d.id}
                        label={d.name}
                        description={has ? 'Already on this dashboard' : `${d.widgets.length} widgets`}
                        disabled={has || !!adding}
                        trailing={adding === d.id ? <span className="size-3 animate-spin rounded-full border-2 border-fg-muted border-t-transparent" /> : undefined}
                        onSelect={() => addTo(d, close)}
                      />
                    )
                  })}
                  <DropListDivider />
                  <DropListItem
                    label="New custom dashboard"
                    icon={Add01Icon}
                    disabled={!!list && usedSlots(list) >= api.dashboards.limit}
                    description={list && usedSlots(list) >= api.dashboards.limit ? '10 of 10 used' : undefined}
                    onSelect={() => {
                      close()
                      navigate(withFlags(`/dashboards/new?widget=${widget}`, ['state', 'fail']))
                    }}
                  />
                </DropListPanel>
              </div>
            )}
          </div>
          <DropListItem
            label="Export as PNG"
            icon={Image01Icon}
            trailing={<Kbd>Ctrl+C</Kbd>}
            disabled={!data}
            onSelect={() => {
              close()
              toast({ tone: 'info', title: 'Preparing PNG…', body: `${title} will download in a moment.` })
              setTimeout(() => toast({ tone: 'success', title: 'PNG exported', body: `${title}.png is in your downloads.` }), 1400)
            }}
          />
          <div className="relative" onMouseLeave={() => sub === 'csv' && setSub(null)}>
            <DropListItem label="Export as CSV" icon={Folder01Icon} submenu active={sub === 'csv'} disabled={!data} onSelect={() => setSub((s) => (s === 'csv' ? null : 'csv'))} />
            {sub === 'csv' && data && (
              <div className="absolute top-0 right-full pr-1">
                <DropListPanel width={200} label="Export as CSV" className="animate-pop origin-top-right !bg-raised">
                  {['Current date range', 'Visible data only'].map((l) => (
                    <DropListItem
                      key={l}
                      label={l}
                      onSelect={() => {
                        close()
                        downloadCsv(title, data)
                        toast({ tone: 'success', title: 'CSV exported', body: `${title} (${l.toLowerCase()}) is in your downloads.` })
                      }}
                    />
                  ))}
                </DropListPanel>
              </div>
            )}
          </div>
          {extra?.(close)}
        </DropListPanel>
      )}
    </Popover>
  )
}

/**
 * One dashboard widget: Chart / Card + its own data request, so each card loads, fails and
 * retries on its own (Figma "Chart / State"). Used by Home › Dashboard, custom dashboards and
 * the builder canvas.
 */
export function WidgetCard({
  widget,
  range,
  uid,
  title: titleOverride,
  viz,
  index = 0,
  onSelectSeverity,
  onViewDetails,
  menuExtra,
  compact,
  className,
  headerExtra,
}: {
  widget: WidgetId
  range: DateRange
  uid?: string
  title?: string
  viz?: Viz
  index?: number
  onSelectSeverity?: (level: Severity) => void
  onViewDetails?: () => void
  menuExtra?: (close: () => void) => ReactNode
  compact?: boolean
  className?: string
  headerExtra?: ReactNode
}) {
  const meta = widgetCatalog[widget]
  const title = titleOverride || meta.title
  const fetch = useCallback(() => api.getWidget(widget, range, uid), [widget, range, uid])
  const q = useMockQuery(fetch)
  const status = q.status === 'success' ? (q.data ? 'success' : 'empty') : q.status
  return (
    <ChartCard
      title={title}
      subtitle={meta.subtitle}
      info={meta.info}
      status={status}
      onRetry={q.refetch}
      index={index}
      className={cn(compact ? 'min-h-[340px]' : 'min-h-[380px]', className)}
      empty={{ title: 'No data yet', body: 'Data appears here once Cognna receives telemetry for this period.' }}
      menu={
        <div className="flex items-center gap-1">
          {headerExtra}
          <WidgetMenu title={title} widget={widget} data={q.data ?? undefined} onViewDetails={onViewDetails} extra={menuExtra} />
        </div>
      }
    >
      {q.data && <WidgetView data={q.data} title={title} viz={viz} animateKey={`${range}-${viz}`} onSelectSeverity={onSelectSeverity} compact={compact} />}
    </ChartCard>
  )
}
