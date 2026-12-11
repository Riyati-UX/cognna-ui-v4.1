import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Alert02Icon, AlertCircleIcon, Cancel01Icon, CheckmarkCircle02Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { Icon } from './Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: "Toast" (2688:28436) + "Toast / Stack" (2688:38998). Top-right under the main
 * navigation (x 1304, y 88 on the 1728 canvas), 400 wide, glass surface. Success / error / info / warning.
 * Auto-dismisses after 5 s (errors stay until closed), optional action (e.g. Undo).
 * Motion: slides in from the right, stacked newest on top.
 */
type Tone = 'success' | 'error' | 'info' | 'warning'
interface ToastItem {
  id: number
  tone: Tone
  title: string
  body?: string
  action?: { label: string; onClick: () => void }
}

const Ctx = createContext<(t: Omit<ToastItem, 'id'>) => void>(() => {})

export const useToast = () => useContext(Ctx)

const icons = { success: CheckmarkCircle02Icon, error: AlertCircleIcon, info: InformationCircleIcon, warning: Alert02Icon }
const tones = {
  success: 'text-success',
  error: 'text-error',
  info: 'text-[var(--tone-blue-fg)]',
  warning: 'text-[var(--tone-yellow-fg)]',
}

let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), [])
  const push = useCallback(
    (t: Omit<ToastItem, 'id'>) => {
      const id = ++seq
      setItems((xs) => [{ ...t, id }, ...xs].slice(0, 3))
      if (t.tone !== 'error') setTimeout(() => dismiss(id), 5000)
    },
    [dismiss],
  )
  const value = useMemo(() => push, [push])
  return (
    <Ctx.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed top-[88px] right-6 z-[70] flex w-[400px] flex-col gap-2" aria-live="polite">
          {items.map((t) => (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="animate-slide-in-right pointer-events-auto flex items-start gap-3 rounded-lg border border-line-brand bg-alpha-70 px-4 py-3 shadow-popover backdrop-blur-[var(--blur-md)]"
            >
              <Icon icon={icons[t.tone]} size={20} className={cn('mt-0.5 shrink-0', tones[t.tone])} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-medium">{t.title}</p>
                {t.body && <p className="text-xs text-fg-muted">{t.body}</p>}
              </div>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick()
                    dismiss(t.id)
                  }}
                  className="h-8 shrink-0 rounded-md px-2 text-sm font-medium text-link hover:bg-control-hover"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                className="grid size-6 shrink-0 place-items-center rounded-sm text-fg-muted hover:bg-control-hover hover:text-fg"
              >
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </Ctx.Provider>
  )
}
