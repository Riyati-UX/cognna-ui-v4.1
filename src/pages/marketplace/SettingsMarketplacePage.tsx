import { Route, Routes } from 'react-router-dom'
import { CatalogScreen } from './CatalogScreen'

/**
 * Settings › Subscription › MarketPlace (Figma "[4]. Settings · Subscription · MarketPlace" 246:15770).
 * Same catalog inside SettingsLayout, 3 columns, inline search.
 *   /settings/marketplace               catalog (?category=, ?q=)
 *   /settings/marketplace/offers/:id    offer details modal ("View report" opens /marketplace/offers/:id/report)
 * Flags: ?state=loading|empty|error · ?delay=ms · ?request=error.
 */
export function SettingsMarketplacePage() {
  return (
    <Routes>
      <Route path="*" element={<CatalogScreen base="/settings/marketplace" layout="settings" />} />
    </Routes>
  )
}
