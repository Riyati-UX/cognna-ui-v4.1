import { useCallback, useEffect, useState } from 'react'

export type QueryState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'error'; data?: undefined; error: Error }
  | { status: 'success'; data: T; error?: undefined }

/** Minimal data hook for the mock services. Swap for TanStack Query when a real API lands. */
export function useMockQuery<T>(fn: () => Promise<T>) {
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' })
  const [nonce, setNonce] = useState(0)

  const refetch = useCallback(() => {
    setState({ status: 'loading' })
    setNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    let alive = true
    fn()
      .then((data) => alive && setState({ status: 'success', data }))
      .catch((error: Error) => alive && setState({ status: 'error', error }))
    return () => {
      alive = false
    }
  }, [fn, nonce])

  return { ...state, refetch }
}
