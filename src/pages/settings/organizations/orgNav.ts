import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export const ORG_BASE = '/settings/organizations'

/** Keeps ?role= and the dev flags (?state, ?delay, ?save …) across Manage Organizations pages; drops ?tab. */
export function orgHref(path: string, search: string) {
  const p = new URLSearchParams(search)
  p.delete('tab')
  const qs = p.toString()
  return `${ORG_BASE}${path ? `/${path}` : ''}${qs ? `?${qs}` : ''}`
}

export function useOrgNav() {
  const navigate = useNavigate()
  const { search } = useLocation()
  return useCallback(
    (path: string, opts?: { replace?: boolean; state?: unknown }) => navigate(orgHref(path, search), opts),
    [navigate, search],
  )
}
