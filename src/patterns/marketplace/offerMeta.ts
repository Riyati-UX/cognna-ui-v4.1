import { CrownIcon, DashboardSquare01Icon, FileSecurityIcon, Pulse01Icon, Shield01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@/components/ui/Icon'
import type { Tone } from '@/components/ui/Badge'
import { offerCategories, type Compliance, type Offer, type OfferCategory, type OfferStatus } from '@/mocks/settings/marketplace'

/** Category icon in the Offer card / modal header icon tile. */
export const categoryIcon: Record<OfferCategory, IconSvgElement> = {
  compliance: FileSecurityIcon,
  testing: Pulse01Icon,
  protection: Shield01Icon,
  monitoring: DashboardSquare01Icon,
  advanced: CrownIcon,
}

export const categoryLabel = Object.fromEntries(offerCategories.map((c) => [c.id, c.label])) as Record<OfferCategory, string>

/** Offer status → badge (Figma "Pattern / Marketplace / Offer card": Requested yellow, Active / Completed green). */
export const statusBadge: Record<Exclude<OfferStatus, 'available'>, { tone: Tone; label: string }> = {
  requested: { tone: 'yellow', label: 'Requested' },
  active: { tone: 'green', label: 'Active' },
  completed: { tone: 'green', label: 'Completed' },
}

/** Compliance status → colour (Figma 246:14639: Badge Outline + Dot, size 28). */
export const complianceTone: Record<Compliance, Tone> = {
  compliant: 'green',
  partial: 'yellow',
  non: 'red',
  na: 'gray',
  'not-assessed': 'blue',
}


export type CatalogCategory = 'all' | OfferCategory

/** Filter used by the catalog (category + name search, case-insensitive). */
export function filterOffers(offers: Offer[], category: CatalogCategory, query: string) {
  const q = query.trim().toLowerCase()
  return offers.filter((o) => (category === 'all' || o.category === category) && (!q || o.name.toLowerCase().includes(q)))
}

