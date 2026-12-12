import type { ReactNode } from 'react'
import { ArrowLeft02Icon, ArrowRight02Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { Button, type ButtonProps } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/** 56 px action-bar buttons (Body/base, radius 12) — Figma "Default Buttons" size XL. */
export function BarButton({ className, variant = 'secondary', ...p }: ButtonProps) {
  return (
    <Button
      variant={variant}
      {...p}
      className={cn(
        '!h-14 min-w-[96px] !rounded-lg !px-7 !text-base',
        variant === 'secondary' && '!bg-transparent hover:!bg-control-hover',
        className,
      )}
    />
  )
}

export const NextIcon = <Icon icon={ArrowRight02Icon} size={24} />
export const BackIcon = <Icon icon={ArrowLeft02Icon} size={24} />

/**
 * Figma: "Pattern / Investigate / Hunt action bar" (349:111191). Bottom bar of the hunt wizard and
 * detail pages: Cancel on the left (primary outline), Back / Edit / Next / Save / Finish on the right.
 */
export function HuntActionBar({ onCancel, cancelLabel = 'Cancel', children, className }: { onCancel: () => void; cancelLabel?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 rounded-lg border border-line bg-card px-6 py-4', className)}>
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex h-14 items-center gap-3 rounded-lg border border-primary pr-7 pl-6 text-base font-medium transition-colors hover:bg-control-hover"
      >
        <Icon icon={Cancel01Icon} size={24} />
        {cancelLabel}
      </button>
      <div className="flex items-center gap-4">{children}</div>
    </div>
  )
}
