import { Link, NavLink } from 'react-router-dom'
import {
  ArrowDown01Icon,
  HelpCircleIcon,
  Home04Icon,
  Notification03Icon,
  Settings01Icon,
  ShoppingCart02Icon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { currentRole, currentUser, roleLabel } from '@/mocks/session'
import { asset } from '@/lib/asset'

/**
 * Figma: "Main navigation" (248:290221) — single horizontal top bar, never a sidebar.
 * Logo · Modules (Main nav / Item, divider before each but the first) · Utilities · Profile.
 * Height layout/header-height 72, side padding space/8, 1px border-default bottom.
 */
const modules: { to: string; label: string; icon?: IconSvgElement }[] = [
  { to: '/', label: 'Home', icon: Home04Icon },
  { to: '/discover', label: 'Discover' },
  { to: '/detect', label: 'Detect' },
  { to: '/investigate', label: 'Investigate' },
  { to: '/respond', label: 'Respond' },
]

function UtilityButton({
  icon,
  label,
  to,
  dot,
}: {
  icon: IconSvgElement
  label: string
  to?: string
  dot?: boolean
}) {
  const cls = 'relative grid size-8 place-items-center rounded-md text-fg hover:bg-control-hover'
  const content = (
    <>
      <Icon icon={icon} size={20} />
      {dot && (
        <span className="absolute top-[3px] left-[21px] size-2 rounded-full border border-page bg-[var(--tone-red-solid)]" />
      )}
    </>
  )
  return to ? (
    <Link to={to} aria-label={label} title={label} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" aria-label={label} title={label} className={cls}>
      {content}
    </button>
  )
}

export function MainNavigation() {
  const role = currentRole()
  return (
    <header className="relative z-10 flex h-[var(--layout-header-height)] shrink-0 items-center justify-between border-b border-line bg-page px-[var(--main-nav-px)]">
      <Link to="/" aria-label="Cognna - go to home" className="shrink-0">
        <img src={asset('brand/cognna-logo.svg')} alt="Cognna" width={131} height={31} />
      </Link>

      <nav aria-label="Main" className="flex items-center">
        {modules.map(({ to, label, icon }, i) => (
          <div key={to} className="flex h-[72px] items-center">
            {i > 0 && <span aria-hidden className="h-4 w-px bg-line" />}
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'relative flex h-full items-center gap-2 px-3 text-sm text-fg transition-colors hover:bg-control-hover',
                  isActive &&
                    'bg-selected-wash font-medium after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary',
                )
              }
            >
              {icon && <Icon icon={icon} size={20} />}
              <span className="max-w-[200px] truncate">{label}</span>
              {/* Trailing chevron = module opens a Drop list of sub-pages (built with the Home/Discover… patterns). */}
              <Icon icon={ArrowDown01Icon} size={16} />
            </NavLink>
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <UtilityButton
            icon={Notification03Icon}
            label={currentUser.unreadNotifications ? 'Notifications, unread' : 'Notifications'}
            dot={currentUser.unreadNotifications}
          />
          <UtilityButton icon={HelpCircleIcon} label="Help" />
          <UtilityButton
            icon={Settings01Icon}
            label="Settings"
            to={`/settings${window.location.search}`}
          />
          <UtilityButton icon={ShoppingCart02Icon} label="Marketplace" />
        </div>
        {/* Figma: "Main nav / Profile" → "Profile Trigger" Layout=Full */}
        <button
          type="button"
          aria-haspopup="menu"
          aria-label={`Account menu, ${currentUser.name}`}
          className="flex h-12 items-center gap-2 rounded-md px-2 py-1 hover:bg-control-hover"
        >
          <span className="grid size-8 place-items-center rounded-full border border-line-strong bg-inset text-xs font-medium text-[var(--tone-blue-fg)]">
            {currentUser.initials}
          </span>
          <span className="flex flex-col items-start">
            <span className="max-w-40 truncate text-sm font-medium">{currentUser.name}</span>
            <span className="max-w-40 truncate text-xs text-fg-muted">{roleLabel[role]}</span>
          </span>
          <Icon icon={ArrowDown01Icon} size={16} />
        </button>
      </div>
    </header>
  )
}
