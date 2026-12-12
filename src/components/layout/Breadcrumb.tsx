import { Link } from 'react-router-dom'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'

/**
 * Figma: "Breadcrumb" (248:244065). Last item = current page (not a link, medium, aria-current).
 * >3 levels → First › … › Current (overflow menu is a TODO until a screen needs it).
 */
export interface Crumb {
  label: string
  to?: string
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  const shown = items.length > 5 ? [items[0], { label: '…' }, items[items.length - 1]] : items
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1">
        {shown.map((c, i) => {
          const last = i === shown.length - 1
          return (
            <li key={`${c.label}-${i}`} className="flex items-center gap-1">
              {i > 0 && <Icon icon={ArrowRight01Icon} size={16} className="text-fg-disabled" />}
              {last ? (
                <span
                  aria-current="page"
                  className="max-w-[360px] truncate px-1 text-sm font-medium text-fg"
                >
                  {c.label}
                </span>
              ) : c.to ? (
                <Link
                  to={c.to}
                  className="flex h-6 max-w-[200px] items-center truncate rounded-sm px-1 text-sm text-fg-muted hover:bg-control-hover hover:text-fg"
                >
                  {c.label}
                </Link>
              ) : (
                <span className="max-w-[200px] truncate px-1 text-sm text-fg-muted">{c.label}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
