import { createBrowserRouter, createHashRouter, type RouteObject } from 'react-router-dom'
import { MainPlatformLayout } from '@/components/layout/MainPlatformLayout'
import { CheckEmailPage } from '@/pages/auth/CheckEmailPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { GettingStartedIndex } from '@/pages/auth/GettingStartedIndex'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { PasswordSavedPage, SetPasswordPage } from '@/pages/auth/SetPasswordPage'
import { SignInPage } from '@/pages/auth/SignInPage'
import { DashboardBuilderPage } from '@/pages/DashboardBuilderPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { DashboardsPage } from '@/pages/DashboardsPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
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

const routes: RouteObject[] = [
  // Getting started (no platform chrome)
  { path: 'getting-started', element: <GettingStartedIndex /> },
  { path: 'sign-in', element: <SignInPage /> },
  { path: 'forgot-password', element: <ForgotPasswordPage /> },
  { path: 'forgot-password/sent', element: <CheckEmailPage /> },
  { path: 'reset-password', element: <ResetPasswordPage /> },
  { path: 'activate', element: <SetPasswordPage /> },
  { path: 'activate/done', element: <PasswordSavedPage /> },
  {
    element: <MainPlatformLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'dashboard/:id', element: <DashboardPage /> },
      { path: 'dashboards', element: <DashboardsPage /> },
      { path: 'dashboards/new', element: <DashboardBuilderPage /> },
      { path: 'dashboards/:id/edit', element: <DashboardBuilderPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'ai-reports', element: <PlaceholderPage title="AI Reports" /> },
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
]

/** `vite build --mode preview-artifact` → hash routing + relative assets, opening on /getting-started. */
const hashPreview = import.meta.env.MODE === 'preview-artifact'
if (hashPreview && !window.location.hash) window.location.hash = '#/getting-started'

export const router = hashPreview ? createHashRouter(routes) : createBrowserRouter(routes)
