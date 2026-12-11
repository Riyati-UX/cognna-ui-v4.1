import type { ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDown01Icon,
  HelpCircleIcon,
  Home04Icon,
  LinkSquare02Icon,
  Logout03Icon,
  Settings01Icon,
  ShoppingCart02Icon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import { DropListDivider, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { currentRole, currentUser, roleLabel } from '@/mocks/session'
import { asset } from '@/lib/asset'
import { NotificationCenter } from '@/patterns/notifications/NotificationCenter'

/**
 * Figma: "Main navigation" (248:290221) — single horizontal top bar, never a sidebar.
 * Logo · Modules (Main nav / Item, divider before each but the first) · Utilities · Profile.
 * Height layout/header-height 72, side padding space/8, 1px border-default bottom.
 */
const modules: { to: string; label: string; icon?: IconSvgElement; menu?: boolean }[] = [
  { to: '/', label: 'Home', icon: Home04Icon, menu: true },
  { to: '/discover', label: 'Discover', menu: true },
  { to: '/detect', label: 'Detect', menu: true },
  { to: '/investigate', label: 'Investigate', menu: true },
  { to: '/respond', label: 'Respond', menu: true },
  { to: '/ai-reports', label: 'AI Reports' },
]

/** Home › sub-pages (Figma "Main nav / Item" Home → Drop list, 227:17580). */
const homePages = [
  { to: '/', label: 'Overview' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/dashboards', label: 'AI Custom Dashboards' },
]
const homePaths = /^\/($|dashboard|notifications)/

const itemCls = (active: boolean, open = false) =>
  cn(
    'relative flex h-full items-center gap-2 px-3 text-sm text-fg transition-colors hover:bg-control-hover',
    (active || open) && 'bg-selected-wash',
    active && 'font-medium after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary',
  )

function HomeMenu() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const active = homePaths.test(pathname)
  return (
    <Popover
      className="h-full"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={itemCls(active, open)} aria-current={active ? 'page' : undefined}>
          <Icon icon={Home04Icon} size={20} />
          <span>Home</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform duration-200', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={220} label="Home" className="animate-pop -mt-1 origin-top-left">
          {homePages.map((p) => {
            const on = p.to === '/' ? pathname === '/' : pathname === p.to || pathname.startsWith(p.to + '/')
            return (
              <DropListItem
                key={p.to}
                label={p.label}
                active={on}
                onSelect={() => {
                  close()
                  navigate(withFlags(p.to))
                }}
              />
            )
          })}
        </DropListPanel>
      )}
    </Popover>
  )
}

function UtilityTrigger({ icon, label, open, onClick, children }: { icon: IconSvgElement; label: string; open?: boolean; onClick?: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-haspopup={onClick ? 'menu' : undefined}
      aria-expanded={onClick ? !!open : undefined}
      onClick={onClick}
      className={cn('relative grid size-8 place-items-center rounded-md text-fg hover:bg-control-hover', open && 'bg-control-hover')}
    >
      <Icon icon={icon} size={20} />
      {children}
    </button>
  )
}

/** Figma: Help menu (227:17642) — external links, each opens in a new tab. */
function HelpMenu() {
  const toast = useToast()
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => <UtilityTrigger icon={HelpCircleIcon} label="Help" open={open} onClick={toggle} />}
    >
      {({ close }) => (
        <DropListPanel width={220} label="Help" className="animate-pop origin-top-right">
          {['Need help (FAQs)', 'Video tutorials', 'Submit a request', 'Knowledge base'].map((l) => (
            <DropListItem
              key={l}
              label={l}
              trailing={<Icon icon={LinkSquare02Icon} size={16} className="text-fg-muted" />}
              onSelect={() => {
                close()
                toast({ tone: 'info', title: `${l} opens in a new tab`, body: 'The Cognna help centre isn’t part of this prototype.' })
              }}
            />
          ))}
        </DropListPanel>
      )}
    </Popover>
  )
}

