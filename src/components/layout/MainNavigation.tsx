import { NavLink } from 'react-router-dom'
import { Bell, Briefcase, LayoutDashboard, Settings, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Figma: "Main navigation" (2898:1461) + "Main nav / Item" + "Main nav / Logo" (2894:4835). */
const items = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/alerts', label: 'Alerts', Icon: ShieldAlert },
  { to: '/cases', label: 'Cases', Icon: Briefcase },
  { to: '/settings', label: 'Settings', Icon: Settings },
]

export function MainNavigation() {
  return (
    <header className="flex h-[var(--layout-header-height)] shrink-0 items-center gap-8 border-b border-line px-[var(--layout-workspace-padding)]">
      {/* TODO: replace with the approved logo asset exported from "Main nav / Logo" (min width 96px). */}
      <span className="w-24 text-lg font-bold tracking-wide">cognna</span>
      <nav aria-label="Main" className="flex items-center gap-1">
        {items.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors',
                isActive ? 'bg-selected text-fg' : 'text-fg-muted hover:bg-hover-wash hover:text-fg-secondary',
              )
            }
          >
            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <button aria-label="Notifications" className="grid size-10 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
          <Bell className="size-5" strokeWidth={1.75} />
        </button>
        <span className="grid size-9 place-items-center rounded-full bg-raised text-xs font-medium" aria-label="Signed in as Sara Al-Qahtani">SA</span>
      </div>
    </header>
  )
}
