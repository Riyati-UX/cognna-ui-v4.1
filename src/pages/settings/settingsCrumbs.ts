import { createContext, useContext, useEffect } from 'react'
import type { Crumb } from '@/components/layout/Breadcrumb'

/** Lets a settings page add levels after the nav item, e.g. Manage Organizations › Aramco › Edit. */
export const SettingsCrumbsCtx = createContext<(c: Crumb[]) => void>(() => {})

/** Extra breadcrumb levels for the current settings page. Pass a stable key list (labels) in deps. */
export function useSettingsCrumbs(crumbs: Crumb[]) {
  const set = useContext(SettingsCrumbsCtx)
  const key = JSON.stringify(crumbs)
  useEffect(() => {
    set(JSON.parse(key))
    return () => set([])
  }, [key, set])
}
