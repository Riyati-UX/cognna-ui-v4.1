/**
 * Fake API for Discover › Data Stream — `api.dataStream`.
 *   ?state=loading|empty|error   overview + stream list states (respond.ts)
 *   ?check=error                 Check Connection always reports "still failing"
 *                                (otherwise configuration errors keep failing, internal issues recover)
 *   ?tags=error                  saving tags fails
 *   ?views=error                 saving / renaming a view fails
 */
import { mutate, param, respond, wait } from '../respond'
import {
  seedStreams,
  seedViews,
  streamColumns,
  streamKpis,
  streamTagPool,
  type SavedView,
  type StreamKpi,
  type StreamRow,
} from './dataStreamData'

export type { SavedView, StreamIssue, StreamKpi, StreamRow, StreamStatus } from './dataStreamData'
export { streamColumns }

let streams: StreamRow[] = structuredClone(seedStreams)
let views: SavedView[] = structuredClone(seedViews)

export const dataStreamApi = {
  // Empty state: no sources connected → zeroed KPIs (consistent with the empty table).
  overview: () =>
    respond<StreamKpi[]>(
      streamKpis,
      streamKpis.map((k) => ({ ...k, value: k.id === 'ingested' ? '0 GB' : '0', delta: 0, trend: k.trend.map(() => 0) })),
    ),
  list: () => respond<StreamRow[]>(streams, []),
  tagPool: () => streamTagPool,
  setTags: (id: string, tags: string[]) =>
    mutate(() => {
      streams = streams.map((s) => (s.id === id ? { ...s, tags } : s))
    }, 'tags'),
  /** Re-test a failing source. Resolves with the updated row, rejects when it is still failing. */
  checkConnection: async (id: string) => {
    await wait(2200)
    const row = streams.find((s) => s.id === id)!
    if (param('check') === 'error' || row.issue === 'configuration') {
      throw new Error(`Check the ${row.dataSource} role permissions, then try again.`)
    }
    streams = streams.map((s) => (s.id === id ? { ...s, status: 'Connected', issue: undefined } : s))
    return structuredClone(streams.find((s) => s.id === id)!)
  },
  views: () => structuredClone(views),
  saveView: (view: SavedView) =>
    mutate(() => {
      views = views.some((v) => v.id === view.id) ? views.map((v) => (v.id === view.id ? view : v)) : [...views, view]
      return views
    }, 'views'),
}
