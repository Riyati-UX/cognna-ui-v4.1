import { Route, Routes } from 'react-router-dom'
import { ScheduledHuntDetailsPage } from './ScheduledHuntDetailsPage'
import { ScheduledHuntsPage } from './ScheduledHuntsPage'

/**
 * Investigate › Scheduled Hunting.
 *   /investigate/scheduled-hunts                         calendar + scheduled list
 *   /investigate/scheduled-hunts/:id[/hosts|/configurations]   view a scheduled hunt (Rules → Hosts → Configurations)
 * Review flags are documented at the top of each page.
 */
export function ScheduledHuntsRoutes() {
  return (
    <Routes>
      <Route index element={<ScheduledHuntsPage />} />
      <Route path=":id/:step?" element={<ScheduledHuntDetailsPage />} />
    </Routes>
  )
}
