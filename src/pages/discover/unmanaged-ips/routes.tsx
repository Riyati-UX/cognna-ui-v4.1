import { Route, Routes, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { UnmanagedIpsTable } from '@/patterns/unmanaged-ips/UnmanagedIpsTable'

/**
 * Discover › Unmanaged IPs (Figma page "Umanaged IPs", section 299:81056).
 *   [1]   default                      /discover/unmanaged-ips
 *   [1.1] loading                      ?state=loading
 *   [1.2] scanning                     ?scan=running
 *   [1.3] empty                        ?state=empty
 *   [1.4] error (Try again)            ?state=error
 *   [2]   search results              ?q=10.20   (or type in "Search by IP")
 *   [2.1] search no results           ?q=8.8.8.8
 *   [3]   Protocol column filter       header filter button; filtered from a link: ?protocol=UDP,ICMP
 *   Tags (+) saves through api.unmanagedIps.setTags — ?tags=error makes it fail.
 */
export function UnmanagedIpsRoutes() {
  return (
    <Routes>
      <Route index element={<UnmanagedIpsPage />} />
      <Route path="*" element={<UnmanagedIpsPage />} />
    </Routes>
  )
}

function UnmanagedIpsPage() {
  const [params] = useSearchParams()
  const mod = moduleById('discover')
  const protocol = params.get('protocol')?.split(',').filter(Boolean)
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: 'Home', to: withFlags('/') },
          { label: mod.label, to: withFlags(mod.to) },
          { label: 'Unmanaged IPs' },
        ]}
      />
      <UnmanagedIpsTable initialQuery={params.get('q') ?? undefined} initialProtocol={protocol} />
    </div>
  )
}
