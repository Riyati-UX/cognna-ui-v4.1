import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDismiss } from '@/hooks/useDismiss'

/**
 * Row-actions anchor that renders in a portal (fixed position), so menus on the last table rows
 * aren't clipped by the table's overflow. Opens under the trigger, right-aligned; flips above when
 * there's no room. Esc / outside click / scroll closes and focus returns to the trigger.
 */
export function AnchoredMenu({
  trigger,
  children,
  estimatedHeight = 180,
}: {
  trigger: (p: { open: boolean; toggle: () => void; anchorRef: (el: HTMLButtonElement | null) => void }) => ReactNode
  children: (p: { close: () => void }) => ReactNode
  estimatedHeight?: number
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null)
  const btn = useRef<HTMLButtonElement | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [refs] = useState(() => [btn, panel])
  const close = useCallback(() => {
    setOpen(false)
    btn.current?.focus({ preventScroll: true })
  }, [])
  useDismiss(open, refs, close)
  const setBtn = useCallback((el: HTMLButtonElement | null) => {
    btn.current = el
  }, [])

  useLayoutEffect(() => {
    if (!open || !btn.current) return
    const r = btn.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom > estimatedHeight + 8
    setPos(
      below
        ? { top: r.bottom + 4, right: window.innerWidth - r.right }
        : { bottom: window.innerHeight - r.top + 4, right: window.innerWidth - r.right },
    )
    // Close when the trigger moves (page / table scroll), not on unrelated scroll events.
    const onScroll = () => {
      const n = btn.current?.getBoundingClientRect()
      if (!n || Math.abs(n.top - r.top) > 2 || Math.abs(n.left - r.left) > 2) setOpen(false)
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open, estimatedHeight])

  useLayoutEffect(() => {
    if (open && pos) panel.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [open, pos])

  return (
    <>
      {trigger({ open, toggle: () => setOpen((o) => !o), anchorRef: setBtn })}
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            className="animate-pop fixed z-[55] origin-top-right"
            style={pos}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
              e.preventDefault()
              const items = [...(panel.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
              const i = items.indexOf(document.activeElement as HTMLElement)
              items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
            }}
          >
            {children({ close: () => setOpen(false) })}
          </div>,
          document.body,
        )}
    </>
  )
}
