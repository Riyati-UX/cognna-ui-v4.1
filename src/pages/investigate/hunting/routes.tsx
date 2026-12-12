import { Route, Routes } from 'react-router-dom'
import { HuntBuilderRoutes } from './builder/routes'
import { HuntingListPage } from './HuntingListPage'
import { HuntDetailsPage } from './HuntDetailsPage'

/**
 * Investigate › Hunting.
 *   /investigate/hunting            list (All / Cognna / My Hunts) + Hunt details side panel (?panel=HNT-101)
 *   /investigate/hunting/:id        Hunting details (edit info + rules, delete, start)
 *   /investigate/hunting/new/*      hunt builder (another area)
 * Review flags are documented at the top of HuntingListPage and HuntDetailsPage.
 */
export function HuntingRoutes() {
  return (
    <Routes>
      <Route path="new/*" element={<HuntBuilderRoutes />} />
      <Route index element={<HuntingListPage />} />
      <Route path=":id" element={<HuntDetailsPage />} />
    </Routes>
  )
}
