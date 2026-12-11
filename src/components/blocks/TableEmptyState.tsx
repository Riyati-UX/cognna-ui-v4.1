import {
  Alert02Icon,
  InboxIcon,
  LockPasswordIcon,
  SearchRemoveIcon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Button } from '@/components/ui'

/** Figma: "Table Empty State" (2594:10092). Type: No records / No search results / No filter results / Error / No access. */
export type TableEmptyType = 'no-records' | 'no-search-results' | 'no-filter-results' | 'error' | 'no-access'

const copy: Record<TableEmptyType, { title: string; body: string; icon: IconSvgElement }> = {
  'no-records': {
    title: 'Nothing here yet',
    body: 'Records will show up here as soon as they arrive.',
    icon: InboxIcon,
  },
  'no-search-results': {
    title: 'No results',
    body: 'Try a different search term.',
    icon: SearchRemoveIcon,
  },
  'no-filter-results': {
    title: 'No matches for these filters',
    body: 'Clear or change the filters to see more.',
    icon: SearchRemoveIcon,
  },
  error: {
    title: 'We couldn’t load this data',
    body: 'Check your connection and try again.',
    icon: Alert02Icon,
  },
  'no-access': {
    title: 'You don’t have access',
    body: 'Ask an admin to grant you permission.',
    icon: LockPasswordIcon,
  },
}

export function TableEmptyState({
  type,
  onAction,
  actionLabel,
  title: titleOverride,
  body: bodyOverride,
  icon: iconOverride,
}: {
  type: TableEmptyType
  onAction?: () => void
  actionLabel?: string
  /** Screen-specific copy from Figma (e.g. "No users yet"). */
  title?: string
  body?: string
  icon?: IconSvgElement
}) {
  const title = titleOverride ?? copy[type].title
  const body = bodyOverride ?? copy[type].body
  const icon = iconOverride ?? copy[type].icon
  return (
    <div
      className="flex flex-col items-center gap-3 py-16 text-center"
      role={type === 'error' ? 'alert' : undefined}
    >
      <span className="text-fg-muted">
        <Icon icon={icon} size={40} />
      </span>
      <p className="text-base font-medium">{title}</p>
      <p className="text-sm text-fg-muted">{body}</p>
      {onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel ?? 'Try again'}
        </Button>
      )}
    </div>
  )
}
