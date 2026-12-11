import type { ReactNode } from 'react'
import { AlertCircleIcon, Alert02Icon, CheckmarkCircle02Icon, InformationCircleIcon, SparklesIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/cn'
import { Icon, type IconSvgElement } from './Icon'

type Tone = 'error' | 'success' | 'warning' | 'info' | 'ai'

const tones: Record<Tone, { icon: IconSvgElement; box: string; icon_: string }> = {
  error: { icon: AlertCircleIcon, box: 'bg-error-bg border-error-border', icon_: 'text-error' },
  success: { icon: CheckmarkCircle02Icon, box: 'bg-success-bg border-success-border', icon_: 'text-success' },
  warning: {
    icon: Alert02Icon,
    box: 'bg-[var(--tone-yellow-bg)] border-[var(--tone-yellow-border)]',
    icon_: 'text-[var(--tone-yellow-fg)]',
  },
  info: {
    icon: InformationCircleIcon,
    box: 'bg-[var(--tone-blue-bg)] border-[var(--tone-blue-border)]',
    icon_: 'text-[var(--tone-blue-fg)]',
  },
  ai: { icon: SparklesIcon, box: 'bg-[var(--ai-bg)] border-[var(--ai-border)]', icon_: 'text-[var(--ai-fg)]' },
}

/**
 * Figma: "Notification / Banner" (418:128334), Layout=Inline.
 * Persistent in-page alert: title names the condition, description ≤ 2 sentences, optional action.
 * Error / warning → role=alert, others → role=status.
 */
export function NotificationBanner({
  tone,
  title,
  children,
  action,
  icon,
  className,
}: {
  tone: Tone
  title: string
  children?: ReactNode
  action?: ReactNode
  icon?: ReactNode
  className?: string
}) {
  const t = tones[tone]
  return (
    <div
      role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
      className={cn('flex w-full items-start gap-3 rounded-md border px-4 py-3 text-sm', t.box, className)}
    >
      {icon ?? <Icon icon={t.icon} size={20} className={cn('shrink-0', t.icon_)} />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-bold">{title}</p>
        {children && <div className="text-fg-secondary">{children}</div>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2 self-center">{action}</div>}
    </div>
  )
}
