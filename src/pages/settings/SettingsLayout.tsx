import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Breadcrumb, type Crumb } from '@/components/layout/Breadcrumb'
import { InnerNavigation } from '@/components/layout/InnerNavigation'
import { currentRole } from '@/mocks/session'
import { SettingsCrumbsCtx } from './settingsCrumbs'
import { defaultSettingsPage, findSettingsItem, settingsNav } from './settingsNav'

/**
 * Figma: "Pattern / Settings / Page" (43:6963).
 * Order (DS rule 10): Main navigation → Breadcrumb (full width) → Inner navigation (left) + Content (right), 30px gaps.
 * Role (?role=super|mssp|client) sets the inner navigation; unknown pages for a role redirect to its default.
 * Breadcrumb: Settings › <nav item> › … (pages add levels with useSettingsCrumbs).
 */
export function SettingsLayout() {
  const role = currentRole()
  const { pathname, search } = useLocation()
  const [extra, setExtra] = useState<Crumb[]>([])
  const item = findSettingsItem(role, pathname)
  if (!item)
    return <Navigate to={{ pathname: `/settings/${defaultSettingsPage[role]}`, search }} replace />

  return (
    <SettingsCrumbsCtx.Provider value={setExtra}>
      <Breadcrumb
        items={[
          { label: 'Settings', to: `/settings${search}` },
          extra.length ? { label: item.label, to: `${item.to}${search}` } : { label: item.label },
          ...extra,
        ]}
      />
      <div className="flex min-h-0 flex-1 items-start gap-[var(--layout-workspace-padding)]">
        <InnerNavigation groups={settingsNav[role]} />
        <div className="flex min-w-0 flex-1 flex-col gap-[30px]">
          <Outlet />
        </div>
      </div>
    </SettingsCrumbsCtx.Provider>
  )
}
