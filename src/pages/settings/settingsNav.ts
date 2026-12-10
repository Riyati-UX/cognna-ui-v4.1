import {
  Building06Icon,
  CodeIcon,
  CreditCardIcon,
  FileSearchIcon,
  HierarchyIcon,
  Invoice01Icon,
  Notification03Icon,
  PlugSocketIcon,
  Radar01Icon,
  Radar02Icon,
  ShoppingCart02Icon,
  SquareLock02Icon,
  UserCircleIcon,
  UserMultiple02Icon,
  UserShield01Icon,
} from '@hugeicons/core-free-icons'
import type { InnerNavGroup, InnerNavItem } from '@/components/layout/InnerNavigation'
import type { Role } from '@/mocks/session'

/** Figma: "Pattern / Settings / Page" — Role sets the inner navigation (43:2262 / 43:3473 / 43:5759). */
const i = (
  slug: string,
  label: string,
  icon: InnerNavItem['icon'],
  badge?: string,
): InnerNavItem => ({ to: `/settings/${slug}`, label, icon, badge })

const account: InnerNavGroup = {
  title: 'Account Settings',
  items: [
    i('profile', 'My Profile', UserCircleIcon),
    i('security', 'Security', SquareLock02Icon),
    i('notifications', 'Notifications Preferences', Notification03Icon),
  ],
}
const integrations: InnerNavGroup = {
  title: 'Integrations',
  items: [
    i('integrations', 'Integrations', PlugSocketIcon),
    i('vulnerability-management', 'Vulnerability Management', Radar02Icon),
    i('api', 'API', CodeIcon),
  ],
}

export const settingsNav: Record<Role, InnerNavGroup[]> = {
  super: [
    {
      title: 'Organization Settings',
      items: [
        i('users', 'Manage Users', UserMultiple02Icon),
        i('organizations', 'Manage Organizations', HierarchyIcon),
        i('sensors', 'Manage Sensors', Radar01Icon),
        i('audit-logs', 'Audit logs', FileSearchIcon),
      ],
    },
  ],
  mssp: [
    account,
    {
      title: 'Organization Settings',
      items: [
        i('users', 'Manage Users', UserMultiple02Icon),
        i('my-organization', 'My Organization', Building06Icon),
        i('organizations', 'Manage Organizations', HierarchyIcon),
        i('sensors', 'Manage Sensors', Radar01Icon),
        i('roles', 'Roles & Permissions', UserShield01Icon),
        i('audit-logs', 'Audit logs', FileSearchIcon),
      ],
    },
    {
      title: 'Subscription',
      items: [
        i('billing', 'Plan and Billing', CreditCardIcon),
        i('invoices', 'Invoices', Invoice01Icon),
        i('marketplace', 'MarketPlace', ShoppingCart02Icon),
      ],
    },
    integrations,
  ],
  client: [
    account,
    {
      title: 'Organization Settings',
      items: [
        i('users', 'Manage Users', UserMultiple02Icon),
        i('my-organization', 'My Organization', Building06Icon),
        i('sensors', 'Manage Sensors', Radar01Icon),
        i('roles', 'Roles & Permissions', UserShield01Icon),
        i('audit-logs', 'Audit logs', FileSearchIcon),
      ],
    },
    {
      title: 'Subscription',
      items: [
        i('billing', 'Plan and Billing', CreditCardIcon),
        i('marketplace', 'MarketPlace', ShoppingCart02Icon, 'Beta'),
      ],
    },
    integrations,
  ],
}

export const defaultSettingsPage: Record<Role, string> = {
  super: 'organizations',
  mssp: 'organizations',
  client: 'users',
}

export function findSettingsItem(role: Role, pathname: string) {
  return settingsNav[role].flatMap((g) => g.items).find((it) => pathname.startsWith(it.to))
}
