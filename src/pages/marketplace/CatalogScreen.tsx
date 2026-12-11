import { useCallback, useEffect, useState } from 'react'
import { useMatch, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Offer } from '@/mocks/settings/marketplace'
import { Catalog, type CatalogCategory } from '@/patterns/marketplace/Catalog'
import { OfferDetailsModal } from '@/patterns/marketplace/OfferDetailsModal'

const categories: CatalogCategory[] = ['all', 'compliance', 'testing', 'protection', 'monitoring', 'advanced']
const listOffers = () => api.marketplace.listOffers()

/**
 * Figma: "[1]. Marketplace · All offers" (242:191743) and "[4]. Settings · Subscription · MarketPlace" (246:15770).
 * Same catalog in both entries; `base` is where it is mounted. The offer details modal is a route
 * (`<base>/offers/:id`) so every modal state has a link.
 */
export function CatalogScreen({ base, layout }: { base: string; layout: 'page' | 'settings' }) {
  // One route for catalog + modal so opening / closing the modal never remounts the catalog.
  const id = useMatch(`${base}/offers/:id`)?.params.id
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const { status, data, refetch } = useMockQuery(listOffers)
  const [patched, setPatched] = useState<Record<string, Offer>>({})
  const [highlight, setHighlight] = useState<string | null>(null)

  const cat = params.get('category') as CatalogCategory | null
  const category: CatalogCategory = cat && categories.includes(cat) ? cat : 'all'
  const query = params.get('q') ?? ''

  const setParam = (k: string, v: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v) n.set(k, v)
        else n.delete(k)
        return n
      },
      { replace: true },
    )

  const offers = data?.map((o) => patched[o.id] ?? o)
  const open = id ? offers?.find((o) => o.id === id) : undefined

  // Unknown offer in the URL → back to the catalog.
  useEffect(() => {
    if (id && status === 'success' && !open) {
      toast({ tone: 'warning', title: 'Offer not found', body: 'It may have been removed from the Marketplace.' })
      navigate(withFlags(base), { replace: true })
    }
  }, [id, status, open, base, navigate, toast])

  useEffect(() => {
    if (!highlight) return
    const t = setTimeout(() => setHighlight(null), 2400)
    return () => clearTimeout(t)
  }, [highlight])

  const close = useCallback(() => navigate(withFlags(base)), [navigate, base])

  const request = async (offer: Offer) => {
    const updated = await api.marketplace.requestOffer(offer.id)
    setPatched((p) => ({ ...p, [updated.id]: updated }))
    setHighlight(updated.id)
    close()
    toast({ tone: 'success', title: 'Request sent', body: `We’ll contact you within 2 business days about ${offer.name}.` })
  }

  return (
    <>
      <PageHeader
        title="Marketplace offers"
        description="Extend your security with integrations, modules and services. Requests are approved by your MSSP."
        breadcrumb={layout === 'page' ? [{ label: 'Home', to: withFlags('/') }, { label: 'MarketPlace' }] : undefined}
      />
      <Catalog
        layout={layout}
        status={status}
        offers={offers}
        category={category}
        query={query}
        onCategory={(c) => setParam('category', c === 'all' ? null : c)}
        onQuery={(q) => setParam('q', q || null)}
        onOpen={(o) => navigate(withFlags(`${base}/offers/${o.id}`))}
        onRetry={refetch}
        highlightId={highlight}
      />
      {open && (
        <OfferDetailsModal
          key={open.id}
          offer={open}
          onClose={close}
          onRequest={request}
          onViewReport={(o) => navigate(withFlags(`/marketplace/offers/${o.id}/report`))}
        />
      )}
    </>
  )
}
