import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from './Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: "Modal" (2861:477) with "Modal / Header" + "Modal / Footer".
 * Shown over the full page on surface/scrim (DS rule 13). Two layouts:
 *  - Form (500 wide): title + description, content slot, footer actions right-aligned.
 *  - Confirm (400 wide, 47:18080 / 59:39077): icon tile in the feedback tone left of the title,
 *    left-aligned text, close top-right; actions share the width. With a content slot
 *    (e.g. API rotate 141:21560) the actions hug and sit right-aligned.
 * Focus moves into the modal, Tab is trapped, Esc / Cancel / scrim click closes, focus returns.
 */
const toneColor = { default: 'blue', warning: 'yellow', destructive: 'red' } as const

export function Modal({
  title,
  description,
  icon,
  tone = 'default',
  width,
  onClose,
  children,
  footer,
  busy,
  layout = 'start',
}: {
  title: string
  description?: ReactNode
  /** Confirm layout: icon tile left of the title. */
  icon?: IconSvgElement
  tone?: 'default' | 'warning' | 'destructive'
  width?: number
  onClose: () => void
  children?: ReactNode
  footer: ReactNode
  busy?: boolean
  /** Confirm only: 'centered' puts the icon tile above a centred title (Discover › Mark as deleted / Contain). */
  layout?: 'start' | 'centered'
}) {
  const titleId = useId()
  const descId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const confirm = !!icon

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, button:not([aria-label="Close"])')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const f = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]')
      if (!f.length) return
      const a = f[0]
      const z = f[f.length - 1]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center p-6">
      <div className="animate-fade absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={busy ? undefined : onClose} aria-hidden />
      <div
        ref={ref}
        role={tone === 'destructive' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className="animate-pop relative flex max-h-full flex-col overflow-hidden rounded-xl border border-line-brand bg-raised shadow-overlay"
        style={{ width: width ?? (confirm ? 400 : 500) }}
      >
        {confirm ? (
          <header
            className={cn(
              'flex gap-4 px-6 pt-6 pb-2',
              layout === 'centered' ? 'relative flex-col items-center text-center' : 'items-start',
            )}
          >
            <span
              className="grid size-10 shrink-0 place-items-center rounded-lg border"
              style={{
                background: `var(--tone-${toneColor[tone]}-bg)`,
                borderColor: `var(--tone-${toneColor[tone]}-border)`,
                color: `var(--tone-${toneColor[tone]}-fg)`,
              }}
            >
              <Icon icon={icon} size={20} />
            </span>
            <div className={cn('flex min-w-0 flex-1 flex-col gap-1', layout === 'centered' ? 'text-center' : 'text-left')}>
              <h2 id={titleId} className="text-lg font-medium">
                {title}
              </h2>
              {description && (
                <div id={descId} className="text-sm text-fg-muted">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              disabled={busy}
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg disabled:opacity-50',
                layout === 'centered' ? 'absolute top-4 right-4' : '-mt-1 -mr-2',
              )}
            >
              <Icon icon={Cancel01Icon} size={20} />
            </button>
          </header>
        ) : (
          <header className="flex items-start gap-3 border-b border-line px-6 py-5">
            <div className="flex flex-1 flex-col gap-1">
              <h2 id={titleId} className="text-lg font-medium">
                {title}
              </h2>
              {description && (
                <div id={descId} className="text-sm text-fg-muted">
                  {description}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              disabled={busy}
              className="grid size-8 place-items-center rounded-md hover:bg-control-hover disabled:opacity-50"
            >
              <Icon icon={Cancel01Icon} size={20} />
            </button>
          </header>
        )}
        {children && <div className={cn('overflow-y-auto px-6', confirm ? 'pt-4 pb-2' : 'py-6')}>{children}</div>}
        <footer
          className={cn(
            'flex gap-3 px-6 pb-6',
            confirm
              ? children
                ? 'justify-end pt-6'
                : 'pt-6 [&>*]:flex-1'
              : 'justify-end border-t border-line pt-5',
          )}
        >
          {footer}
        </footer>
      </div>
    </div>,
    document.body,
  )
}
