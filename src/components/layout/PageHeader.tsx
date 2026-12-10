import type { ReactNode } from 'react'
import { Breadcrumb, type Crumb } from './Breadcrumb'

/** Figma: "Page header" (2883:247) + "Page header / Title" (2879:86) + Breadcrumb. */
export type { Crumb }

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
}: {
  title: string
  description?: string
  breadcrumb?: Crumb[]
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      {breadcrumb && <Breadcrumb items={breadcrumb} />}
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
