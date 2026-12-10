import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

/** Figma: "Page header" (2883:247) + "Page header / Title" (2879:86) + Breadcrumb. */
export interface Crumb { label: string; to?: string }

export function PageHeader({ title, description, breadcrumb, actions }: { title: string; description?: string; breadcrumb?: Crumb[]; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {breadcrumb && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-fg-muted">
          {breadcrumb.map((c, i) => (
            <span key={c.label} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-4" aria-hidden />}
              {c.to ? <Link to={c.to} className="hover:text-fg-secondary">{c.label}</Link> : <span className="text-fg-secondary" aria-current="page">{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-medium">{title}</h1>
          {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-3">{actions}</div>}
      </div>
    </div>
  )
}
