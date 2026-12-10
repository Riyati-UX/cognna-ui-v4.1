import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { InnerNavigation } from '@/components/layout/InnerNavigation'
import { currentRole } from '@/mocks/session'
import { defaultSettingsPage, findSettingsItem, settingsNav } from './settingsNav'

/**
 * Figma: "Pattern / Settings / Page" (43:6963).
 * Order (DS rule 10): Main navigation → Breadcrumb (full width) → Inner navigation (left) + Content (right), 30px gaps.
 * Role (?role=super|mssp|client) sets the inner navigation; unknown pages for a role redirect to its default.
 */
export function SettingsLayout() {
  const role = currentRole()
  const { pathname, search } = useLocation()
  const item = findSettingsItem(role, pathname)
  if (!item)
    return <Navigate to={{ pathname: `/settings/${defaultSettingsPage[role]}`, search }} replace />

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Settings', to: `/settings${search}` },
          { label: item.label },
        ]}
      />
      <div className="flex min-h-0 flex-1 items-start gap-[var(--layout-workspace-padding)]">
        <InnerNavigation groups={settingsNav[role]} />
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Outlet />
        </div>
      </div>
    </>
  )
}
