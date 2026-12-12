import { ArrowDown01Icon, Rocket01Icon } from '@hugeicons/core-free-icons'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { HuntSummary } from '@/mocks/investigate/hunting'
import { AnchoredMenu } from '@/patterns/users/AnchoredMenu'
import { ContentRow, fmtLong, HuntSeverityBadge, HuntStatusBadge } from './meta'

export type HuntCardAction = 'details' | 'edit' | 'publish' | 'delete'

/**
 * Figma: "Pattern / Investigate / Hunt card" (349:107951). Header on ui/alpha-50: name, Published /
 * Unpublished badge, More (Drop list [5]: More details · Edit · Delete), Start Hunting.
 * Body: ID, Created Time, Created by, Modified time, Severity, Hunt type. Clicking the card opens Hunt details.
 */
export function HuntCard({
  hunt,
  onOpen,
  onAction,
  onStart,
  starting,
  canPublish,
  style,
}: {
  hunt: HuntSummary
  onOpen: () => void
  onAction: (a: HuntCardAction) => void
  onStart: () => void
  starting?: boolean
  /** Super user / MSSP: "Publishing" opens Hunt Status (publish to organizations). */
  canPublish?: boolean
  style?: React.CSSProperties
}) {
  return (
    <article
      style={style}
      className="animate-enter stagger lift flex cursor-pointer flex-col overflow-hidden rounded-[var(--card-radius)] border border-line bg-card transition-colors hover:border-line-strong"
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen()}
      tabIndex={0}
      aria-label={`${hunt.name} — open details`}
    >
      <header className="flex items-center gap-3 border-b border-line bg-alpha-50 px-6 py-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="min-w-0 flex-1 cursor-pointer truncate text-sm font-bold" onClick={onOpen}>
          {hunt.name}
        </h3>
        <HuntStatusBadge status={hunt.status} />
        <AnchoredMenu
          estimatedHeight={canPublish ? 170 : 130}
          trigger={({ open, toggle, anchorRef }) => (
            <button
              ref={anchorRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
              className="flex h-10 items-center gap-2 rounded-md border border-primary pr-3 pl-4 text-sm font-medium hover:bg-control-hover"
            >
              More
              <Icon icon={ArrowDown01Icon} size={20} className={cn('transition-transform', open && 'rotate-180')} />
            </button>
          )}
        >
          {({ close }) => (
            <DropListPanel width={260} label={`Actions for ${hunt.name}`}>
              <DropListItem label="More details" onSelect={() => (close(), onAction('details'))} />
              <DropListItem label="Edit" onSelect={() => (close(), onAction('edit'))} />
              {canPublish && <DropListItem label="Publishing" onSelect={() => (close(), onAction('publish'))} />}
              <DropListItem label="Delete" destructive onSelect={() => (close(), onAction('delete'))} />
            </DropListPanel>
          )}
        </AnchoredMenu>
        <button
          type="button"
          onClick={onStart}
          disabled={starting}
          aria-busy={starting || undefined}
          className="flex h-10 items-center gap-2 rounded-md border border-[var(--cognna-base-white-alpha-10)] pr-4 pl-3 text-sm hover:bg-control-hover disabled:opacity-60"
        >
          <Icon icon={Rocket01Icon} size={20} className={cn(starting && 'animate-pulse')} />
          Start Hunting
        </button>
      </header>
      <dl className="grid grid-cols-2 gap-4 p-6">
        <ContentRow label="ID">{hunt.uuid}</ContentRow>
        <ContentRow label="Created Time">{fmtLong(hunt.createdAt)}</ContentRow>
        <ContentRow label="Created by">
          {hunt.createdBy.name} from {hunt.createdBy.org}
        </ContentRow>
        <ContentRow label="Modified time">{fmtLong(hunt.modifiedAt)}</ContentRow>
        <ContentRow label="Severity">
          <HuntSeverityBadge level={hunt.severity} />
        </ContentRow>
        <ContentRow label="Hunt type">{hunt.huntType}</ContentRow>
      </dl>
    </article>
  )
}

export function HuntCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[var(--card-radius)] border border-line bg-card">
      <div className="flex items-center gap-3 border-b border-line bg-alpha-50 px-6 py-6">
        <div className="skeleton h-4 w-40 rounded-sm" />
        <div className="skeleton ml-auto h-8 w-56 rounded-md" />
      </div>
      <div className="grid grid-cols-2 gap-6 p-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="skeleton h-3 w-20 rounded-sm" />
            <div className="skeleton h-4 w-48 rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  )
}
