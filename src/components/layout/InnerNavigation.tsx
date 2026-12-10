import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Figma: "Inner Navigation" (2894:1328). Icon tone: Default→Muted, Hover→Secondary, Selected→Active (yellow). */
export function InnerNavigation({ items }: { items: { to: string; label: string; Icon: LucideIcon }[] }) {
  return (
    <nav aria-label="Section" className="flex w-64 shrink-0 flex-col gap-1">
      {items.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'group flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium',
              isActive ? 'bg-selected text-fg' : 'text-fg-muted hover:bg-hover-wash hover:text-fg-secondary',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon className="size-5" strokeWidth={1.75} style={{ color: isActive ? 'var(--tone-yellow-solid)' : undefined }} aria-hidden />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