/** Figma: "Main nav / Profile" → Profile menu (227:17660). */
function ProfileMenu() {
  const role = currentRole()
  const navigate = useNavigate()
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
          aria-label={`Account menu, ${currentUser.name}`}
          className={cn('flex h-12 items-center gap-2 rounded-md px-2 py-1 hover:bg-control-hover', open && 'bg-control-hover')}
        >
          <span className="grid size-8 place-items-center rounded-full border border-line-strong bg-inset text-xs font-medium text-[var(--tone-blue-fg)]">
            {currentUser.initials}
          </span>
          <span className="flex flex-col items-start">
            <span className="max-w-40 truncate text-sm font-medium">{currentUser.name}</span>
            <span className="max-w-40 truncate text-xs text-fg-muted">{roleLabel[role]}</span>
          </span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform duration-200', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => {
        const go = (to: string) => {
          close()
          navigate(withFlags(to))
        }
        return (
          <DropListPanel width={240} label="Account" className="animate-pop origin-top-right">
            <div className="flex items-center gap-3 px-2 py-2">
              <span className="grid size-8 place-items-center rounded-full border border-line-strong bg-inset text-xs font-medium text-[var(--tone-blue-fg)]">
                {currentUser.initials}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">{currentUser.fullName}</span>
                <span className="truncate text-xs text-fg-muted">{role === 'client' ? 'Business account' : roleLabel[role]}</span>
              </span>
            </div>
            <DropListDivider />
            <DropListItem label="Your account" icon={UserIcon} onSelect={() => go('/settings/profile')} />
            <DropListItem label="General settings" icon={Settings01Icon} onSelect={() => go('/settings')} />
            <DropListDivider />
            <DropListItem label="Log out" icon={Logout03Icon} onSelect={() => go('/sign-in')} />
          </DropListPanel>
        )
      }}
    </Popover>
  )
}

export function MainNavigation() {
  return (
    <header className="relative z-40 flex h-[var(--layout-header-height)] shrink-0 items-center justify-between border-b border-line bg-page px-[var(--main-nav-px)]">
      <Link to={withFlags('/')} aria-label="Cognna - go to home" className="shrink-0">
        <img src={asset('brand/cognna-logo.svg')} alt="Cognna" width={131} height={31} />
      </Link>

      <nav aria-label="Main" className="flex items-center">
        {modules.map(({ to, label, icon, menu }, i) => (
          <div key={to} className="flex h-[72px] items-center">
            {i > 0 && <span aria-hidden className="h-4 w-px bg-line" />}
            {to === '/' ? (
              <HomeMenu />
            ) : (
              <NavLink to={withFlags(to)} className={({ isActive }) => itemCls(isActive)}>
                {icon && <Icon icon={icon} size={20} />}
                <span className="max-w-[200px] truncate">{label}</span>
                {/* Trailing chevron = module opens a Drop list of sub-pages (built with each module's patterns). */}
                {menu && <Icon icon={ArrowDown01Icon} size={16} />}
              </NavLink>
            )}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <NotificationCenter />
          <HelpMenu />
          <Link to={withFlags('/settings')} aria-label="Settings" title="Settings" className="grid size-8 place-items-center rounded-md text-fg hover:bg-control-hover">
            <Icon icon={Settings01Icon} size={20} />
          </Link>
          {/* Marketplace (Figma 242:191743): cart icon yellow + selected wash while on /marketplace. */}
          <NavLink
            to={withFlags('/marketplace')}
            aria-label="Marketplace"
            title="Marketplace"
            className={({ isActive }) =>
              cn('grid size-8 place-items-center rounded-md text-fg hover:bg-control-hover', isActive && 'bg-selected-wash text-[var(--tone-yellow-solid)]!')
            }
          >
            <Icon icon={ShoppingCart02Icon} size={20} />
          </NavLink>
        </div>
        <ProfileMenu />
      </div>
    </header>
  )
}
