import { createBrowserRouter } from 'react-router-dom'
import { MainPlatformLayout } from '@/components/layout/MainPlatformLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { PatternsPage } from '@/pages/patterns/PatternsPage'
import { OrganizationsPage } from '@/pages/settings/OrganizationsPage'
import { SettingsPlaceholder } from '@/pages/settings/SettingsPlaceholder'
import { SettingsLayout } from '@/pages/settings/SettingsLayout'
import { UsersPage } from '@/pages/settings/UsersPage'

const pendingSettings = [
  'profile',
  'security',
  'notifications',
  'my-organization',
  'sensors',
  'roles',
  'audit-logs',
  'billing',
  'invoices',
  'marketplace',
  'integrations',
  'vulnerability-management',
  'api',
]

export const router = createBrowserRouter([
  {
    element: <MainPlatformLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      ...['Discover', 'Detect', 'Investigate', 'Respond'].map((t) => ({
        path: t.toLowerCase(),
        element: <PlaceholderPage title={t} />,
      })),
      { path: 'patterns', element: <PatternsPage /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        children: [
          { path: 'users', element: <UsersPage /> },
          { path: 'organizations', element: <OrganizationsPage /> },
          ...pendingSettings.map((path) => ({ path, element: <SettingsPlaceholder /> })),
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
