import { useCallback, useEffect, useState } from 'react'
import { Route, Routes, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { StreamRow } from '@/mocks/discover/dataStream'
import { OverviewCard, StreamKpis } from '@/patterns/data-stream/Overview'
import { ConnectButton, StreamTable } from '@/patterns/data-stream/StreamTable'

/**
 * Discover › Data Stream (Figma page "Data Stream", section 286:2).
 *   [1]   default                              /discover/data-stream
 *   [1.1] configuration error expanded         ?expand=ds-006   (or click the Disconnected row)
 *   [1.2] internal issue expanded              ?expand=ds-009   (or click the Waiting row)
 *   [1.3] empty                                ?state=empty
 *   [1.4] loading                              ?state=loading
 *         error (Try again)                    ?state=error
 *   [2]–[2.2] Data Source / Type / Status      header filter buttons; from a link: ?status=Warning,Disconnected
 *   [2.3] Date range                           "Date: Last 7 days" toolbar action
 *   [2.4]–[2.6] Default view · Columns, Saved views, Rename   "Default" toolbar action (?views=error fails saves)
 *   [2.7] Export (PDF / CSV)                   Export toolbar action
 *   [2.8] Activity tooltip                     hover a sparkline
 *   [3]–[3.2] Check Connection toasts          expanded row › Check Connection: configuration errors keep
 *                                              failing (toast links to Settings › Integrations), internal
 *                                              issues recover; ?check=error forces failure
 *   search: ?q=okta     tags: ?tags=error
 */
export function DataStreamRoutes() {
  return (
    <Routes>
      <Route index element={<DataStreamPage />} />
      <Route path="*" element={<DataStreamPage />} />
    </Routes>
  )
}

function DataStreamPage() {
  const [params] = useSearchParams()
  const mod = moduleById('discover')
  const kpis = useMockQuery(api.dataStream.overview)
  const list = useMockQuery(api.dataStream.list)
  const [rows, setRows] = useState<StreamRow[] | undefined>()
  useEffect(() => setRows(list.data), [list.data])
  const onRowsChange = useCallback((fn: (r: StreamRow[]) => StreamRow[]) => setRows((r) => (r ? fn(r) : r)), [])
  const status = params.get('status')?.split(',').filter(Boolean)

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: 'Home', to: withFlags('/') },
          { label: mod.label, to: withFlags(mod.to) },
          { label: 'Data Stream' },
        ]}
      />
      <OverviewCard
        title="Data Stream"
        badge="Beta"
        description="Monitor ingestion pipelines, data health, and activity in real time"
        action={<ConnectButton />}
      >
        <StreamKpis kpis={kpis.status === 'success' ? kpis.data : undefined} />
      </OverviewCard>
      <StreamTable
        rows={rows}
        status={list.status === 'success' && !rows ? 'loading' : list.status}
        onRetry={list.refetch}
        onRowsChange={onRowsChange}
        initialExpanded={params.get('expand') ?? undefined}
        initialFilters={status ? { status } : undefined}
        initialQuery={params.get('q') ?? undefined}
      />
    </div>
  )
}
