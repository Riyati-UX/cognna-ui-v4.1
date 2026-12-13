/** Keep review flags (?role=, ?dashboards=, ?save= …) when navigating, but drop one-shot ones. */
export function withFlags(to: string, drop: string[] = ['state', 'fail', 'widget']) {
  const [path, extra] = to.split('?')
  // Leaving the page: only the global review flags travel; page state (filters, ?q=, ?hunt=) stays behind.
  if (path && path !== window.location.pathname) return navFlags(to)
  const p = new URLSearchParams(window.location.search)
  drop.forEach((k) => p.delete(k))
  new URLSearchParams(extra).forEach((v, k) => p.set(k, v))
  const qs = p.toString()
  return qs ? `${path}?${qs}` : path
}

/** Global review flags that follow you everywhere (role, network delay …). Page state (?case=, ?tab=, filters) does not. */
// Account-wide scenario flags also travel: plan, AI add-on, view-only access, dashboards, notifications …
const globalFlags = ['role', 'delay', 'live', 'plan', 'downgraded', 'ai', 'viewonly', 'usage', 'access', 'features', 'addons', 'tenant', 'dashboards', 'notifications']

/** For the main navigation, settings nav and other "go somewhere else" links: keep only the global flags. */
export function navFlags(to: string) {
  const p = new URLSearchParams(window.location.search)
  const keep = new URLSearchParams()
  globalFlags.forEach((k) => p.get(k) && keep.set(k, p.get(k)!))
  const [path, extra] = to.split('?')
  new URLSearchParams(extra).forEach((v, k) => keep.set(k, v))
  const qs = keep.toString()
  return qs ? `${path}?${qs}` : path
}
