import { AlertCircleIcon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

type Tone = 'error' | 'success'

const tones: Record<Tone, { icon: typeof AlertCircleIcon; box: string; icon_: string }> = {
  error: { icon: AlertCircleIcon, box: 'bg-error-bg border-error-border', icon_: 'text-error' },
  success: {
    icon: CheckmarkCircle02Icon,
    box: 'bg-success-bg border-success-border',
    icon_: 'text-success',
  },
}

/**
 * Figma: "Notification / Banner" (418:128334), Layout=Inline.
 * Persistent in-page alert: title names the condition, description ≤ 2 sentences.
 * Error → role=alert, others → role=status.
 */
export function NotificationBanner({
  tone,
  title,
  children,
  className,
}: {
  tone: Tone
  title: string
  children?: React.ReactNode
  className?: string
}) {
  const t = tones[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex w-full items-start gap-3 rounded-md border px-4 py-3 text-sm',
        t.box,
        className,
      )}
    >
      <Icon icon={t.icon} size={20} className={cn('shrink-0', t.icon_)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate font-bold">{title}</p>
        {children && <p className="text-fg-secondary">{children}</p>}
      </div>
    </div>
  )
}
