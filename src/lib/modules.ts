/**
 * Platform modules and their sub-pages — one source for the Main navigation drop lists,
 * module breadcrumbs and the /patterns sitemap. Keep paths in sync with src/router.tsx.
 */
export interface ModulePage {
  to: string
  label: string
}
export interface PlatformModule {
  id: 'home' | 'discover' | 'detect' | 'investigate' | 'respond'
  label: string
  /** Where the module label in a breadcrumb links to. */
  to: string
  pages: ModulePage[]
  /** Paths that make the module active in the main navigation. */
  match: RegExp
}

export const platformModules: PlatformModule[] = [
  {
    id: 'home',
    label: 'Home',
    to: '/',
    match: /^\/($|dashboard|notifications)/,
    pages: [
      { to: '/', label: 'Overview' },
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/notifications', label: 'Notifications' },
      { to: '/dashboards', label: 'AI Custom Dashboards' },
    ],
  },
  {
    id: 'discover',
    label: 'Discover',
    to: '/discover/assets',
    match: /^\/discover(\/|$)/,
    pages: [
      { to: '/discover/assets', label: 'Assets Management' },
      { to: '/discover/attack-surface', label: 'Attack Surface' },
      { to: '/discover/data-stream', label: 'Data Stream' },
      { to: '/discover/vulnerability-management', label: 'Vulnerability Management' },
      { to: '/discover/unmanaged-ips', label: 'Unmanaged IPs' },
    ],
  },
  {
    id: 'detect',
    label: 'Detect',
    to: '/detect',
    match: /^\/detect(\/|$)/,
    pages: [
      { to: '/detect', label: 'Overview' },
      { to: '/detect/threats', label: 'Threat Detections' },
      { to: '/detect/custom-detections', label: 'Custom Detections' },
      { to: '/detect/vulnerability-detections', label: 'Vulnerability Detections' },
      { to: '/detect/threat-intelligence', label: 'Threat Intelligence' },
    ],
  },
  {
    id: 'investigate',
    label: 'Investigate',
    to: '/investigate/log-discovery',
    match: /^\/investigate(\/|$)/,
    pages: [
      { to: '/investigate/log-discovery', label: 'Log Discovery' },
      { to: '/investigate/hunting', label: 'Hunting' },
      { to: '/investigate/scheduled-hunts', label: 'Scheduled Hunting' },
      { to: '/investigate/hunt-results', label: 'Hunt Results' },
    ],
  },
  {
    id: 'respond',
    label: 'Respond',
    to: '/respond/cases',
    match: /^\/respond(\/|$)/,
    pages: [{ to: '/respond/cases', label: 'Case Management' }],
  },
]

export const moduleById = (id: PlatformModule['id']) => platformModules.find((m) => m.id === id)!

/** Is `page` the current page? Module index pages ('/', '/detect') only match exactly. */
export function isPageActive(page: string, pathname: string, mod: PlatformModule) {
  const prefix = page === '/' ? '/' : page + '/'
  const exact = mod.pages.some((p) => p.to !== page && p.to.startsWith(prefix))
  return exact ? pathname === page : pathname === page || pathname.startsWith(page + '/')
}
