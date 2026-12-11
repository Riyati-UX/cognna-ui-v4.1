/**
 * Shared mock helpers for the settings areas.
 *   ?state=loading | empty | error   forces every request on the page
 *   ?delay=1500                      network delay (ms, default 400)
 */
export const param = (n: string) => new URLSearchParams(window.location.search).get(n)

export type MockState = 'loading' | 'empty' | 'error' | null
export function forcedState(): MockState {
  const s = param('state')
  return s === 'loading' || s === 'empty' || s === 'error' ? s : null
}
export function delay(): number {
  const d = Number(param('delay'))
  return Number.isFinite(d) && d > 0 ? d : 400
}
export const wait = (ms = delay()) => new Promise((r) => setTimeout(r, ms))

/** Read: honours ?state=loading/empty/error. */
export function respond<T>(data: T, emptyValue: T, ms = delay()): Promise<T> {
  const state = forcedState()
  return new Promise((resolve, reject) => {
    if (state === 'loading') return
    setTimeout(() => {
      if (state === 'error') reject(new Error('The service did not respond. Check your connection and try again.'))
      else resolve(state === 'empty' ? emptyValue : structuredClone(data))
    }, ms)
  })
}

/** Write: fails when the given flag is in the URL, e.g. mutate(fn, 'save') fails on ?save=error. */
export async function mutate<T>(fn: () => T, flag = 'save', ms = 900): Promise<T> {
  await wait(ms)
  if (param(flag) === 'error') throw new Error('Couldn’t save your changes. Check your connection and try again.')
  return structuredClone(fn())
}
