import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { FieldHelp, type FieldStatus } from './FieldHelp'

/**
 * Figma: "Text Field" (282:52228) = Field Label + Input Field (248:290670) + Field Help.
 * Size L (48 px input), Stacked layout. Type=Password adds the eye toggle.
 * Status sets the input stroke and the help colour together.
 */
export function TextField({
  label,
  required,
  type = 'text',
  status = 'normal',
  help,
  below,
  className,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label: string
  required?: boolean
  status?: FieldStatus
  /** Field Help text (status-coloured). */
  help?: ReactNode
  /** Extra content under the field, e.g. password rules. */
  below?: ReactNode
}) {
  const id = useId()
  const helpId = `${id}-help`
  const [reveal, setReveal] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <label htmlFor={id} className="flex items-center gap-1 text-sm font-medium">
        <span className="max-w-60 truncate">{label}</span>
        {required && (
          <span aria-hidden className="text-base text-required">
            *
          </span>
        )}
      </label>
      <div
        className={cn(
          'flex h-12 items-center gap-2 rounded-[var(--input-radius)] border bg-alpha-50 px-4 transition-colors',
          'focus-within:outline-2 focus-within:-outline-offset-1',
          status === 'error'
            ? 'border-error-solid focus-within:outline-error-solid'
            : status === 'success'
              ? 'border-success focus-within:outline-success'
              : cn(
                  // Empty = "tone/Surface/B-Linear" (brand-blue gradient stroke ≈ border/brand); Filled = border/strong
                  input.value ? 'border-line-strong' : 'border-line-brand',
                  'hover:border-line-control focus-within:outline-line-focus',
                ),
        )}
      >
        <input
          id={id}
          type={isPassword && reveal ? 'text' : type}
          required={required}
          aria-required={required || undefined}
          aria-invalid={status === 'error' || undefined}
          aria-describedby={help ? helpId : undefined}
          className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? 'Hide password' : 'Show password'}
            aria-pressed={reveal}
            className="grid size-6 place-items-center rounded-sm text-fg-muted hover:text-fg-secondary"
          >
            <Icon icon={reveal ? ViewOffSlashIcon : ViewIcon} size={20} />
          </button>
        )}
      </div>
      {help && (
        <FieldHelp id={helpId} status={status}>
          {help}
        </FieldHelp>
      )}
      {below}
    </div>
  )
}
