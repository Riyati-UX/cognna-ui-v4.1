import { NavLink, useLocation } from 'react-router-dom'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: "Inner Navigation" (248:291434) + "Inner Nav / Group" + "Inner Nav / Item".
 * Vertical panel LEFT of content, 300px, surface tone/Surface/Diamond, 1px brand stroke, radius 20.
 * Groups: divider (not on the first) + title (Body/sm/medium, text/secondary) + items (40px, px 24).
 * Icon tone: Default/Hover = muted → secondary, Selected = tone/yellow/solid.
 */
export interface InnerNavItem {
  to: string
  label: string
  icon: IconSvgElement
  badge?: string
}
export interface InnerNavGroup {
  title?: string
  items: InnerNavItem[]
}

export function InnerNavigation({
  groups,
  label = 'Settings',
}: {
  groups: InnerNavGroup[]
  label?: string
}) {
  const { search } = useLocation()
  return (
    <nav
      aria-label={label}
      className="flex w-[var(--inner-nav-width)] shrink-0 flex-col self-start overflow-hidden rounded-2xl border border-line-brand"
      style={{ backgroundImage: 'var(--surface-diamond)', backgroundSize: '100% 100%' }}
    >
      {groups.map((g, gi) => (
        <div key={g.title ?? gi}>
          {gi > 0 && (
            <div
              aria-hidden
              className="mx-6 h-px"
              style={{ backgroundImage: 'var(--menu-separator)' }}
            />
          )}
          <div className="flex flex-col py-4">
            {g.title && (
              <h3 className="flex h-10 items-center truncate px-6 text-sm font-medium text-fg-secondary">
                {g.title}
              </h3>
            )}
            <ul>
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={{ pathname: it.to, search }}
                    className={({ isActive }) =>
                      cn(
                        'group flex h-10 items-center gap-2 px-6 text-sm transition-colors',
                        isActive
                          ? 'bg-selected-wash font-medium text-fg'
                          : 'text-fg-muted hover:bg-hover-wash hover:text-fg-secondary',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            isActive
                              ? 'text-[var(--tone-yellow-solid)]'
                              : 'text-fg-muted group-hover:text-fg-secondary',
                          )}
                        >
                          <Icon icon={it.icon} size={20} />
                        </span>
                        <span className="flex-1 truncate">{it.label}</span>
                        {it.badge && (
                          <span className="rounded-md border border-[var(--tone-cyan-border)] bg-[var(--tone-cyan-bg)] px-2 py-0.5 text-xs font-medium text-[var(--tone-cyan-fg)]">
                            {it.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </nav>
  )
}
