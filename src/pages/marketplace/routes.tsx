import { Route, Routes } from 'react-router-dom'
import { CatalogScreen } from './CatalogScreen'
import { OfferReportPage } from './OfferReportPage'
import { RequestEmailPreview } from './RequestEmailPreview'

/**
 * Marketplace — top-level entry from the header cart icon (Figma page 1:15477, section 242:191204).
 *
 *   /marketplace                         catalog (?category=compliance|testing|protection|monitoring|advanced, ?q=assessment)
 *   /marketplace/offers/:id              offer details modal (penetration-testing = available, risk-management = requested,
 *                                        audit = active, vulnerability-assessment / gap-assessment = completed with report)
 *   /marketplace/offers/:id/report       VAPT report (vulnerability-assessment) or Gap Assessment report
 *                                        (gap-assessment; ?tab=gap, ?framework=SAMA%20MVC, ?status=non)
 *   /marketplace/emails                  "New Marketplace Service Request" email preview (light surface)
 *
 * Flags: ?state=loading|empty|error (every request) · ?delay=ms · ?request=error (Request service fails)
 *        · ?export=error (report export fails).
 */
export function MarketplaceRoutes() {
  return (
    <Routes>
      <Route path="offers/:id/report" element={<OfferReportPage />} />
      <Route path="emails" element={<RequestEmailPreview />} />
      {/* Catalog + offers/:id (modal) share one element, see CatalogScreen. */}
      <Route path="*" element={<CatalogScreen base="/marketplace" layout="page" />} />
    </Routes>
  )
}
