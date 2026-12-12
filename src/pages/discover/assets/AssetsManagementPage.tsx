import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Asset, TimeRange } from '@/mocks/discover/assets'
import { currentRole } from '@/mocks/session'
import { ContainModal, MarkDeletedModal } from '@/patterns/assets/AssetDialogs'
import { AssetPanel, type AssetTab } from '@/patterns/assets/AssetPanel'
import { AssetsOverview } from '@/patterns/assets/AssetsOverview'
import { AssetsTable } from '@/patterns/assets/AssetsTable'
import { useAssetUpdate } from '@/patterns/assets/useAssetMutations'

const filterKeys = ['host', 'department', 'tag', 'type', 'monitor', 'status', 'organization']
const ranges: TimeRange[] = ['session', '30d', '60d', '90d']

/** Merge changed assets into a list (keeps order). */
function mergeAssets(list: Asset[] | null, changed: Asset[]) {
  if (!list) return list
  const byId = new Map(changed.map((a) => [a.id, a]))
  return list.map((a) => byId.get(a.id) ?? a)
}

/**
 * Figma page "Assets Management" (1:15492), section 265:49377 — [1] list (265:49381) … [7.8].
 * Review flags (combine freely):
 *   ?state=loading|empty|error          overview + list [1.1] / [1.2] / [1.3]
 *   ?f_host=Critical&f_department=IT    column filters [2.2] (keys: host = criticality, department, tag, type,
 *                                       monitor, status, organization; comma-separated values)
 *   ?deleted=1                          Show Deleted Only [2.4]
 *   ?select=ast-003,ast-005             bulk selection [2.5]; add &modal=bulk-delete for [6.4]
 *   ?range=session|30d|60d|90d          overview time range [3.8]
 *   ?asset=ast-001&tab=details|insights|coverage   side panel [5]–[5.4]
 *       ast-001 endpoint 1/4 · ast-012 legacy OS 1/2 · ast-015 network 1/1 · ast-017 Kubernetes 0/1 ·
 *       ast-014 actions unavailable [5.5] · ast-003 / ast-010 protected target [7.6]
 *   ?assetState=loading|error           side panel content [5.6] / [5.7]
 *   ?asset=ast-001&modal=contain|delete Contain [7] / Mark as deleted [6.1]
 *       ast-008 (no EDR / hunting agent) → Shutdown has no vendor [7.5]
 *   ?save=error  ?delete=error  ?contain=error   failing writes;  ?delay=2000 slower network
 *   ?role=super|mssp|client             Organization column + other tenants for Super User / MSSP
 */
export function AssetsManagementPage() {
  const mod = moduleById('discover')
  const [params, setParams] = useSearchParams()
  const role = currentRole()
  const [range, setRange] = useState<TimeRange>(() => (ranges.includes(params.get('range') as TimeRange) ? (params.get('range') as TimeRange) : 'session'))
  const fetchOverview = useCallback(() => api.assets.overview(range), [range])
  const ov = useMockQuery(fetchOverview)
  const list = useMockQuery(api.assets.list)
  const [rows, setRows] = useState<Asset[] | null>(null)
  useEffect(() => {
    setRows(list.status === 'success' ? list.data : null)
  }, [list.status, list.data])

  const onChanged = useCallback(
    (changed: Asset[]) => {
      setRows((r) => mergeAssets(r, changed))
      // Keep the KPIs honest after edits / deletes / containment.
      if (changed.some((a) => a.deleted !== rows?.find((x) => x.id === a.id)?.deleted)) ov.refetch()
    },
    [rows, ov],
  )
  const update = useAssetUpdate(onChanged)

  const [selected, setSelected] = useState<string[]>(() => params.get('select')?.split(',').filter(Boolean) ?? [])
  const showDeleted = params.get('deleted') === '1'
  const assetId = params.get('asset')
  const tab = (['details', 'insights', 'coverage'].includes(params.get('tab') ?? '') ? params.get('tab') : 'details') as AssetTab
  const modal = params.get('modal')
  const initialFilters = useMemo(() => {
    const f: Record<string, string[]> = {}
    filterKeys.forEach((k) => {
      const v = params.get(`f_${k}`)
      if (v) f[k] = v.split(',')
    })
    return f
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setParam = (patch: Record<string, string | null>) =>
    setParams(
      (p) => {
        Object.entries(patch).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)))
        return p
      },
      { replace: true },
    )

  const active = rows?.find((a) => a.id === assetId)
  const selectedAssets = (rows ?? []).filter((a) => selected.includes(a.id))

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: 'Home', to: withFlags('/') },
          { label: mod.label, to: withFlags(mod.to) },
          { label: mod.pages[0].label },
        ]}
      />
      <AssetsOverview
        status={ov.status}
        kpis={ov.data}
        range={range}
        onRange={(r) => {
          setRange(r)
          setParam({ range: r === 'session' ? null : r })
        }}
        onRetry={ov.refetch}
      />
      <AssetsTable
        key={showDeleted ? 'deleted' : 'live'}
        rows={rows ?? undefined}
        status={list.status === 'success' && !rows ? 'loading' : list.status}
        onRetry={list.refetch}
        onOpen={(a) => setParam({ asset: a.id, tab: null, modal: null })}
        update={update}
        showDeleted={showDeleted}
        onShowDeleted={(v) => {
          setSelected([])
          setParam({ deleted: v ? '1' : null, select: null })
        }}
        selected={selected}
        onSelected={setSelected}
        onBulkDelete={() => setParam({ modal: 'bulk-delete' })}
        initialFilters={initialFilters}
        defaultColumns={['host', 'ip', 'mac', 'department', 'tag', 'type', 'monitor', 'status', 'coverage', ...(role === 'client' ? [] : ['organization'])]}
        activeId={assetId ?? undefined}
      />

      {assetId && (rows || list.status !== 'loading') && (
        <AssetPanel
          key={assetId}
          id={assetId}
          preview={active}
          tab={tab}
          onTab={(t) => setParam({ tab: t === 'details' ? null : t })}
          onClose={() => setParam({ asset: null, tab: null, modal: null })}
          update={update}
          onAction={(a) => setParam({ modal: a })}
        />
      )}

      {modal === 'contain' && active && (
        <ContainModal asset={active} onClose={() => setParam({ modal: null })} onDone={(a) => onChanged([a])} />
      )}
      {modal === 'delete' && active && (
        <MarkDeletedModal
          assets={[active]}
          onClose={() => setParam({ modal: null })}
          onDone={(d) => {
            onChanged(d)
            setParam({ asset: null, tab: null, modal: null })
          }}
          onUndone={onChanged}
        />
      )}
      {modal === 'bulk-delete' && selectedAssets.length > 0 && (
        <MarkDeletedModal
          assets={selectedAssets}
          onClose={() => setParam({ modal: null })}
          onDone={(d) => {
            onChanged(d)
            setSelected([])
            setParam({ select: null })
          }}
          onUndone={onChanged}
        />
      )}
    </div>
  )
}
