import { Route, Routes } from 'react-router-dom'
import { AssetPage } from './AssetPage'
import { AssetsManagementPage } from './AssetsManagementPage'

/**
 * Discover › Assets Management (mounted at discover/assets/*).
 *   /discover/assets                  list + overview; side panel ?asset=<id>&tab=… (flags: see AssetsManagementPage)
 *   /discover/assets/:id              asset page · Asset Details
 *   /discover/assets/:id/insights     · Asset Insights
 *   /discover/assets/:id/coverage     · Security Coverage
 */
export function AssetsRoutes() {
  return (
    <Routes>
      <Route index element={<AssetsManagementPage />} />
      <Route path=":id" element={<AssetPage />} />
      <Route path=":id/insights" element={<AssetPage />} />
      <Route path=":id/coverage" element={<AssetPage />} />
    </Routes>
  )
}
