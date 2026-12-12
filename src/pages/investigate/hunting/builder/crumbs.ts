import type { Crumb } from '@/components/layout/Breadcrumb'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'

/** Investigate › Hunting › … (module + page links keep the review flags). */
export function huntCrumbs(...rest: Crumb[]): Crumb[] {
  const mod = moduleById('investigate')
  const hunting = mod.pages.find((p) => p.to === '/investigate/hunting')!
  return [{ label: mod.label, to: withFlags(mod.to) }, { label: hunting.label, to: withFlags(hunting.to) }, ...rest]
}
