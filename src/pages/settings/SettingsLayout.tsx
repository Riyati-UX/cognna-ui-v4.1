import { Outlet } from 'react-router-dom'
import { Bell, KeyRound, Users } from 'lucide-react'
import { InnerNavigation } from '@/components/layout/InnerNavigation'
import { PageHeader } from '@/components/layout/PageHeader'

/** DS rule 10: settings pages = Breadcrumb (full width) → Inner navigation left + content right. */
export function SettingsLayout() {
  return (
    <>
      <PageHeader title="Settings" breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Settings' }]} />
      <div className="flex gap-[var(--layout-workspace-padding)]">
        <InnerNavigation
          items={[
            { to: '/settings/users', label: 'Users & roles', Icon: Users },
            { to: '/settings/notifications', label: 'Notifications', Icon: Bell },
            { to: '/settings/api-keys', label: 'API keys', Icon: KeyRound },
          ]}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-6"><Outlet /></div>
      </div>
    </>
  )
}
