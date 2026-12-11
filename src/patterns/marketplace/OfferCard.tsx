import { CrownIcon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { Offer } from '@/mocks/settings/marketplace'
import { categoryIcon, categoryLabel } from './offerMeta'
import { OfferStatusBadge } from './OfferStatusBadge'

/**
 * Figma: "Pattern / Marketplace / Offer card" (236:38870).
 * Status: Available (Request) · Requested (Request disabled + yellow Requested — waiting for MSSP approval)
 * · Active (View details + green Active) · Completed (View details + Completed).
 * Surface: tone/Surface/Diamond, 1 px brand border, radius 20, padding 20, gap 16.
 * The title (with link-square icon) always opens the offer details.
 */
export function OfferCard({
  offer,
  onOpen,
  index = 0,
  highlight,
}: {
  offer: Offer
  onOpen: (offer: Offer) => void
  index?: number
  /** Briefly emphasise a card that just changed (e.g. after Request). */
  highlight?: boolean
}) {
  const { status } = offer
  const viewable = status === 'active' || status === 'completed'
  return (
    <article
      aria-label={offer.name}
      className={cn(
        'lift animate-enter stagger group flex flex-col gap-4 overflow-hidden rounded-[20px] border bg-cover p-5 hover:border-line-focus',
        highlight ? 'border-[var(--tone-yellow-border)]' : 'border-line-brand',
      )}
      style={{ backgroundImage: 'var(--surface-diamond-card)', ['--i' as string]: Math.min(index, 12) }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-line-brand bg-[var(--cognna-blue-alpha-16)]">
          <Icon icon={categoryIcon[offer.category]} size={24} />
        </span>
        <span className="flex h-8 items-center truncate rounded-md border border-[var(--tone-gray-border)] px-2 text-sm font-medium text-[var(--tone-gray-fg)]">
          {categoryLabel[offer.category]}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        <h3>
          <button
            type="button"
            onClick={() => onOpen(offer)}
            className="flex items-center gap-1.5 rounded-sm text-left text-base font-medium hover:text-[var(--text-link)]"
            aria-label={`${offer.name} — view offer details`}
          >
            {offer.name}
            <Icon icon={LinkSquare02Icon} size={16} className="shrink-0" />
          </button>
        </h3>
        <p className="text-sm text-fg-secondary">{offer.summary}</p>
      </div>

      <div className="flex items-center gap-2">
        {viewable ? (
          <Button onClick={() => onOpen(offer)}>View details</Button>
        ) : (
          <Button
            leftIcon={<Icon icon={CrownIcon} size={20} />}
            disabled={status === 'requested'}
            onClick={() => onOpen(offer)}
            className={cn(status === 'requested' && 'bg-control! text-fg-disabled! opacity-100!')}
            title={status === 'requested' ? 'Waiting for MSSP approval' : undefined}
          >
            Request
          </Button>
        )}
        <OfferStatusBadge status={status} />
      </div>
    </article>
  )
}

/** Loading placeholder with the card's shape (Figma 1.4 shows skeleton bars; card shape keeps the grid stable). */
export function OfferCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div aria-hidden className="flex h-[240px] flex-col gap-4 rounded-[20px] border border-line-brand bg-alpha-50 p-5">
      <div className="flex items-center justify-between">
        <span className="skeleton size-12 rounded-full!" style={{ animationDelay: `${index * 80}ms` }} />
        <span className="skeleton h-3 w-24" />
      </div>
      <span className="skeleton h-3 w-1/2" />
      <span className="skeleton h-3 w-11/12" />
      <span className="skeleton h-3 w-2/3" />
      <span className="mt-auto skeleton h-10 w-28 rounded-md!" />
    </div>
  )
}
