import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { Offer } from '@/mocks/settings/marketplace'
import { categoryIcon } from './offerMeta'
import { OfferDetails } from './OfferDetails'
import { OfferStatusBadge } from './OfferStatusBadge'

/**
 * Figma: "Modal" Complex · Large 800 (442:217691) holding "Pattern / Marketplace / Offer details".
 * Frames: Available 245:3907 (Cancel · Request service) · Submitting 245:5093 (both disabled, spinner)
 * · Requested 245:7208 (Close · Requested disabled) · Active 246:7080 (Close)
 * · Completed 246:8416 / 246:12108 (Close · View report).
 * Header for Active / Completed adds the category icon tile, "Powered by …" and the status badge.
 */
export function OfferDetailsModal({
  offer,
  onClose,
  onRequest,
  onViewReport,
}: {
  offer: Offer
  onClose: () => void
  /** Resolves when the request is stored; rejects on failure (?request=error). */
  onRequest: (offer: Offer) => Promise<void>
  onViewReport: (offer: Offer) => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const { status } = offer
  const engaged = status === 'active' || status === 'completed'

  const submit = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await onRequest(offer)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  const footer =
    status === 'available' ? (
      <>
        <Button variant="secondary" size="lg" onClick={onClose} disabled={busy} className="min-w-24">
          Cancel
        </Button>
        <Button size="lg" onClick={submit} loading={busy} className="min-w-40" aria-label={busy ? 'Sending request' : undefined}>
          {busy ? null : failed ? 'Try again' : 'Request service'}
        </Button>
      </>
    ) : status === 'requested' ? (
      <>
        <Button variant="secondary" size="lg" onClick={onClose} className="min-w-24">
          Close
        </Button>
        <Button size="lg" disabled className="min-w-34 bg-control! text-fg-disabled! opacity-100!">
          Requested
        </Button>
      </>
    ) : status === 'completed' && offer.report ? (
      <>
        <Button variant="secondary" size="lg" onClick={onClose} className="min-w-24">
          Close
        </Button>
        <Button size="lg" onClick={() => onViewReport(offer)}>
          View report
        </Button>
      </>
    ) : (
      <Button size="lg" onClick={onClose} className="min-w-24">
        Close
      </Button>
    )

  return (
    <Modal
      title={offer.name}
      width={800}
      busy={busy}
      onClose={onClose}
      description={
        engaged ? (
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Icon icon={categoryIcon[offer.category]} size={16} />
              Powered by {offer.provider}
            </span>
            <OfferStatusBadge status={status} outline />
          </span>
        ) : undefined
      }
      footer={footer}
    >
      <OfferDetails
        offer={offer}
        alert={
          failed ? (
            <NotificationBanner tone="error" title="Couldn’t send your request" className="animate-pop">
              The Marketplace service didn’t respond, so nothing was sent. Check your connection and try again.
            </NotificationBanner>
          ) : undefined
        }
      />
    </Modal>
  )
}
