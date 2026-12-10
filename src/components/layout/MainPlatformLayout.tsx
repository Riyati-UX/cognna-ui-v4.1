import { Outlet } from 'react-router-dom'
import { MainNavigation } from './MainNavigation'
import { PlatformBackground } from './PlatformBackground'

/**
 * Figma: "Main Platform Layout" (418:223943). Desktop only; design canvas 1728×1117.
 * Main navigation → Workspace (30px padding, 30px gap). Pages put their Header
 * (Breadcrumb / Page header) first, then content — see SettingsLayout for Inner nav = On.
 */
export function MainPlatformLayout() {
  return (
    <div className="relative flex min-h-full min-w-[1280px] flex-col bg-page">
      <PlatformBackground />
      <MainNavigation />
      <main className="relative flex flex-1 flex-col gap-[var(--layout-workspace-padding)] p-[var(--layout-workspace-padding)]">
        <Outlet />
      </main>
    </div>
  )
}
