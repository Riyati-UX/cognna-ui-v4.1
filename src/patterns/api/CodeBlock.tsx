import { useState, type ReactNode } from 'react'
import { Copy01Icon, SourceCodeIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/** Read-only code / secret box with a Copy action (copy-once key, cURL, Quick start). */
export function CodeBlock({
  label,
  value,
  display,
  onCopied,
  className,
  header,
  footer,
}: {
  label?: string
  value: string
  /** What's shown when it differs from what's copied (e.g. a truncated key). */
  display?: ReactNode
  onCopied?: () => void
  className?: string
  /** Replaces the label row (e.g. language tabs). */
  header?: ReactNode
  footer?: ReactNode
}) {
  const [done, setDone] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(value).catch(() => {})
    setDone(true)
    onCopied?.()
    setTimeout(() => setDone(false), 1500)
  }
  return (
    <div className={cn('overflow-hidden rounded-lg border border-line bg-inset', className)}>
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        {header ?? (
          <span className="flex flex-1 items-center gap-2 text-xs text-fg-secondary">
            <Icon icon={SourceCodeIcon} size={16} />
            {label}
          </span>
        )}
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label ?? 'code'}`}
          className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-muted transition-colors hover:bg-control-hover hover:text-fg"
        >
          {done ? 'Copied' : 'Copy'}
          <Icon icon={done ? Tick02Icon : Copy01Icon} size={16} className={done ? 'text-success' : undefined} />
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-3 text-xs leading-5 whitespace-pre-wrap break-all text-fg">{display ?? value}</pre>
      {footer && <div className="border-t border-line px-4 py-3 text-sm text-fg-secondary">{footer}</div>}
    </div>
  )
}
