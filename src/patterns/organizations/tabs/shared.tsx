import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontalIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import type { RowActionsVariant } from '@/patterns/menus/rowActions'

/** Status badge (Outline + Dot) with the DS colour rule. */
const statusTone: Record<string, Tone> = {
  Active: 'green',
  Completed: 'green',
  Protected: 'green',
  Inactive: 'gray',
  Requested: 'yellow',
  Pending: 'yellow',
  Quarantined: 'yellow',
  'New version': 'blue',
}
export function StatusDot({ status }: { status: string }) {
  return (
    <Badge tone={statusTone[status] ?? 'gray'} dot size={28}>
      {status}
    </Badge>
  )
}

/**
 * "⋯" row action button (Figma: 40×40 outline blue, radius 8) + Pattern / Menus / Row actions.
 * The menu is portalled and fixed-positioned so the table's overflow does not clip it; it flips up near
 * the bottom of the viewport, follows scroll, closes on outside click / Esc.
 */
export function RowActions({ variant, label, onAction }: { variant: RowActionsVariant; label: string; onAction: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const close = useCallback(() => setOpen(false), [])
  const [refs] = useState(() => [btn, menu])
  useDismiss(open, refs, close)

  const place = useCallback(() => {
    if (!btn.current) return
    const r = btn.current.getBoundingClientRect()
    const h = menu.current?.offsetHeight ?? 120
    const w = menu.current?.offsetWidth ?? 220
    const below = r.bottom + 4 + h < window.innerHeight
    setPos({ top: below ? r.bottom + 4 : r.top - 4 - h, left: Math.max(8, r.right - w) })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  // Follow the trigger while the page scrolls / resizes (the menu is fixed-positioned).
  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'grid size-10 place-items-center rounded-lg border border-[var(--tone-blue-solid)] text-fg transition-colors hover:bg-control-hover',
          open && 'bg-control-hover',
        )}
      >
        <Icon icon={MoreHorizontalIcon} size={20} />
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            className="animate-pop fixed z-50"
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
          >
            <RowActionsMenu
              variant={variant}
              label={label}
              onAction={(id) => {
                setOpen(false)
                onAction(id)
              }}
            />
          </div>,
          document.body,
        )}
    </>
  )
}

/** Modal footer as in Figma: full-width primary on top, "No, Cancel" below. */
export function StackedFooter({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-col gap-3 [&>button]:w-full">{children}</div>
}

/** Confirm modal (icon tile, title, body, primary + "No, Cancel"). */
export function ConfirmModal({
  title,
  body,
  icon,
  tone = 'default',
  confirmLabel,
  cancelLabel = 'No, Cancel',
  busy,
  onConfirm,
  onClose,
}: {
  title: string
  body: ReactNode
  icon: IconSvgElement
  tone?: 'default' | 'warning' | 'destructive'
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      title={title}
      description={body}
      icon={icon}
      tone={tone}
      busy={busy}
      onClose={onClose}
      footer={
        <StackedFooter>
          <Button variant={tone === 'destructive' ? 'danger' : 'primary'} size="lg" loading={busy} onClick={onConfirm} data-autofocus>
            {confirmLabel}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            {cancelLabel}
          </Button>
        </StackedFooter>
      }
    />
  )
}

