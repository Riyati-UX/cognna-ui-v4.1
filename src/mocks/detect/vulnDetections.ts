/**
 * Fake API — Detect › Vulnerability detections.
 *   ?state=loading|empty|error   list + details states
 *   ?export=error                Export fails (error toast)
 */
import { mutate, respond } from '../respond'
import { cveDetections, type CveDetection } from './vulnDetectionsData'

export type { CveDetection, CvePatchStatus } from './vulnDetectionsData'

export const vulnDetectionsApi = {
  list: () => respond<CveDetection[]>(cveDetections, []),
  /** Resolves null when the id is unknown (not-found state). */
  get: (id: string) => respond<CveDetection | null>(cveDetections.find((c) => c.id === id) ?? null, null),
  exportAs: (format: 'PDF' | 'CSV', count: number) => mutate(() => ({ format, count }), 'export'),
}
