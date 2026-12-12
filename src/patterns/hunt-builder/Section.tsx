import { useId, useState, type ReactNode } from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: "Section" (2918:3156 header + content slot) — the card sections used by the hunt patterns
 * (Hunt Information, Advanced Settings, Hunt name / Description / Rules Summary accordions).
 * surface/card, border/default, radius 12, 57 px header with Body/sm/medium title.
 * `collapsible` adds the chevron; the header becomes the toggle button.
 */
export function Section({
  title,
  children,
  collapsible,
  defaultOpen = true,
  open: controlled,
  onToggle,
  actions,
  className,
  bodyClassName,
}: {
  title: ReactNode
  children?: ReactNode
  collapsible?: boolean
  defaultOpen?: boolean
  open?: boolean
  onToggle?: (open: boolean) => void
  actions?: ReactNode
  className?: string
  bodyClassName?: string
}) {
  const [own, setOwn] = useState(defaultOpen)
  const open = controlled ?? own
  const id = useId()
  const toggle = () => {
    setOwn(!open)
    onToggle?.(!open)
  }
  return (
    <section className={cn('overflow-hidden rounded-lg border border-line bg-card', className)}>
      {collapsible ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={toggle}
          className={cn('flex h-[57px] w-full items-center gap-3 px-4 text-left text-sm font-medium transition-colors hover:bg-hover-wash', open && 'border-b border-line')}
        >
          <span className="flex-1">{title}</span>
          {actions}
          <Icon icon={ArrowDown01Icon} size={20} className={cn('text-fg-secondary transition-transform duration-200', open && 'rotate-180')} />
        </button>
      ) : (
        <header className="flex h-[57px] items-center gap-3 border-b border-line px-4 text-sm font-medium">
          <h2 className="flex-1">{title}</h2>
          {actions}
        </header>
      )}
      {open && children !== undefined && (
        <div id={id} className={cn('animate-fade p-4', bodyClassName)}>
          {children}
        </div>
      )}
    </section>
  )
}

/** Figma: "Accordion / Content Row" — label over value, used in the hunt details grids. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="text-sm text-fg">{children}</dd>
    </div>
  )
}
