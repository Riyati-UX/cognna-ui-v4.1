import { Inbox, Lock, SearchX, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui'

/** Figma: "Table Empty State" (2594:10092). Type: No records / No search results / No filter results / Error / No access. */
type Type = 'no-records' | 'no-search-results' | 'no-filter-results' | 'error' | 'no-access'

const copy: Record<Type, { title: string; body: string; Icon: typeof Inbox }> = {
  'no-records': { title: 'Nothing here yet', body: 'Records will show up here as soon as they arrive.', Icon: Inbox },
  'no-search-results': { title: 'No results', body: 'Try a different search term.', Icon: SearchX },
  'no-filter-results': { title: 'No matches for these filters', body: 'Clear or change the filters to see more.', Icon: SearchX },
  error: { title: 'We couldn’t load this data', body: 'Check your connection and try again.', Icon: TriangleAlert },
  'no-access': { title: 'You don’t have access', body: 'Ask an admin to grant you permission.', Icon: Lock },
}

export function TableEmptyState({ type, onAction, actionLabel }: { type: Type; onAction?: () => void; actionLabel?: string }) {
  const { title, body, Icon } = copy[type]
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center" role={type === 'error' ? 'alert' : undefined}>
      <Icon className="size-10 text-fg-muted" strokeWidth={1.5} aria-hidden />
      <p className="text-base font-medium">{title}</p>
      <p className="text-sm text-fg-muted">{body}</p>
      {onAction && <Button variant="secondary" size="sm" onClick={onAction}>{actionLabel ?? 'Try again'}</Button>}
    </div>
  )
}
