import { createBrowserRouter, createHashRouter, Navigate, useLocation, type RouteObject } from 'react-router-dom'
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
import { AssetsRoutes } from '@/pages/discover/assets/routes'
import { AttackSurfaceRoutes } from '@/pages/discover/attack-surface/routes'
import { DataStreamRoutes } from '@/pages/discover/data-stream/routes'
import { UnmanagedIpsRoutes } from '@/pages/discover/unmanaged-ips/routes'
import { DiscoverVulnerabilityRoutes } from '@/pages/discover/vulnerability/routes'
import { DetectOverviewPage } from '@/pages/detect/overview/DetectOverviewPage'
import { ThreatsRoutes } from '@/pages/detect/threats/routes'
import { CustomDetectionsRoutes } from '@/pages/detect/custom-detections/routes'
import { VulnDetectionsRoutes } from '@/pages/detect/vulnerability-detections/routes'
import { ThreatIntelRoutes } from '@/pages/detect/threat-intelligence/routes'
import { LogDiscoveryRoutes } from '@/pages/investigate/log-discovery/routes'
import { HuntResultsRoutes } from '@/pages/investigate/hunt-results/routes'
import { HuntingRoutes } from '@/pages/investigate/hunting/routes'
import { ScheduledHuntsRoutes } from '@/pages/investigate/scheduled-hunts/routes'
import { CasesRoutes } from '@/pages/respond/cases/routes'


/** Redirect that keeps the review flags (?role=, ?state= …). */
function KeepFlags({ to }: { to: string }) {
  const { search } = useLocation()
  return <Navigate to={{ pathname: to, search }} replace />
}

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
      // Discover
      { path: 'discover', element: <KeepFlags to="/discover/assets" /> },
      { path: 'discover/assets/*', element: <AssetsRoutes /> },
      { path: 'discover/attack-surface/*', element: <AttackSurfaceRoutes /> },
      { path: 'discover/data-stream/*', element: <DataStreamRoutes /> },
      { path: 'discover/vulnerability-management/*', element: <DiscoverVulnerabilityRoutes /> },
      { path: 'discover/unmanaged-ips/*', element: <UnmanagedIpsRoutes /> },
      // Detect
      { path: 'detect', element: <DetectOverviewPage /> },
      { path: 'detect/threats/*', element: <ThreatsRoutes /> },
      { path: 'detect/custom-detections/*', element: <CustomDetectionsRoutes /> },
      { path: 'detect/vulnerability-detections/*', element: <VulnDetectionsRoutes /> },
      { path: 'detect/threat-intelligence/*', element: <ThreatIntelRoutes /> },
      // Investigate
      { path: 'investigate', element: <KeepFlags to="/investigate/log-discovery" /> },
      { path: 'investigate/log-discovery/*', element: <LogDiscoveryRoutes /> },
      { path: 'investigate/hunting/*', element: <HuntingRoutes /> },
      { path: 'investigate/scheduled-hunts/*', element: <ScheduledHuntsRoutes /> },
      { path: 'investigate/hunt-results/*', element: <HuntResultsRoutes /> },
      // Respond
      { path: 'respond', element: <KeepFlags to="/respond/cases" /> },
      { path: 'respond/cases/*', element: <CasesRoutes /> },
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
