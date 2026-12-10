import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

export type FieldStatus = 'normal' | 'success' | 'error'

const tone: Record<FieldStatus, { icon: typeof AlertCircleIcon; className: string }> = {
  normal: { icon: InformationCircleIcon, className: 'text-fg-muted' },
  success: { icon: CheckmarkCircle02Icon, className: 'text-success' },
  error: { icon: AlertCircleIcon, className: 'text-error' },
}

/**
 * Figma: "Field Help" (248:291181). Hint or validation message under a field.
 * Icon is always on, so status is never colour alone. Errors are announced (aria-live).
 */
export function FieldHelp({
  status = 'normal',
  children,
  id,
  className,
}: {
  status?: FieldStatus
  children: React.ReactNode
  id?: string
  className?: string
}) {
  const t = tone[status]
  return (
    <p
      id={id}
      aria-live={status === 'error' ? 'polite' : undefined}
      className={cn('flex items-start gap-1 text-xs', t.className, className)}
    >
      <Icon icon={t.icon} size={16} className="shrink-0" />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  )
}
