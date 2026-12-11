/** Keep review flags (?role=, ?dashboards=, ?save= …) when navigating, but drop one-shot ones. */
export function withFlags(to: string, drop: string[] = ['state', 'fail', 'widget']) {
  const p = new URLSearchParams(window.location.search)
  drop.forEach((k) => p.delete(k))
  const [path, extra] = to.split('?')
  new URLSearchParams(extra).forEach((v, k) => p.set(k, v))
  const qs = p.toString()
  return qs ? `${path}?${qs}` : path
}
