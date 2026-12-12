/**
 * Fake API — Detect › Custom Detections (rule requests).
 *   ?state=loading|empty|error   list states
 *   ?status=error                status change fails (row reverts + error toast)
 *   ?request=error               "Send request" fails (error banner in the modal)
 */
import { mutate, respond } from '../respond'
import { ruleRequests, type RuleRequest, type RuleRequestStatus } from './customDetectionsData'
import { currentRole, currentUser } from '../session'
import { CLIENT_ORG } from '../respond/casesData'

export type { RuleRequest, RuleRequestStatus } from './customDetectionsData'
export { ruleRequestStatuses } from './customDetectionsData'

const db = { rows: ruleRequests.slice() }
/** ?role=client only sees its own organization's requests. */
const visible = () => (currentRole() === 'client' ? db.rows.filter((r) => r.organization === CLIENT_ORG) : db.rows)

export interface RuleRequestInput {
  name: string
  severity: RuleRequest['severity']
  description: string
  context?: string
}

export const customDetectionsApi = {
  list: () => respond<RuleRequest[]>(visible(), []),
  setStatus: (id: string, status: RuleRequestStatus) =>
    mutate(() => {
      db.rows = db.rows.map((r) => (r.id === id ? { ...r, status } : r))
      return db.rows.find((r) => r.id === id)!
    }, 'status'),
  request: (input: RuleRequestInput) =>
    mutate(() => {
      const max = Math.max(...db.rows.map((r) => Number(r.id)), 23423432)
      const row: RuleRequest = {
        id: String(max + 11),
        name: input.name.trim(),
        severity: input.severity,
        description: input.description.trim(),
        context: input.context?.trim() || undefined,
        createdOn: new Date().toISOString(),
        requestedBy: currentUser.fullName,
        organization: currentRole() === 'client' ? CLIENT_ORG : (db.rows[0]?.organization ?? CLIENT_ORG),
        status: 'Requested',
      }
      db.rows = [row, ...db.rows]
      return row
    }, 'request'),
}
