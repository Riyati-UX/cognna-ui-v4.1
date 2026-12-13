import type { ReactNode } from 'react'
import { ArrowRight01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/cn'
import { Checkbox } from './Checkbox'
import { Icon, type IconSvgElement } from './Icon'

/**
 * Drop list family from Cognna DS v4:
 *  - "Overlay / Surface" (41:4834): glass ui/alpha-70 + backdrop blur, 1px border-brand, radius 8, shadow.
 *  - "Drop list / Item" (248:291314), "/ Group label" (16:2052), "/ Search" (265:46832),
 *    "/ Divider" (46:4732), "/ Footer" (418:65337).
 */
export function DropListPanel({
  width,
  className,
  children,
  role = 'menu',
  label,
}: {
  width?: number
  className?: string
  children: ReactNode
  role?: 'menu' | 'listbox' | 'dialog'
  label?: string
}) {
  return (
    <div
      role={role}
      aria-label={label}
      style={{ width }}
      className={cn(
        'relative flex flex-col rounded-[var(--popover-radius)] border border-line-brand bg-alpha-70 p-1 shadow-overlay backdrop-blur-[calc(var(--blur-2xl)/2)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export interface DropListItemProps {
  label: string
  description?: string
  icon?: IconSvgElement
  selection?: 'none' | 'checkbox'
  checked?: boolean
  destructive?: boolean
  submenu?: boolean
  active?: boolean // submenu open / keyboard highlight
  disabled?: boolean
  onSelect?: () => void
  trailing?: ReactNode
}

export function DropListItem({
  label,
  description,
  icon,
  selection = 'none',
  checked = false,
  destructive,
  submenu,
  active,
  disabled,
  onSelect,
  trailing,
}: DropListItemProps) {
  const role = selection === 'checkbox' ? 'menuitemcheckbox' : 'menuitem'
  return (
    <button
      type="button"
      role={role}
      aria-checked={selection === 'checkbox' ? checked : undefined}
      aria-haspopup={submenu ? 'menu' : undefined}
      aria-expanded={submenu ? !!active : undefined}
      aria-disabled={disabled || undefined}
      aria-current={active && !submenu ? 'page' : undefined}
      onClick={disabled ? undefined : onSelect}
      className={cn(
        'flex min-h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-[var(--dropdown-menu-item-px)] py-2 text-left text-sm',
        'outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
        disabled
          ? 'cursor-not-allowed text-fg-disabled'
          : destructive
            ? 'text-destructive-fg hover:bg-error-bg'
            : 'text-fg hover:bg-control-hover',
        active && 'bg-control-hover',
      )}
    >
      {selection === 'checkbox' && <Checkbox checked={checked} />}
      {icon && <Icon icon={icon} size={16} />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn('truncate', checked && 'font-medium')}>{label}</span>
        {description && <span className="truncate text-xs text-fg-muted">{description}</span>}
      </span>
      {trailing}
      {submenu && <Icon icon={ArrowRight01Icon} size={16} className="text-fg-muted" />}
    </button>
  )
}

export function DropListGroupLabel({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <div className="flex items-center gap-2 px-[var(--dropdown-menu-label-px)] pt-2 pb-1 text-xs">
      <span className="flex-1 truncate font-medium text-fg-muted">{children}</span>
      {count !== undefined && <span className="text-fg-muted">{count}</span>}
    </div>
  )
}

export function DropListSearch({
  value,
  onChange,
  placeholder = 'Search',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="p-1">
      <label className="flex h-8 items-center gap-2 rounded-[var(--input-radius)] px-[var(--input-px)] text-fg-muted focus-within:ring-2 focus-within:ring-line-focus">
        <Icon icon={Search01Icon} size={16} />
        <input
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted"
        />
      </label>
    </div>
  )
}

export function DropListDivider() {
  return (
    <div role="separator" className="py-1">
      <div className="h-px w-full" style={{ backgroundImage: 'var(--menu-separator)' }} />
    </div>
  )
}

/** Sticky footer: Clear / Apply (batch filters) or a single Reset. */
export function DropListFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-2 border-t border-primary px-2 pt-2 pb-1">
      {children}
    </div>
  )
}

export function DropListFooterButton({
  variant,
  children,
  onClick,
}: {
  variant: 'primary' | 'secondary' | 'reset'
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-10 flex-1 rounded-md px-4 text-sm font-medium transition-colors',
        variant === 'primary' && 'bg-primary text-fg hover:bg-primary-hover',
        variant === 'secondary' && 'text-fg hover:bg-control-hover',
        variant === 'reset' && 'text-[var(--severity-critical-solid)] hover:bg-error-bg',
      )}
    >
      {children}
    </button>
  )
}
