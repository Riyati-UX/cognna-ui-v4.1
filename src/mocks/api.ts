/**
 * Fake API. Every screen reads data through here, never from mocks/data directly,
 * so swapping to the real backend later only touches this file.
 *
 * Force a UI state from the URL to review every Figma state:
 *   ?state=loading | empty | error      (applies to all requests on the page)
 *   ?delay=1500                          (ms, default 400)
 */
import { auth } from './auth'
import { cases } from './data/cases'
import { kpis } from './data/kpis'
import { organizations } from './data/organizations'
import { users } from './data/users'

export type MockState = 'loading' | 'empty' | 'error' | null

function forcedState(): MockState {
  const s = new URLSearchParams(window.location.search).get('state')
  return s === 'loading' || s === 'empty' || s === 'error' ? s : null
}

function delay(): number {
  const d = Number(new URLSearchParams(window.location.search).get('delay'))
  return Number.isFinite(d) && d > 0 ? d : 400
}

function respond<T>(data: T, emptyValue: T): Promise<T> {
  const state = forcedState()
  return new Promise((resolve, reject) => {
    if (state === 'loading') return // never resolves -> stays in loading
    setTimeout(() => {
      if (state === 'error') reject(new Error('Mock error: the service did not respond.'))
      else resolve(state === 'empty' ? emptyValue : structuredClone(data))
    }, delay())
  })
}

export const api = {
  /** Getting-started flows (sign in, forgot / reset password, activation). See mocks/auth.ts. */
  auth,
  getKpis: () => respond(kpis, []),
  getCases: () => respond(cases, []),
  getUsers: () => respond(users, []),
  getOrganizations: () => respond(organizations, []),
}
