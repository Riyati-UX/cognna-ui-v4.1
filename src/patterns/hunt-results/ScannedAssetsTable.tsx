import { Link } from 'react-router-dom'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { withFlags } from '@/lib/url'
import type { ScannedAsset } from '@/mocks/investigate/huntResults'
import { AssetStatusBadge, ScanResultBadge } from './huntMeta'

const scanValue = (a: ScannedAsset) => (a.scan === 'Error' ? 'Error' : a.scan)

const columns: Column<ScannedAsset>[] = [
  { key: 'n', header: 'ID', width: '100px', cell: (a) => <span className="text-fg">{a.id.replace('ast-', '').replace(/^0+/, '')}</span> },
  {
    key: 'hostname',
    header: 'Hostname',
    cell: (a) => (
      <Link to={withFlags(`/discover/assets/${a.id}`)} className="whitespace-nowrap text-link hover:underline">
        {a.hostname}
      </Link>
    ),
    searchValue: (a) => `${a.hostname} ${a.ip}`,
    filter: { value: (a) => a.hostname, search: true },
  },
  { key: 'os', header: 'OS', cell: (a) => <span className="text-fg">{a.os}</span>, filter: { value: (a) => a.os } },
  { key: 'ip', header: 'IP', cell: (a) => <span className="font-mono text-xs text-fg">{a.ip}</span> },
  { key: 'status', header: 'Status', cell: (a) => <AssetStatusBadge status={a.status} />, filter: { value: (a) => a.status } },
  { key: 'scan', header: 'Scan results', cell: (a) => <ScanResultBadge a={a} />, filter: { value: scanValue } },
]

/**
 * Figma: "Pattern / Investigate / Scanned assets table" — Scanned Assets ( n ): ID, Hostname (→ asset),
 * OS, IP, Status (Active / Inactive), Scan results (Match · Not match · In progress · N/A · Error · reason).
 */
export function ScannedAssetsTable({ rows, status, onRetry }: { rows?: ScannedAsset[]; status: 'loading' | 'error' | 'success'; onRetry: () => void }) {
  return (
    <TableBlock
      title="Scanned Assets"
      count={rows?.length}
      columns={columns}
      rows={rows}
      rowKey={(a) => a.id + a.hostname}
      status={status}
      onRetry={onRetry}
      pageSize={5}
      pageSizes={[5, 8, 16]}
      searchPlaceholder="Search by hostname or IP"
      empty={{ title: 'No assets scanned', body: 'This hunt didn’t reach any asset.' }}
      error={{ title: 'Couldn’t load scanned assets', body: 'Something went wrong on our side. Try again in a moment.' }}
    />
  )
}
