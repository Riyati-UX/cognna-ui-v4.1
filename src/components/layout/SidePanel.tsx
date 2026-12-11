import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'

/**
 * Figma: "Side panel" (2922:3846), Side panel = Record overlay — opens from the right edge under
 * the main navigation, over a full-size surface/scrim. Modal: focus moves into the panel,
 * Tab stays inside, Esc / Close / scrim click closes and focus returns to the trigger.
 * Motion: scrim fades, panel slides in from the right.
 */
export function SidePanel({
  title,
  subtitle,
  width = 720,
  onClose,
  children,
  footer,
  busy,
}: {
  title: string
  subtitle?: ReactNode
  width?: number
  onClose: () => void
  children: ReactNode
  /** "Modal / Footer" pinned to the bottom (Cancel / primary action). */
  footer?: ReactNode
  /** While submitting: Esc and the scrim don't close the panel. */
  busy?: boolean
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const busyRef = useRef(busy)
  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button, a, input')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const f = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, textarea, select, [tabindex="0"]')
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus({ preventScroll: true })
    }
  }, [onClose])

  return createPortal(
    <div className="fixed inset-x-0 top-[var(--layout-header-height)] bottom-0 z-50">
      <div className="animate-fade absolute inset-0 bg-scrim" onClick={() => !busy && onClose()} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-slide-in-right absolute top-0 right-0 bottom-0 flex flex-col border-l border-line bg-page shadow-overlay"
        style={{ width }}
      >
        <header className="flex items-start gap-3 px-5 pt-5 pb-4">
          <div className="flex flex-1 flex-col gap-4">
            <h2 id={titleId} className="text-base font-medium underline underline-offset-4">
              {title}
            </h2>
            {subtitle && <div className="text-base font-medium text-link">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="grid size-8 place-items-center rounded-md transition-colors hover:bg-control-hover"
          >
            <Icon icon={Cancel01Icon} size={20} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && (
          <footer className="flex items-center justify-end gap-3 border-t border-line px-5 py-5">{footer}</footer>
        )}
      </div>
    </div>,
    document.body,
  )
}
