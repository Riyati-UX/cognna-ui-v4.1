/**
 * Investigate › Hunt results. Mounted at /investigate/hunt-results/*.
 *
 * Routes
 *   /investigate/hunt-results            list [1] (Figma 1:15508)
 *   /investigate/hunt-results/:id        details by status (Figma 1:15509):
 *       HR-205 Finished with error(s) [1] · HR-206 Finished [2] · HR-203 Failed [3]
 *       HR-202 In progress (3/10) [4] · HR-201 Canceled [5]
 *   /investigate/hunt-results/:id/:rule  rule type tab (filename | dns | sigma | yara | hash)
 *
 * URL flags
 *   ?state=loading|empty|error   list states [1.2] [1.3] [1.7], details loading [1.1] · ?delay=ms
 *   ?range=7d|30d|60d|90d         date range [3.2] (default Last 7 days)
 *   ?hunt=HNT-101                 one hunt's runs: "Hunt title" filter chip (removable), default range Last 90 days
 *   ?f_status=Finished&f_severity=High&f_type=Custom%20hunt&f_org=Najd%20Energy   filtered [1.5]
 *   ?modal=stop&id=HR-202         Stop hunt confirm [2.2] (submitting [2.3] → toast [2.4]); ?stop=error fails
 *   ?modal=add-to-case|quarantine|command&id=HR-206   row actions from ⋯ More [2]
 *   ?download=error               Download report fails ([6.2]); otherwise [6] → [6.1]
 *   ?action=error                 Quarantine / Run a command fails
 *   ?detection=HR-206-D01         (details) opens the hit detection panel
 *   ?role=client                  client sees its own organization's results only
 */
import { Route, Routes } from 'react-router-dom'
import { HuntResultDetailsPage } from './HuntResultDetailsPage'
import { HuntResultsListPage } from './HuntResultsListPage'

export function HuntResultsRoutes() {
  return (
    <Routes>
      <Route index element={<HuntResultsListPage />} />
      <Route path=":id" element={<HuntResultDetailsPage />} />
      <Route path=":id/:rule" element={<HuntResultDetailsPage />} />
    </Routes>
  )
}
