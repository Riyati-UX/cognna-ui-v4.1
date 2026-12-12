import type { Crumb } from '@/components/layout/Breadcrumb'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'

/** Home › Investigate › Hunting › … (same root as the other Investigate pages) (module + page links keep the review flags). */
export function huntCrumbs(...rest: Crumb[]): Crumb[] {
  const mod = moduleById('investigate')
  const hunting = mod.pages.find((p) => p.to === '/investigate/hunting')!
  return [{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: hunting.label, to: withFlags(hunting.to) }, ...rest]
}
