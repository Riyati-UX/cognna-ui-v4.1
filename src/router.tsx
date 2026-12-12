import { createBrowserRouter, createHashRouter, Navigate, useLocation, type RouteObject } from 'react-router-dom'
import { MainPlatformLayout } from '@/components/layout/MainPlatformLayout'
import { CheckEmailPage } from '@/pages/auth/CheckEmailPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { GettingStartedIndex } from '@/pages/auth/GettingStartedIndex'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { PasswordSavedPage, SetPasswordPage } from '@/pages/auth/SetPasswordPage'
import { SignInPage } from '@/pages/auth/SignInPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { SettingsPlaceholder } from '@/pages/settings/SettingsPlaceholder'
import { SettingsLayout } from '@/pages/settings/SettingsLayout'

import { lazyNamed } from '@/lib/lazy'

/* Route-level code splitting: each module loads on first visit. */
const DashboardBuilderPage = lazyNamed(() => import('@/pages/DashboardBuilderPage'), 'DashboardBuilderPage')
const DashboardPage = lazyNamed(() => import('@/pages/DashboardPage'), 'DashboardPage')
const DashboardsPage = lazyNamed(() => import('@/pages/DashboardsPage'), 'DashboardsPage')
const NotificationsPage = lazyNamed(() => import('@/pages/NotificationsPage'), 'NotificationsPage')
const PatternsPage = lazyNamed(() => import('@/pages/patterns/PatternsPage'), 'PatternsPage')
const MarketplaceRoutes = lazyNamed(() => import('@/pages/marketplace/routes'), 'MarketplaceRoutes')
const SettingsMarketplacePage = lazyNamed(() => import('@/pages/marketplace/SettingsMarketplacePage'), 'SettingsMarketplacePage')
const ApiAccessPage = lazyNamed(() => import('@/pages/settings/api/ApiAccessPage'), 'ApiAccessPage')
const BillingRoutes = lazyNamed(() => import('@/pages/settings/billing/routes'), 'BillingRoutes')
const IntegrationsPage = lazyNamed(() => import('@/pages/settings/integrations/IntegrationsPage'), 'IntegrationsPage')
const MyOrganizationRoutes = lazyNamed(() => import('@/pages/settings/my-organization/routes'), 'MyOrganizationRoutes')
const OrganizationsRoutes = lazyNamed(() => import('@/pages/settings/organizations/routes'), 'OrganizationsRoutes')
const RolesRoutes = lazyNamed(() => import('@/pages/settings/roles/routes'), 'RolesRoutes')
const SensorsPage = lazyNamed(() => import('@/pages/settings/sensors/SensorsPage'), 'SensorsPage')
const ManageUsersPage = lazyNamed(() => import('@/pages/settings/users/ManageUsersPage'), 'ManageUsersPage')
const VulnerabilityPage = lazyNamed(() => import('@/pages/settings/vulnerability/VulnerabilityPage'), 'VulnerabilityPage')
const AssetsRoutes = lazyNamed(() => import('@/pages/discover/assets/routes'), 'AssetsRoutes')
const AttackSurfaceRoutes = lazyNamed(() => import('@/pages/discover/attack-surface/routes'), 'AttackSurfaceRoutes')
const DataStreamRoutes = lazyNamed(() => import('@/pages/discover/data-stream/routes'), 'DataStreamRoutes')
const UnmanagedIpsRoutes = lazyNamed(() => import('@/pages/discover/unmanaged-ips/routes'), 'UnmanagedIpsRoutes')
const DiscoverVulnerabilityRoutes = lazyNamed(() => import('@/pages/discover/vulnerability/routes'), 'DiscoverVulnerabilityRoutes')
const DetectOverviewPage = lazyNamed(() => import('@/pages/detect/overview/DetectOverviewPage'), 'DetectOverviewPage')
const ThreatsRoutes = lazyNamed(() => import('@/pages/detect/threats/routes'), 'ThreatsRoutes')
const CustomDetectionsRoutes = lazyNamed(() => import('@/pages/detect/custom-detections/routes'), 'CustomDetectionsRoutes')
const VulnDetectionsRoutes = lazyNamed(() => import('@/pages/detect/vulnerability-detections/routes'), 'VulnDetectionsRoutes')
const ThreatIntelRoutes = lazyNamed(() => import('@/pages/detect/threat-intelligence/routes'), 'ThreatIntelRoutes')
const LogDiscoveryRoutes = lazyNamed(() => import('@/pages/investigate/log-discovery/routes'), 'LogDiscoveryRoutes')
const HuntResultsRoutes = lazyNamed(() => import('@/pages/investigate/hunt-results/routes'), 'HuntResultsRoutes')
const HuntingRoutes = lazyNamed(() => import('@/pages/investigate/hunting/routes'), 'HuntingRoutes')
const ScheduledHuntsRoutes = lazyNamed(() => import('@/pages/investigate/scheduled-hunts/routes'), 'ScheduledHuntsRoutes')
const CasesRoutes = lazyNamed(() => import('@/pages/respond/cases/routes'), 'CasesRoutes')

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
