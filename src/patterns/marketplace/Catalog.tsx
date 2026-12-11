import { Cancel01Icon, PackageIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tabs } from '@/components/ui/Tabs'
import { cn } from '@/lib/cn'
import { offerCategories, type Offer } from '@/mocks/settings/marketplace'
import { filterOffers, type CatalogCategory } from './offerMeta'
import { OfferCard, OfferCardSkeleton } from './OfferCard'


export type { CatalogCategory }

const tabs = [{ id: 'all' as CatalogCategory, label: 'All' }, ...offerCategories.map((c) => ({ id: c.id as CatalogCategory, label: c.label }))]

/**
 * Figma: "Pattern / Marketplace / Catalog" (242:192292).
 * Toolbar = Tabs Block pill (All + 5 categories) · Search (280, "Search offers by name").
 * Offers grid: 4 columns on the full page (1668), 3 inside Settings (1338), gap 24.
 * States: Default · Category (242:192454) · Search (242:192859) · No results (242:193219)
 * · Loading (242:193591) · Error (242:193949) · Empty (no offers published).
 */
export function Catalog({
  status,
  offers,
  category,
  query,
  onCategory,
  onQuery,
  onOpen,
  onRetry,
  layout = 'page',
  highlightId,
}: {
  status: 'loading' | 'error' | 'success'
  offers?: Offer[]
  category: CatalogCategory
  query: string
  onCategory: (c: CatalogCategory) => void
  onQuery: (q: string) => void
  onOpen: (offer: Offer) => void
  onRetry?: () => void
  layout?: 'page' | 'settings'
  highlightId?: string | null
}) {
  const shown = offers ? filterOffers(offers, category, query) : []
  const cols = layout === 'settings' ? 'grid-cols-3' : 'grid-cols-4'
  const inSettings = layout === 'settings'

  return (
    <div className="flex flex-col gap-6">
      <div className={cn('flex items-center gap-4', !inSettings && 'justify-between')}>
        <Tabs items={tabs} value={category} onChange={onCategory} label="Offer categories" className="[&>button]:text-sm" />
        <label
          className={cn(
            'flex h-10 shrink-0 items-center gap-2 text-fg-muted',
            inSettings ? 'min-w-0 flex-1 px-1' : 'w-[280px] rounded-md border border-line-strong px-3 focus-within:border-line-focus',
          )}
        >
          <Icon icon={Search01Icon} size={20} />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onQuery('')}
            placeholder="Search offers by name"
            aria-label="Search offers by name"
            className="w-full min-w-0 bg-transparent text-sm text-fg outline-none placeholder:text-xs placeholder:text-fg-muted"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => onQuery('')} className="grid size-6 place-items-center rounded-sm text-fg-muted hover:text-fg">
              <Icon icon={Cancel01Icon} size={16} />
            </button>
          )}
        </label>
      </div>

      {status === 'loading' && (
        <div className={cn('grid gap-6', cols)} role="status" aria-label="Loading offers">
          {Array.from({ length: inSettings ? 6 : 8 }, (_, i) => (
            <OfferCardSkeleton key={i} index={i} />
          ))}
        </div>
      )}

      {status === 'error' && (
        <NotificationBanner tone="error" title="Couldn’t load this section" className="animate-fade">
          <p>The request timed out after 30 s. Retry, or check the Data Stream status if it keeps failing.</p>
          {onRetry && (
            <Button size="sm" className="mt-2" onClick={onRetry}>
              Retry
            </Button>
          )}
        </NotificationBanner>
      )}

      {status === 'success' && offers && offers.length === 0 && (
        <StateMessage
          icon={PackageIcon}
          title="No offers yet"
          body="Your MSSP hasn’t published any Marketplace offers. Offers show up here as soon as they’re available."
        />
      )}

      {status === 'success' && offers && offers.length > 0 && shown.length === 0 && (
        <StateMessage
          icon={Search01Icon}
          title={query ? `No offers match “${query.trim()}”` : 'No offers in this category'}
          body={query ? 'Check the spelling, or browse a category.' : 'Browse another category to see more offers.'}
          action={
            query ? (
              <Button variant="secondary" size="sm" leftIcon={<Icon icon={Cancel01Icon} size={16} />} onClick={() => onQuery('')}>
                Clear search
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => onCategory('all')}>
                Show all offers
              </Button>
            )
          }
        />
      )}

      {status === 'success' && shown.length > 0 && (
        <div className={cn('grid gap-6', cols)} aria-live="polite">
          {shown.map((o, i) => (
            <OfferCard key={o.id} offer={o} index={i} onOpen={onOpen} highlight={o.id === highlightId} />
          ))}
        </div>
      )}
    </div>
  )
}
