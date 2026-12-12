import { Route, Routes } from 'react-router-dom'
import { ThreatDetectionsPage } from './ThreatDetectionsPage'
import { ThreatPage } from './ThreatPage'

/**
 * Detect › Threat detections.
 *   /detect/threats                      list (+ ?threat=<id> side panel, filters — see ThreatDetectionsPage)
 *   /detect/threats/:id                  threat page · Overview
 *   /detect/threats/:id/alert-details    · Alert Details
 *   /detect/threats/:id/ai-investigation · AI Investigation (start triage / report)
 *   /detect/threats/:id/process-tree     · Process Tree
 */
export function ThreatsRoutes() {
  return (
    <Routes>
      <Route index element={<ThreatDetectionsPage />} />
      <Route path=":id" element={<ThreatPage />} />
      <Route path=":id/:tab" element={<ThreatPage />} />
    </Routes>
  )
}
