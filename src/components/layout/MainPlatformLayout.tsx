import { Outlet } from 'react-router-dom'
import { MainNavigation } from './MainNavigation'

/**
 * Figma: "Main Platform Layout" (2994:12237). Desktop only; design canvas 1728×1117.
 * Order: Main navigation → (Page header / Breadcrumb) → Workspace (30px padding).
 * Page header lives inside each page so it can own its actions.
 */
export function MainPlatformLayout() {
  return (
    <div className="flex min-h-full min-w-[1024px] flex-col bg-page">
      {/* TODO: "Platform Pages Background" artwork — export from Figma into /public and set as bg image. */}
      <MainNavigation />
      <main className="flex flex-1 flex-col gap-[var(--layout-workspace-padding)] p-[var(--layout-workspace-padding)]">
        <Outlet />
      </main>
    </div>
  )
}
