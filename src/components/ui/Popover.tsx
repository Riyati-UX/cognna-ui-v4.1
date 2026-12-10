import { useCallback, useRef, useState, type ReactNode } from 'react'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'

/**
 * Anchored overlay (menus, filter panels). DS rule: anchored to its trigger, no scrim,
 * Esc / outside click closes. `trigger` receives open state + toggle.
 */
export function Popover({
  trigger,
  children,
  align = 'start',
  className,
}: {
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode
  children: (p: { close: () => void }) => ReactNode
  align?: 'start' | 'end'
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  const [refs] = useState(() => [ref])
  useDismiss(open, refs, close)
  return (
    <div ref={ref} className={cn('relative', className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div className={cn('absolute top-full z-50 mt-1', align === 'end' ? 'right-0' : 'left-0')}>
          {children({ close })}
        </div>
      )}
    </div>
  )
}
