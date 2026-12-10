import { Add01Icon, ArrowDown01Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { cn } from '@/lib/cn'
import type { Organization } from '@/mocks/types'

/**
 * Figma: "Pattern / Organizations / Card" (45:1666).
 * Header (ui/alpha-50): name · Type badge (Outline gray) · client count (MSSP) · Expired (red dot badge).
 * Body: Summary / Content / Key-value (Sector, Tags +N + Add, Added by, Assets).
 * Footer: More ▾ (Row actions: Organization) | View (opens View Organization).
 */
const MAX_TAGS = 1

export function OrganizationCard({
  org,
  onView,
  onAction,
}: {
  org: Organization
  onView?: () => void
  onAction?: (id: string) => void
}) {
  const extra = org.tags.length - MAX_TAGS
  return (
    <article className="flex flex-col overflow-hidden rounded-[var(--card-radius)] border border-line bg-card">
      <header className="flex items-center gap-3 border-b border-line bg-alpha-50 px-6 py-4">
        <h3 className="min-w-0 truncate text-base font-medium" title={org.name}>
          {org.name}
        </h3>
        <span className="flex h-7 shrink-0 items-center rounded-md border border-[var(--tone-gray-border)] px-2 text-sm font-medium text-[var(--tone-gray-fg)]">
          {org.type}
        </span>
        {org.type === 'MSSP' && org.clientCount !== undefined && (
          <span
            className="flex h-6 shrink-0 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-xs font-medium text-[var(--tone-gray-fg)]"
            aria-label={`${org.clientCount} clients`}
          >
            {org.clientCount}
          </span>
        )}
        <span className="flex-1" />
        {org.expired && (
          <span className="flex h-6 shrink-0 items-center gap-1 rounded-md bg-[var(--tone-red-bg)] px-2 text-xs font-medium text-[var(--tone-red-fg)]">
            <span className="size-1.5 rounded-full bg-[var(--tone-red-solid)]" aria-hidden />{' '}
            Expired
          </span>
        )}
      </header>

      <dl className="grid grid-cols-2 gap-6 p-6">
        <div className="flex flex-col gap-1">
          <dt className="text-xs font-medium text-fg-muted">Sector</dt>
          <dd className="text-sm">{org.sector}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs font-medium text-fg-muted">Tags</dt>
          <dd className="flex min-h-7 flex-wrap items-center gap-2">
            {org.tags.slice(0, MAX_TAGS).map((t) => (
              <span
                key={t}
                className="flex h-8 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-sm font-medium"
              >
                {t}
              </span>
            ))}
            {extra > 0 && (
              <span
                className="flex h-8 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-sm font-medium"
                title={org.tags.slice(MAX_TAGS).join(', ')}
              >
                +{extra}
              </span>
            )}
            <button
              type="button"
              className="flex h-8 items-center gap-1 rounded-md bg-[var(--tone-blue-solid)] px-2 text-sm hover:brightness-110"
            >
              <Icon icon={Add01Icon} size={20} /> Add
            </button>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs font-medium text-fg-muted">Added by</dt>
          <dd className="text-sm">{org.addedBy.name}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs font-medium text-fg-muted">Assets</dt>
          <dd className="text-sm">{org.assets}</dd>
        </div>
      </dl>

      <footer className="mt-auto flex border-t border-line">
        <div className="flex flex-1 items-center justify-center py-2">
          <Popover
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                className={cn(
                  'flex h-10 items-center gap-2 rounded-md pr-3 pl-4 text-sm hover:bg-control-hover',
                  open && 'bg-control-hover',
                )}
              >
                More{' '}
                <Icon
                  icon={ArrowDown01Icon}
                  size={20}
                  className={cn('transition-transform', open && 'rotate-180')}
                />
              </button>
            )}
          >
            {({ close }) => (
              <RowActionsMenu
                variant="Organization"
                label={`${org.name} actions`}
                onAction={(id) => {
                  close()
                  onAction?.(id)
                }}
              />
            )}
          </Popover>
        </div>
        <div className="flex flex-1 items-center justify-center border-l border-line py-2">
          <button
            type="button"
            onClick={onView}
            className="flex h-14 items-center gap-3 rounded-lg pr-7 pl-6 text-base font-medium text-link hover:bg-control-hover"
          >
            <Icon icon={ViewIcon} size={24} /> View
          </button>
        </div>
      </footer>
    </article>
  )
}
