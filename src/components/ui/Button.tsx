import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loading03Icon } from '@hugeicons/core-free-icons'
import { Icon } from './Icon'
import { cn } from '@/lib/cn'

/** Figma: "Default Buttons - Dark Mode" (2531:8778). One primary per area. */
type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-fg hover:bg-primary-hover',
  secondary: 'bg-control text-fg border border-line-overlay hover:bg-secondary-hover',
  ghost: 'text-fg-secondary hover:bg-control-hover',
  destructive: 'bg-destructive text-error hover:bg-error-bg',
  /** Solid red: the confirm action of a destructive Modal ("Delete dashboard"). */
  danger: 'bg-[var(--tone-red-solid)] text-fg hover:brightness-110',
}
const sizes: Record<Size, string> = {
  sm: 'h-[var(--control-height-sm)] px-3 text-sm gap-1.5',
  md: 'h-[var(--control-height-md)] px-4 text-sm gap-2',
  lg: 'h-[var(--control-height-lg)] px-5 text-base gap-2',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Icon icon={Loading03Icon} size={16} className="animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
}
