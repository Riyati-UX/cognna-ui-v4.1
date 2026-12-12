import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDismiss } from '@/hooks/useDismiss'

/**
 * Figma: "Drop list / Panel" anchor (Overlay / Surface, no scrim). Renders in a portal with fixed
 * position so it isn't clipped by table / modal overflow and sits above modals (z 65). Opens under the
 * trigger (start or end aligned, optionally matching its width); flips above when there's no room.
 * Esc / outside click / trigger scroll closes; focus returns to the trigger.
 */
export function FloatingMenu({
  trigger,
  children,
  align = 'end',
  matchWidth,
  estimatedHeight = 260,
  onOpenChange,
}: {
  trigger: (p: { open: boolean; toggle: () => void; ref: (el: HTMLElement | null) => void }) => ReactNode
  children: (p: { close: () => void; width: number }) => ReactNode
  align?: 'start' | 'end'
  matchWidth?: boolean
  estimatedHeight?: number
  onOpenChange?: (o: boolean) => void
}) {
  const [open, setOpenRaw] = useState(false)
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left?: number; right?: number; width: number } | null>(null)
  const btn = useRef<HTMLElement | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [refs] = useState(() => [btn, panel])
  const setOpen = useCallback(
    (o: boolean) => {
      setOpenRaw(o)
      onOpenChange?.(o)
    },
    [onOpenChange],
  )
  const close = useCallback(() => {
    setOpen(false)
    btn.current?.focus({ preventScroll: true })
  }, [setOpen])
  useDismiss(open, refs, close)
  const setBtn = useCallback((el: HTMLElement | null) => {
    btn.current = el
  }, [])

  useLayoutEffect(() => {
    if (!open || !btn.current) return
    const r = btn.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom > estimatedHeight + 8 || r.top < estimatedHeight
    const x = align === 'end' ? { right: window.innerWidth - r.right } : { left: r.left }
    setPos(below ? { top: r.bottom + 4, ...x, width: r.width } : { bottom: window.innerHeight - r.top + 4, ...x, width: r.width })
    const onScroll = (e: Event) => {
      if (panel.current?.contains(e.target as Node)) return
      const n = btn.current?.getBoundingClientRect()
      if (!n || Math.abs(n.top - r.top) > 2 || Math.abs(n.left - r.left) > 2) setOpen(false)
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open, estimatedHeight, align, setOpen])

  useLayoutEffect(() => {
    if (!open || !pos) return
    const p = panel.current
    if (p && !p.contains(document.activeElement)) p.querySelector<HTMLElement>('input, [role="menuitem"], [role="option"], [role="menuitemcheckbox"], button')?.focus({ preventScroll: true })
  }, [open, pos])

  return (
    <>
      {trigger({ open, toggle: () => setOpen(!open), ref: setBtn })}
      {open &&
        pos &&
        createPortal(
          <div
            ref={panel}
            className={align === 'end' ? 'animate-pop fixed z-[65] origin-top-right [animation-fill-mode:backwards]' : 'animate-pop fixed z-[65] origin-top-left [animation-fill-mode:backwards]'}
            style={{ top: pos.top, bottom: pos.bottom, left: pos.left, right: pos.right, width: matchWidth ? pos.width : undefined }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
              const items = [...(panel.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="option"], [role="menuitemcheckbox"]') ?? [])]
              if (!items.length) return
              e.preventDefault()
              const i = items.indexOf(document.activeElement as HTMLElement)
              items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
            }}
          >
            {children({ close, width: pos.width })}
          </div>,
          document.body,
        )}
    </>
  )
}
