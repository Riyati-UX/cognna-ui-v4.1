import { useCallback, useMemo } from 'react'
import { Calendar03Icon, Radar01Icon, WifiDisconnected01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { UnmanagedIp } from '@/mocks/discover/unmanagedIps'
import { DataGrid, ToolbarDivider, type GridColumn } from '@/patterns/data-stream/DataGrid'
import { TagsCell } from '@/patterns/data-stream/TagsCell'
import { stamp, timeAgo } from '@/patterns/data-stream/time'

/**
 * Figma: "Pattern / Discover / Unmanaged IPs table" (299:81055) on the DS Table Block.
 * IP, Last seen (sort), Port, Network, Protocol (column filter), Tags, Detection source; search by IP;
 * "Last scanned" meta stamp. States: Default, Search results, Scanning, Empty, No results, Loading, Error.
 */
export function UnmanagedIpsTable({ initialQuery, initialProtocol }: { initialQuery?: string; initialProtocol?: string[] }) {
  const q = useMockQuery(api.unmanagedIps.list)
  const toast = useToast()
  const { data, refetch } = q
  const pool = api.unmanagedIps.tagPool()

  const saveTags = useCallback(
    (row: UnmanagedIp, tags: string[]) => {
      return api.unmanagedIps
        .setTags(row.id, tags)
        .then(() => toast({ tone: 'success', title: 'Tags updated', body: `${row.ip} now has ${tags.length || 'no'} tag${tags.length === 1 ? '' : 's'}.` }))
        .catch((e: Error) => {
          toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message })
          throw e
        })
    },
    [toast],
  )

  const columns = useMemo<GridColumn<UnmanagedIp>[]>(
    () => [
      { key: 'ip', header: 'IP', cell: (r) => r.ip, searchValue: (r) => r.ip },
      {
        key: 'lastSeen',
        header: 'Last seen',
        width: '150px',
        cell: (r) => <span title={stamp(r.lastSeen)}>{timeAgo(r.lastSeen)}</span>,
        sort: (r) => new Date(r.lastSeen).getTime(),
      },
      { key: 'port', header: 'Port', width: '200px', cell: (r) => r.port ?? '—', sort: (r) => r.port ?? -1 },
      { key: 'network', header: 'Network', width: '180px', cell: (r) => r.network, filter: { value: (r) => r.network } },
      {
        key: 'protocol',
        header: 'Protocol',
        width: '170px',
        cell: (r) => r.protocol,
        filter: { value: (r) => r.protocol, options: ['TCP', 'UDP', 'ICMP'].map((v) => ({ value: v, label: v })) },
      },
      {
        key: 'tags',
        header: 'Tags',
        cell: (r) => <TagsCell tags={r.tags} pool={pool} onChange={(t) => saveTags(r, t)} />,
        filter: { value: (r) => r.tags },
      },
      {
        key: 'source',
        header: 'Detection source',
        cell: (r) => (
          <span className="block max-w-[260px] truncate" title={r.detectionSource}>
            {r.detectionSource}
          </span>
        ),
        filter: { value: (r) => r.detectionSource, search: true },
      },
    ],
    [pool, saveTags],
  )

  const scanning = data?.scanning
  return (
    <DataGrid
      title="List Discovered Unmanaged IPs"
      columns={columns}
      rows={data?.ips}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={refetch}
      searchPlaceholder="Search by IP"
      initialQuery={initialQuery}
      initialFilters={initialProtocol ? { protocol: initialProtocol } : undefined}
      initialSort={{ key: 'lastSeen', dir: 'desc' }}
      toolbar={
        data && (
          <ToolbarDivider>
            <span className="flex h-10 items-center gap-2 px-4 text-xs whitespace-nowrap">
              <Icon icon={Calendar03Icon} size={20} />
              <span className="font-medium">Last scanned:</span>
              <span className="text-link">{scanning ? 'Scanning now…' : stamp(data.lastScanned)}</span>
            </span>
          </ToolbarDivider>
        )
      }
      empty={
        scanning
          ? {
              icon: Radar01Icon,
              title: 'IP list is scanning now…',
              body: 'We’re scanning your network for unmanaged IPs. New IPs appear here when the scan finishes.',
            }
          : {
              icon: WifiDisconnected01Icon,
              title: 'No unmanaged IPs found',
              body: 'Every IP seen on your network is linked to a managed asset.',
            }
      }
      error={{ title: 'Couldn’t load unmanaged IPs', body: 'The scan results didn’t load. Check your connection and try again.' }}
    />
  )
}
