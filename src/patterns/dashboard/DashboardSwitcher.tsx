import { ArrowDown01Icon, DashboardSquare01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { useNavigate } from 'react-router-dom'
import { DropListDivider, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import type { CustomDashboard } from '@/mocks/data/dashboard'

function Item({ title, meta, selected, onSelect }: { title: string; meta: string; selected?: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={!!selected}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 py-2 text-left transition-colors hover:bg-control-hover',
        selected && 'bg-selected',
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('truncate text-sm', selected && 'font-medium')}>{title}</span>
        <span className="truncate text-xs text-fg-muted">{meta}</span>
      </span>
      {selected && <Icon icon={Tick02Icon} size={16} />}
    </button>
  )
}

/**
 * Figma: "Dashboard switcher" (Dashboard bar, 227:17702) — Default Dashboard (Cognna · read-only),
 * the user's custom dashboards ("Custom · by you" / shared "by <owner>"), then
 * "Manage custom dashboards · Open AI Custom Dashboards".
 */
export function DashboardSwitcher({
  current,
  dashboards,
  loading,
}: {
  /** null = Cognna Default Dashboard. */
  current: CustomDashboard | null
  dashboards: CustomDashboard[] | undefined
  loading?: boolean
}) {
  const navigate = useNavigate()
  const visible = (dashboards ?? []).filter((d) => !d.archived)
  return (
    <Popover
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
          className={cn('flex h-10 max-w-[320px] items-center gap-2 rounded-md px-4 transition-colors hover:bg-control-hover', open && 'bg-[var(--ui-control)]')}
        >
          <Icon icon={DashboardSquare01Icon} size={20} />
          <span className="truncate text-xs font-medium">{current?.name ?? 'Default Dashboard'}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('shrink-0 transition-transform duration-200', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => {
        const go = (to: string) => {
          close()
          navigate(withFlags(to))
        }
        return (
          <DropListPanel width={260} label="Switch dashboard" className="animate-pop max-h-[420px] origin-top-left overflow-y-auto">
            <Item title="Default Dashboard" meta="Cognna · read-only" selected={!current} onSelect={() => go('/dashboard/cognna')} />
            {loading && (
              <div className="flex flex-col gap-2 px-2 py-2" role="status" aria-label="Loading dashboards">
                <span className="skeleton h-4 w-40" />
                <span className="skeleton h-3 w-24" />
              </div>
            )}
            {visible.map((d) => (
              <Item
                key={d.id}
                title={d.name}
                meta={`Custom · by ${d.owner}${d.isDefault ? ' · default' : ''}`}
                selected={current?.id === d.id}
                onSelect={() => go(`/dashboard/${d.id}`)}
              />
            ))}
            <DropListDivider />
            <Item title="Manage custom dashboards" meta="Open AI Custom Dashboards" onSelect={() => go('/dashboards')} />
          </DropListPanel>
        )
      }}
    </Popover>
  )
}
