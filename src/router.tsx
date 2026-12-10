import { createBrowserRouter, Navigate } from 'react-router-dom'
import { MainPlatformLayout } from '@/components/layout/MainPlatformLayout'
import { AlertsPage } from '@/pages/AlertsPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { SettingsLayout } from '@/pages/settings/SettingsLayout'
import { UsersPage } from '@/pages/settings/UsersPage'

export const router = createBrowserRouter([
  {
    element: <MainPlatformLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'cases', element: <PlaceholderPage title="Cases" /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        children: [
          { index: true, element: <Navigate to="users" replace /> },
          { path: 'users', element: <UsersPage /> },
          { path: 'notifications', element: <PlaceholderPage title="Notifications" /> },
          { path: 'api-keys', element: <PlaceholderPage title="API keys" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
