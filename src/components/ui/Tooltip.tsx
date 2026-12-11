import { useId, useState, type ReactElement, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Figma: "Tooltip / Label" (2688:40846) and "Tooltip / Rich" (2688:40979).
 * Shows on hover and keyboard focus, hides on Esc / leave. surface/tooltip, radius 8, px 12.
 * The trigger is described by the tooltip (aria-describedby).
 */
export function Tooltip({
  content,
  title,
  children,
  side = 'top',
  className,
}: {
  content: ReactNode
  title?: string
  children: (props: { 'aria-describedby': string }) => ReactElement
  side?: 'top' | 'bottom'
  className?: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      {children({ 'aria-describedby': id })}
      <span
        role="tooltip"
        id={id}
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 w-max max-w-[260px] -translate-x-1/2 rounded-md bg-tooltip px-3 py-2 text-left text-xs text-fg-secondary shadow-tooltip transition-[opacity,transform] duration-150',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          open ? 'translate-y-0 opacity-100' : cn('opacity-0', side === 'top' ? 'translate-y-1' : '-translate-y-1'),
          className,
        )}
      >
        {title && <span className="mb-1 block font-medium text-fg">{title}</span>}
        {content}
      </span>
    </span>
  )
}
