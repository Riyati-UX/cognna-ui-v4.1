import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert02Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Asset } from '@/mocks/discover/assets'
import { ContainModal, MarkDeletedModal } from '@/patterns/assets/AssetDialogs'
import { AssetDetailsSkeleton, AssetDetailsView } from '@/patterns/assets/AssetDetailsPage'
import type { AssetTab } from '@/patterns/assets/AssetPanel'
import { useAssetUpdate } from '@/patterns/assets/useAssetMutations'

/**
 * Figma page "Asset details" (1:15493), section 278:2 — /discover/assets/:id (Asset Details),
 * /:id/insights (Asset Insights), /:id/coverage (Security Coverage).
 * Review flags: ?assetState=loading|error (or ?state=loading|error) [1.3] · ?modal=contain|delete ·
 * ?save=error ?delete=error ?contain=error. Coverage levels: ast-002 4/4 · ast-007 3/4 · ast-006 2/4 · ast-008 0/4.
 */
export function AssetPage() {
  const { id = '' } = useParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab: AssetTab = pathname.endsWith('/insights') ? 'insights' : pathname.endsWith('/coverage') ? 'coverage' : 'details'
  const fetchOne = useCallback(() => api.assets.get(id), [id])
  const q = useMockQuery(fetchOne)
  const [asset, setAsset] = useState<Asset | null>(null)
  useEffect(() => setAsset(q.status === 'success' ? q.data : null), [q.status, q.data])
  const onChanged = useCallback((xs: Asset[]) => setAsset((a) => xs.find((x) => x.id === a?.id) ?? a), [])
  const update = useAssetUpdate(onChanged)
  const modal = params.get('modal')
  const setModal = (m: string | null) =>
    setParams(
      (p) => {
        if (m) p.set('modal', m)
        else p.delete('modal')
        return p
      },
      { replace: true },
    )

  const mod = moduleById('discover')
  const crumbs = [
    { label: 'Home', to: withFlags('/') },
    { label: '…', to: withFlags(mod.pages[0].to) },
    { label: asset?.hostname ?? (q.status === 'error' ? 'Asset' : 'Loading…') },
  ]

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={crumbs} />
      {q.status === 'loading' && <AssetDetailsSkeleton />}
      {q.status === 'error' && (
        <div className="flex flex-col items-center gap-4 rounded-[20px] border border-line-brand bg-alpha-50 px-10 py-20 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-error-bg text-error">
            <Icon icon={Alert02Icon} size={24} />
          </span>
          <h1 className="text-lg font-medium">Couldn’t load this asset</h1>
          <p className="max-w-[440px] text-sm text-fg-muted">{q.error.message}</p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => navigate(withFlags('/discover/assets'))}>
              Back to Assets Management
            </Button>
            <Button leftIcon={<Icon icon={RefreshIcon} size={18} />} onClick={q.refetch}>
              Retry
            </Button>
          </div>
        </div>
      )}
      {asset && (
        <AssetDetailsView
          asset={asset}
          tab={tab}
          onTab={(t) => navigate(withFlags(`/discover/assets/${id}${t === 'details' ? '' : `/${t}`}`), { replace: true })}
          update={update}
          onAction={setModal}
        />
      )}
      {asset && modal === 'contain' && <ContainModal asset={asset} onClose={() => setModal(null)} onDone={(a) => onChanged([a])} />}
      {asset && modal === 'delete' && (
        <MarkDeletedModal assets={[asset]} onClose={() => setModal(null)} onDone={onChanged} onUndone={onChanged} />
      )}
    </div>
  )
}
