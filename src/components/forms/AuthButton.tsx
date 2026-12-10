import type { ButtonHTMLAttributes } from 'react'
import { Loading03Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Figma: "Default Buttons - Dark Mode" (2531:8778), Size XL (56 px, radius/lg, Body/base/medium).
 * Primary → Disabled (button/secondary/bg-hover + text/disabled) → Loading (spinner, disabled look).
 * variant="link" = the "Back to Sign in" text button.
 */
export function AuthButton({
  variant = 'primary',
  loading,
  disabled,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'link'; loading?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'flex h-14 items-center justify-center gap-3 rounded-lg px-7 text-base font-medium transition-colors',
        variant === 'primary' &&
          'w-full bg-primary text-fg enabled:hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-secondary-hover disabled:text-fg-disabled',
        variant === 'link' && 'text-link underline underline-offset-4 hover:text-fg',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Icon
          icon={Loading03Icon}
          size={24}
          className="animate-spin text-fg-secondary"
          label="Loading"
        />
      ) : (
        children
      )}
    </button>
  )
}

/** "Did you have a problem? Contact with support" line. */
export function SupportLine({
  prompt = 'Did you have a problem?',
  action = 'Contact with support',
}) {
  return (
    <p className="text-center text-sm text-fg-muted">
      {prompt}{' '}
      <a href="mailto:support@cognna.com" className="text-link underline-offset-4 hover:underline">
        {action}
      </a>
    </p>
  )
}
