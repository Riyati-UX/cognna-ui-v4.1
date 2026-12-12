import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { HuntRecord } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { EndPublishModal, PublishedOrgsTable, PublishPanel } from '@/patterns/hunt-builder/Publish'
import { fmtDateTime, HuntStatusBadge } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { DetailRow } from '@/patterns/hunt-builder/Section'
import { huntCrumbs } from './crumbs'

/**
 * Figma: "Investigate - Hunting - Publish hunt" (1:15516) — Hunt Status [1] (358:30552), [1.1] row hover,
 * [1.2] loading, [2] Publish new Organization side panel (358:33739), [3] no organizations (358:35646);
 * overlays [4] End Publish confirm, [4.1] submitting, toasts [4.2] Publishing ended, [5] Published, [5.1] URL copied.
 */
export function HuntStatusPage() {
  const [params] = useSearchParams()
  const id = params.get('hunt') ?? 'HNT-101'
  const load = useCallback(() => api.huntBuilder.hunt(id), [id])
  const q = useMockQuery(load)
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={huntCrumbs({ label: q.data?.name ?? id, to: withFlags(`/investigate/hunting/${id}`, ['state', 'panel', 'modal']) }, { label: 'Hunt Status' })} />
      {q.status === 'error' ? (
        <StateMessage icon={Alert02Icon} tone="error" title="Couldn’t load the hunt" body={q.error.message} action={<Button variant="secondary" onClick={q.refetch}>Try again</Button>} />
      ) : (
        <Status hunt={q.data} status={q.status} reload={q.refetch} />
      )}
    </div>
  )
}

function Status({ hunt: loaded, status, reload }: { hunt: HuntRecord | undefined; status: 'loading' | 'success'; reload: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [hunt, setHunt] = useState<HuntRecord | undefined>(loaded)
  if (loaded && hunt?.id !== loaded.id) setHunt(loaded)
  const [selected, setSelected] = useState<string[]>([])
  const [panel, setPanel] = useState(params.get('panel') === 'publish')
  const [ending, setEnding] = useState(params.get('modal') === 'end')
  const loadOrgs = useCallback(() => api.huntBuilder.publishableOrgs(loaded?.id ?? ''), [loaded?.id, panel])
  const orgs = useMockQuery(loadOrgs)

  const h = hunt ?? loaded
  const published = (h?.published.length ?? 0) > 0

  return (
    <>
      <header className="flex items-start justify-between gap-6">
        {h ? (
          <div className="flex flex-col gap-2">
            <h1 className="text-[32px] leading-10 font-bold">{h.name}</h1>
            <p className="text-sm text-fg-secondary">Created by: {h.createdBy}</p>
            <div className="flex gap-2">
              <SeverityBadge level={h.severity} />
              <HuntStatusBadge status={published ? 'Published' : 'Unpublished'} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2" aria-busy>
            <div className="skeleton h-10 w-64 rounded-md" />
            <div className="skeleton h-5 w-52 rounded-md" />
            <div className="skeleton h-7 w-48 rounded-md" />
          </div>
        )}
        <div className="flex gap-4">
          <Button variant="secondary" size="lg" className="!bg-transparent px-6" onClick={() => navigate(withFlags(`/investigate/hunting/${h?.id ?? ''}`))}>
            Cancel
          </Button>
          <Button size="lg" className="px-6" disabled={!h || !published} onClick={() => setEnding(true)}>
            End Publish
          </Button>
        </div>
      </header>
      <div className="flex items-start gap-6">
        <div className="w-[320px] shrink-0 rounded-[20px] border border-line bg-alpha-50 p-6">
          {h ? (
            <dl className="flex flex-col gap-4">
              <DetailRow label="ID">{h.id}</DetailRow>
              <DetailRow label="Created Time">{fmtDateTime(h.createdAt)}</DetailRow>
              <DetailRow label="Modified time">{fmtDateTime(h.modifiedAt)}</DetailRow>
            </dl>
          ) : (
            <div className="flex flex-col gap-4" aria-busy>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-10 rounded-md" />
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <PublishedOrgsTable
            rows={h?.published}
            status={status === 'loading' || !h ? 'loading' : 'success'}
            onRetry={reload}
            onPublishMore={() => setPanel(true)}
            selected={selected}
            onSelect={setSelected}
          />
        </div>
      </div>
      {panel && h && (
        <PublishPanel
          huntName={h.name}
          rows={orgs.data}
          status={orgs.status}
          onRetry={orgs.refetch}
          onClose={() => setPanel(false)}
          onCopyUrl={() => {
            navigator.clipboard?.writeText(api.huntBuilder.sensorUrl(h.id)).catch(() => {})
            toast({ tone: 'success', title: 'URL copied', body: 'The sensor download link is on your clipboard.' })
          }}
          onPublish={async (ids) => {
            const next = await api.huntBuilder.publish(h.id, ids)
            setHunt(next)
            setPanel(false)
            toast({ tone: 'success', title: 'Hunt published', body: `“${h.name}” is now published to ${ids.length} more organization${ids.length === 1 ? '' : 's'}.` })
          }}
        />
      )}
      {ending && h && (
        <EndPublishModal
          onClose={() => setEnding(false)}
          onConfirm={async () => {
            const next = await api.huntBuilder.endPublish(h.id)
            setHunt(next)
            setSelected([])
            setEnding(false)
            toast({ tone: 'success', title: 'Publishing ended', body: `“${h.name}” is no longer published to any organization.` })
          }}
        />
      )}
    </>
  )
}
