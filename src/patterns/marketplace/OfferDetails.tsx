import type { ReactNode } from 'react'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { Offer } from '@/mocks/settings/marketplace'
import hero from './assets/offer-hero.png'

/**
 * Figma: "Pattern / Marketplace / Offer details" (239:39976) — content of Modal Complex Large (800).
 * Hero image (702:219, radius 12) · Status banner (Requested / Active = Info, Completed = Success)
 * · Overview · What's included (tick-02 list) · Details strip (ui/alpha-50, radius 12, 4 facts).
 * The 4th fact is Pricing while the offer is available, Requested by once it was requested.
 */
export function OfferDetails({ offer, alert }: { offer: Offer; alert?: ReactNode }) {
  const fourth =
    offer.status === 'available' ? { label: 'Pricing', value: offer.pricing } : { label: 'Requested by', value: offer.requestedBy ?? '—' }
  const facts = [...offer.facts.slice(0, 3), fourth]
  return (
    <div className="flex flex-col gap-4">
      <img
        src={hero}
        alt=""
        className="aspect-[702/219] w-full rounded-lg object-cover"
        style={{ objectPosition: 'center 24%' }}
      />
      <div className="flex flex-col gap-6">
        {alert}
        <StatusBanner offer={offer} />
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-medium">Overview</h3>
          <p className="text-sm text-fg-secondary">{offer.overview}</p>
        </section>
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-medium">What’s included</h3>
          <ul className="flex flex-col gap-3">
            {offer.included.map((x) => (
              <li key={x} className="flex items-center gap-2 text-sm text-fg-secondary">
                <Icon icon={Tick02Icon} size={20} className="shrink-0 text-fg" />
                {x}
              </li>
            ))}
          </ul>
        </section>
        <dl className="flex rounded-lg border border-line bg-alpha-50 px-5 py-4">
          {facts.map((f) => (
            <div key={f.label} className="flex min-w-0 flex-1 flex-col gap-1 font-medium">
              <dt className="text-xs text-fg-muted">{f.label}</dt>
              <dd className="animate-fade truncate text-base" key={f.value}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}

function StatusBanner({ offer }: { offer: Offer }) {
  if (offer.status === 'requested')
    return (
      <NotificationBanner tone="info" title={`Request sent on ${offer.requestedOn}`} className="animate-enter">
        Our team will contact you within 2 business days to confirm the scope and schedule.
      </NotificationBanner>
    )
  if (offer.status === 'active')
    return (
      <NotificationBanner tone="info" title={`${offer.name} in progress since ${offer.startedOn}`}>
        {offer.activeNote ?? 'Our team is working on this service. We’ll notify you when it’s complete.'}
      </NotificationBanner>
    )
  if (offer.status === 'completed')
    return (
      <NotificationBanner tone="success" title={`Completed on ${offer.completedOn}`}>
        {offer.report
          ? 'Your report is ready. Open it to review findings and export a copy.'
          : 'The final summary was shared with your team by email.'}
      </NotificationBanner>
    )
  return null
}
