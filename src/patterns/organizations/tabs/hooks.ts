import { useCallback, useState, type SetStateAction } from 'react'
import { useMockQuery } from '@/hooks/useMockQuery'

/**
 * Helpers shared by the View Organization tabs.
 * `useRows` = useMockQuery + a local copy of the rows so mutations show at once (optimistic);
 * a refetch (new data) replaces the local copy.
 */
export function useRows<T>(fn: () => Promise<T[]>) {
  const q = useMockQuery(fn)
  const [local, setLocal] = useState<{ src: T[] | undefined; rows: T[] } | null>(null)
  const data = q.status === 'success' ? q.data : undefined
  const rows = data && (local && local.src === data ? local.rows : data)
  const setRows = useCallback(
    (v: SetStateAction<T[] | undefined>) =>
      setLocal((prev) => {
        const cur = prev && prev.src === data ? prev.rows : data
        const next = typeof v === 'function' ? (v as (p: T[] | undefined) => T[] | undefined)(cur) : v
        return { src: data, rows: next ?? [] }
      }),
    [data],
  )
  return { status: q.status, rows, setRows, refetch: q.refetch }
}

/** Run a mutation with busy state, success toast and error toast (modal stays open on failure). */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const run = useCallback(async <T,>(fn: () => Promise<T>, onDone: (r: T) => void, onError: (e: Error) => void) => {
    setBusy(true)
    try {
      const r = await fn()
      onDone(r)
    } catch (e) {
      onError(e as Error)
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, run }
}

/** ?status=Active,Requested opens a tab filtered by Status (review the "filtered" Figma states from a link). */
export function statusFilterFromUrl(): Record<string, string[]> {
  const s = new URLSearchParams(window.location.search).get('status')
  return s ? { status: s.split(',') } : {}
}
