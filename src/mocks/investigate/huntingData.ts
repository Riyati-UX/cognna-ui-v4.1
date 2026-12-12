/**
 * Dummy data for Investigate › Hunting / Scheduled Hunting / Hunting details.
 * Shared contract: `Hunt` + `insertHunt()` are imported by the hunt builder (`api.huntBuilder`).
 */

export type HuntStatus = 'Completed' | 'In progress' | 'Scheduled' | 'Draft' | 'Failed' | 'Paused'

export interface Hunt {
  id: string
  name: string
  description: string
  query: string
  status: HuntStatus | string
  /** Human readable recurrence ("Every day at 09:00") — null when the hunt is not scheduled. */
  schedule: string | null
  createdBy: string
  createdAt: string
  lastRun: string | null
  nextRun: string | null
  findings: number
  threats: number
  assets: number
  dataSources: string[]
  tags: string[]
  mitre: string[]
}

export const hunts: Hunt[] = []

let nextId = 101

/** Adds a hunt to the in-memory list (newest first) and returns its new id (HNT-1xx). */
export function insertHunt(h: {
  name: string
  query: string
  description?: string
  schedule?: string | null
  status?: string
}): string {
  while (hunts.some((x) => x.id === `HNT-${nextId}`)) nextId++
  const id = `HNT-${nextId++}`
  const now = new Date().toISOString()
  hunts.unshift({
    id,
    name: h.name,
    description: h.description ?? '',
    query: h.query,
    status: h.status ?? (h.schedule ? 'Scheduled' : 'In progress'),
    schedule: h.schedule ?? null,
    createdBy: 'Ahmed Sami',
    createdAt: now,
    lastRun: h.schedule ? null : now,
    nextRun: h.schedule ? now : null,
    findings: 0,
    threats: 0,
    assets: 0,
    dataSources: [],
    tags: [],
    mitre: [],
  })
  return id
}
