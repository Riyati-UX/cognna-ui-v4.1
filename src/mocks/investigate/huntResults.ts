/**
 * Fake API for Investigate › Hunt results (`api.huntResults`).
 *   ?state=loading|empty|error   every read · ?delay=ms
 *   ?stop=error                  Stop hunt fails
 *   ?download=error              Download Hunt Report fails
 *   ?action=error                Quarantine / Run a command fails
 * Client role (?role=client) only sees its own organization's results.
 */
import { currentRole } from '../session'
import { mutate, respond } from '../respond'
import { huntResults, type HuntResult } from './huntResultsData'

export * from './huntResultsData'

const CLIENT_ORG = 'Nexus Financial'
const visible = () => (currentRole() === 'client' ? huntResults.filter((r) => r.org === CLIENT_ORG) : huntResults)

export const huntResultsApi = {
  list: () => respond<HuntResult[]>(visible(), []),
  get: (id: string) => {
    const r = visible().find((x) => x.id === id)
    if (!r) return Promise.reject(new Error(`Hunt result ${id} doesn’t exist or you don’t have access to it.`))
    return respond<HuntResult | null>(r, null)
  },
  /** Stops a running hunt: unscanned assets are skipped, scanned results are kept. */
  stop: (id: string) =>
    mutate(() => {
      const r = huntResults.find((x) => x.id === id)!
      r.status = 'Cancelled'
      r.endedAt = new Date().toISOString()
      r.assets.forEach((a) => {
        if (a.scan === 'In progress') a.scan = 'N/A'
      })
      return r
    }, 'stop'),
  /** Quarantine / Run a command on the result's matched assets. */
  respondOnAssets: (id: string) => mutate(() => huntResults.find((x) => x.id === id)!.assets.filter((a) => a.scan === 'Match').length, 'action'),
  /** Generates the PDF report (fails with ?download=error). */
  downloadReport: (id: string) => mutate(() => huntResults.find((x) => x.id === id)!.title, 'download', 1600),
}
