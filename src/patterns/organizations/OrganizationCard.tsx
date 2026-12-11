import type { ReactNode } from 'react'
import { Add01Icon, ArrowDown01Icon, ViewIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { cn } from '@/lib/cn'
import type { Organization } from '@/mocks/types'

/**
 * Figma: "Pattern / Organizations / Card" (45:1666).
 * Header (ui/alpha-50): name · Type badge (Outline gray) · client count (MSSP) · Expired (red dot badge).
 * Body (Super User): Sector, Tags +N + Add, Added by, Assets.
 * Body (MSSP, "MSSP list" 53:25051): Sector(s), MSSP (client orgs), Added by, Agents.
 * Footer: More ▾ (Row actions: Organization) | View (opens View Organization).
 */
const MAX_TAGS = 1

export type OrgCardData = Organization & {
  sectors?: string[]
  agents?: number
  mssp?: { id: string; name: string }
}

export function OrganizationCard({
  org,
  variant = 'super',
  onView,
  onAction,
  tagOptions,
  onTagsChange,
  onCreateTag,
}: {
  org: OrgCardData
  variant?: 'super' | 'mssp'
  onView?: () => void
  onAction?: (id: string) => void
  /** All known tags; enables the "Add" tag menu. */
  tagOptions?: string[]
  onTagsChange?: (tags: string[]) => void
  onCreateTag?: (tag: string) => void
}) {
  const extra = org.tags.length - MAX_TAGS
  const sectorText = (org.sectors ?? [org.sector]).join(', ')
  const field = (label: string, value: ReactNode) => (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-fg-muted">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  )
  return (
    <article className="flex flex-col rounded-[var(--card-radius)] border border-line bg-card">
      <header className="flex items-center gap-3 rounded-t-[var(--card-radius)] border-b border-line bg-alpha-50 px-6 py-4">
        <h3 className="min-w-0 truncate text-base font-medium" title={org.name}>
          {org.name}
        </h3>
        <span className="flex h-7 shrink-0 items-center rounded-md border border-[var(--tone-gray-border)] px-2 text-sm font-medium text-[var(--tone-gray-fg)]">
          {org.type}
        </span>
        {org.type === 'MSSP' && org.clientCount !== undefined && variant === 'super' && (
          <span
            className="flex h-6 shrink-0 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-xs font-medium text-[var(--tone-gray-fg)]"
            aria-label={`${org.clientCount} clients`}
          >
            {org.clientCount}
          </span>
        )}
        <span className="flex-1" />
        {org.expired && variant === 'super' && (
          <span className="flex h-6 shrink-0 items-center gap-1 rounded-md bg-[var(--tone-red-bg)] px-2 text-xs font-medium text-[var(--tone-red-fg)]">
            <span className="size-1.5 rounded-full bg-[var(--tone-red-solid)]" aria-hidden />{' '}
            Expired
          </span>
        )}
      </header>

      {variant === 'mssp' ? (
        <dl className="grid grid-cols-2 gap-6 p-6">
          {field('Sector', sectorText)}
          {org.type === 'Client' && org.mssp ? field('MSSP', org.mssp.name) : <div />}
          {field('Added by', org.addedBy.name)}
          {field('Agents', org.agents ?? '—')}
        </dl>
      ) : (
        <dl className="grid grid-cols-2 gap-6 p-6">
          {field('Sector', org.sector)}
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
              <Popover
                trigger={({ open, toggle }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-label={`Add tags to ${org.name}`}
                    className="flex h-8 items-center gap-1 rounded-md bg-[var(--tone-blue-solid)] px-2 text-sm hover:brightness-110"
                  >
                    <Icon icon={Add01Icon} size={20} /> Add
                  </button>
                )}
              >
                {() =>
                  tagOptions ? (
                    <MultiSelectMenu
                      label="Tags"
                      width={260}
                      options={tagOptions.map((t) => ({ value: t, label: t }))}
                      value={org.tags}
                      onChange={(v) => onTagsChange?.(v)}
                      search="Search ..."
                      creatable
                      onCreate={(t) => {
                        onCreateTag?.(t)
                        onTagsChange?.([...org.tags, t])
                      }}
                    />
                  ) : null
                }
              </Popover>
            </dd>
          </div>
          {field('Added by', org.addedBy.name)}
          {field('Assets', org.assets)}
        </dl>
      )}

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
