/**
 * Investigate › Log Discovery. Mounted at /investigate/log-discovery/*.
 * (The Figma page "Investigate - Log Discovery" 1:15507 is empty — built from the platform patterns.)
 *
 * Routes
 *   /investigate/log-discovery              query bar, event timeline, fields sidebar, results table
 *
 * URL flags (the query lives in the URL so searches are shareable)
 *   ?q=event.code:4625                      query (Lucene-like: field:value, "quotes", *, AND / OR / NOT)
 *   ?range=15m|1h|24h|7d|30d                time range (default Last 24 hours)
 *   ?event=evt-00001                        opens the event side panel
 *   ?modal=save                             Save query modal (needs a query) · ?save=error save / delete fails
 *   ?state=loading|empty|error              loading skeletons · no logs in range · search error · ?delay=ms
 *   invalid query example: ?q=host.name:"WIN   → inline validation error, nothing runs
 *   no results example:    ?q=host.name:NOPE
 */
import { Route, Routes } from 'react-router-dom'
import { LogDiscoveryPage } from './LogDiscoveryPage'

export function LogDiscoveryRoutes() {
  return (
    <Routes>
      <Route index element={<LogDiscoveryPage />} />
      <Route path="*" element={<LogDiscoveryPage />} />
    </Routes>
  )
}
