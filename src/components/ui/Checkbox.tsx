import { Tick02Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

/** Figma: "Form Control / Checkbox" (248:291277). Box only — the row owns the label. */
export function Checkbox({
  checked,
  size = 'M',
  className,
}: {
  checked: boolean
  size?: 'S' | 'M'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-[var(--checkbox-radius)]',
        size === 'M' ? 'size-5' : 'size-4',
        checked ? 'bg-primary text-fg' : 'border border-line-control bg-control',
        className,
      )}
    >
      {checked && <Icon icon={Tick02Icon} size={size === 'M' ? 16 : 12} strokeWidth={2} />}
    </span>
  )
}
