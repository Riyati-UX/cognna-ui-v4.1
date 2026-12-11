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
import { MarketplaceRoutes } from '@/pages/marketplace/routes'
import { SettingsMarketplacePage } from '@/pages/marketplace/SettingsMarketplacePage'
import { ApiAccessPage } from '@/pages/settings/api/ApiAccessPage'
import { BillingRoutes } from '@/pages/settings/billing/routes'
import { IntegrationsPage } from '@/pages/settings/integrations/IntegrationsPage'
import { MyOrganizationRoutes } from '@/pages/settings/my-organization/routes'
import { OrganizationsRoutes } from '@/pages/settings/organizations/routes'
import { RolesRoutes } from '@/pages/settings/roles/routes'
import { SensorsPage } from '@/pages/settings/sensors/SensorsPage'
import { ManageUsersPage } from '@/pages/settings/users/ManageUsersPage'
import { VulnerabilityPage } from '@/pages/settings/vulnerability/VulnerabilityPage'
import { SettingsPlaceholder } from '@/pages/settings/SettingsPlaceholder'
import { SettingsLayout } from '@/pages/settings/SettingsLayout'

/** Not in this Figma scope yet. */
const pendingSettings = ['profile', 'security', 'notifications', 'audit-logs', 'invoices']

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
      { path: 'marketplace/*', element: <MarketplaceRoutes /> },
      {
        path: 'settings',
        element: <SettingsLayout />,
        children: [
          { path: 'users/*', element: <ManageUsersPage /> },
          { path: 'organizations/*', element: <OrganizationsRoutes /> },
          { path: 'sensors/*', element: <SensorsPage /> },
          { path: 'my-organization/*', element: <MyOrganizationRoutes /> },
          { path: 'roles/*', element: <RolesRoutes /> },
          { path: 'billing/*', element: <BillingRoutes /> },
          { path: 'marketplace/*', element: <SettingsMarketplacePage /> },
          { path: 'integrations/*', element: <IntegrationsPage /> },
          { path: 'vulnerability-management/*', element: <VulnerabilityPage /> },
          { path: 'api/*', element: <ApiAccessPage /> },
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
