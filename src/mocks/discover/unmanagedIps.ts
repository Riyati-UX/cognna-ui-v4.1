/**
 * Fake API for Discover › Unmanaged IPs — `api.unmanagedIps`.
 *   ?state=loading|empty|error   list states (respond.ts)
 *   ?scan=running                the network scan is still running ("IP list is scanning now…")
 *   ?tags=error                  saving tags fails
 */
import { mutate, param, respond } from '../respond'
import { ipTagPool, lastScanned, seedUnmanagedIps, type UnmanagedIp } from './unmanagedIpsData'

export type { IpProtocol, UnmanagedIp } from './unmanagedIpsData'

let ips: UnmanagedIp[] = structuredClone(seedUnmanagedIps)

export interface UnmanagedIpList {
  lastScanned: string
  scanning: boolean
  ips: UnmanagedIp[]
}

export const unmanagedIpsApi = {
  list: () => {
    const scanning = param('scan') === 'running'
    return respond<UnmanagedIpList>(
      { lastScanned, scanning, ips: scanning ? [] : ips },
      { lastScanned, scanning, ips: [] },
    )
  },
  tagPool: () => ipTagPool,
  setTags: (id: string, tags: string[]) =>
    mutate(() => {
      ips = ips.map((x) => (x.id === id ? { ...x, tags } : x))
      return ips.find((x) => x.id === id)!
    }, 'tags'),
}
