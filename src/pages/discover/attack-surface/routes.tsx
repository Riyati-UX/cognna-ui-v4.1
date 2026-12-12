import { useCallback, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { MAX_COLLECTIONS } from '@/mocks/discover/attackSurface'
import {
  CollectionTabsBar,
  FindingsView,
  HistoryTable,
  SeedsTable,
  useCollection,
  type CollectionTab,
  type FindingsTab,
} from '@/patterns/attack-surface/CollectionPage'
import { CollectionsView } from '@/patterns/attack-surface/CollectionsPage'
import { AddSeedModal, CollectionFormModal } from '@/patterns/attack-surface/CollectionForm'
import { DeleteSeedModal, LimitModal, ScanModal } from '@/patterns/attack-surface/Dialogs'
import { EntityPanel, IssuePanel } from '@/patterns/attack-surface/FindingPanel'

/**
 * Discover › Attack Surface (Figma page "Attack Surface", section 283:607).
 *
 * Collections  /discover/attack-surface
 *   [1] default (2 collections) · [1.1] ?state=empty · [1.2] ?limit=reached (3 collections)
 *   loading ?state=loading · error ?state=error
 *   [3]–[3.5] New Collection          ?modal=new  (Add Collection; ?save=error fails; ?delay=3000 slows submit)
 *   [3.6] Edit collection             ?modal=edit&c=almathali  (card › Edit)
 *   [3.7] Limit reached               New Collection with 3 collections, or ?modal=limit
 *   [3.8]–[3.9] On demand scan        ?modal=scan&c=almathali  (card › On demand Scan; ?scan=error fails)
 *
 * Collection   /discover/attack-surface/:id/(seeds|history|findings/(issues|entities|technologies))
 *   [2] seeds · [2.1] ?state=empty · [2.2] history · [2.3] history ?state=empty · [2.7] ?state=loading
 *   [2.4]–[2.6] findings sub-tabs · search from a link ?q=
 *   [2.8] Issue details panel         findings/issues?issue=almathali-iss-1   (row click)
 *   [2.9] Entity details panel        findings/entities?entity=almathali-ent-1 (name / row click)
 *   [4]–[4.2] Add Seed                ?modal=add-seed  (New Seed; ?seed=error fails)
 *   [4.3] Seed row menu               "…" in the Action column
 *   [4.4]–[4.6] Delete seed           ?modal=delete-seed&s=almathali-seed-2  (?delete=error fails)
 *   Start scanning (seed)             ?modal=scan-seed&s=almathali-seed-1
 */
export function AttackSurfaceRoutes() {
  return (
    <Routes>
      <Route index element={<CollectionsRoute />} />
      <Route path=":id" element={<Navigate to="seeds" replace />} />
      <Route path=":id/findings" element={<Navigate to="issues" replace />} />
      <Route path=":id/*" element={<CollectionRoute />} />
    </Routes>
  )
}

/** ?modal= helpers (overlays reachable by URL, closing keeps the other flags). */
function useModalParam() {
  const [params, setParams] = useSearchParams()
  const open = useCallback(
    (modal: string, extra: Record<string, string> = {}) =>
      setParams((p) => {
        p.set('modal', modal)
        Object.entries(extra).forEach(([k, v]) => p.set(k, v))
        return p
      }),
    [setParams],
  )
  const close = useCallback(
    (...keys: string[]) =>
      setParams((p) => {
        ;['modal', 'c', 's', ...keys].forEach((k) => p.delete(k))
        return p
      }),
    [setParams],
  )
  return { params, modal: params.get('modal'), open, close, setParams }
}

function CollectionsRoute() {
  const mod = moduleById('discover')
  const q = useMockQuery(api.attackSurface.overview)
  const { params, modal, open, close } = useModalParam()
  const cid = params.get('c')
  const target = cid ? api.attackSurface.get(cid) : undefined
  const done = () => {
    close()
    q.refetch()
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb
        items={[
          { label: 'Home', to: withFlags('/') },
          { label: mod.label, to: withFlags(mod.to) },
          { label: 'Attack Surface' },
        ]}
      />
      <CollectionsView
        status={q.status}
        data={q.data}
        onRetry={q.refetch}
        onNew={() => open(api.attackSurface.count() >= MAX_COLLECTIONS ? 'limit' : 'new')}
        onEdit={(c) => open('edit', { c: c.id })}
        onScan={(c) => open('scan', { c: c.id })}
      />
      {modal === 'new' && (api.attackSurface.count() >= MAX_COLLECTIONS ? <LimitModal onClose={() => close()} /> : <CollectionFormModal mode="new" onClose={() => close()} onDone={done} />)}
      {modal === 'limit' && <LimitModal onClose={() => close()} />}
      {modal === 'edit' && target && (
        <CollectionFormModal
          mode="edit"
          collectionId={target.id}
          initial={{ name: target.name, workflow: target.workflow, seeds: target.seeds.slice(0, 5).map((s) => ({ name: s.name, type: s.type })) }}
          onClose={() => close()}
          onDone={done}
        />
      )}
      {modal === 'scan' && target && (
        <ScanModal
          target={{ kind: 'collection', name: target.name, collection: target.name }}
          run={() => api.attackSurface.scanCollection(target.id)}
          onClose={() => close()}
          onDone={done}
        />
      )}
    </div>
  )
}

function CollectionRoute() {
  const { id = '', '*': rest = '' } = useParams()
  const navigate = useNavigate()
  const [first, second] = rest.split('/')
  const tab: CollectionTab = first === 'history' || first === 'findings' ? first : 'seeds'
  const sub: FindingsTab = second === 'entities' || second === 'technologies' ? second : 'issues'
  const c = useCollection(id)
  const { params, modal, open, close, setParams } = useModalParam()
  const [reload, setReload] = useState(0)
  const name = c.detail?.name ?? api.attackSurface.get(id)?.name ?? 'Collection'
  const base = `/discover/attack-surface/${id}`
  const go = (path: string) => navigate(withFlags(`${base}/${path}`, ['state', 'q', 'issue', 'entity', 'modal', 's']))

  const seedId = params.get('s')
  const seed = c.detail?.seeds.find((s) => s.id === seedId)
  const raw = api.attackSurface.get(id)
  const issue = raw?.issues.find((i) => i.id === params.get('issue'))
  const entity = raw?.entities.find((e) => e.id === params.get('entity'))
  const setPanel = (key: 'issue' | 'entity', v?: string) =>
    setParams((p) => {
      p.delete('issue')
      p.delete('entity')
      if (v) p.set(key, v)
      return p
    })

  if (c.status === 'error' && !raw) {
    return (
      <div className="flex flex-col gap-[30px]">
        <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: '…', to: withFlags('/discover/attack-surface') }, { label: 'Not found' }]} />
        <div className="rounded-[20px] border border-line-brand bg-alpha-50 pb-10 text-center">
          <TableEmptyState type="error" title="Collection not found" body={c.error.message} />
          <Link to={withFlags('/discover/attack-surface')} className="text-sm text-link underline">
            Back to Attack Surface
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: '…', to: withFlags('/discover/attack-surface') }, { label: name }]} />
      <div className="flex flex-col gap-6">
        <CollectionTabsBar
          tab={tab}
          onTab={(t) => go(t === 'findings' ? 'findings/issues' : t)}
          onNewSeed={() => open('add-seed')}
          disabled={c.status !== 'success'}
        />
        {tab === 'seeds' && (
          <SeedsTable
            key={params.get('q') ?? ''}
            detail={c.detail}
            status={c.status}
            onRetry={c.refetch}
            onNewSeed={() => open('add-seed')}
            onScan={(s) => open('scan-seed', { s: s.id })}
            onDelete={(s) => open('delete-seed', { s: s.id })}
          />
        )}
        {tab === 'history' && <HistoryTable detail={c.detail} status={c.status} onRetry={c.refetch} />}
        {tab === 'findings' && (
          <FindingsView
            collectionId={id}
            counts={c.detail?.counts}
            sub={sub}
            onSub={(s) => go(`findings/${s}`)}
            initialQuery={params.get('q') ?? undefined}
            onOpenIssue={(i) => setPanel('issue', i.id)}
            onOpenEntity={(e) => setPanel('entity', e.id)}
            reloadKey={reload}
          />
        )}
      </div>

      {issue && (
        <IssuePanel
          issue={issue}
          onClose={() => setPanel('issue')}
          onSeverity={(s) => api.attackSurface.setSeverity(id, issue.id, s).then(() => setReload((n) => n + 1))}
          onOpenEntity={(n) => {
            const e = raw?.entities.find((x) => x.name === n)
            if (e) setPanel('entity', e.id)
            else navigate(withFlags(`${base}/findings/entities?q=${encodeURIComponent(n)}`, ['issue', 'state']))
          }}
        />
      )}
      {entity && <EntityPanel entity={entity} onClose={() => setPanel('entity')} />}

      {modal === 'add-seed' && c.detail && (
        <AddSeedModal
          collectionId={id}
          collectionName={name}
          existing={c.detail.seeds.map((s) => s.name)}
          onClose={() => close()}
          onDone={() => {
            close()
            c.setDetail(api.attackSurface.get(id) && { ...c.detail!, seeds: structuredClone(api.attackSurface.get(id)!.seeds) })
            if (tab !== 'seeds') go('seeds')
          }}
        />
      )}
      {modal === 'scan-seed' && seed && (
        <ScanModal
          target={{ kind: 'seed', name: seed.name, collection: name }}
          run={() => api.attackSurface.scanSeed(id, seed.id).then((d) => c.setDetail(d))}
          onClose={() => close()}
          onDone={() => close()}
        />
      )}
      {modal === 'delete-seed' && seed && (
        <DeleteSeedModal
          seed={seed.name}
          collection={name}
          run={() => api.attackSurface.deleteSeed(id, seed.id).then((d) => c.setDetail(d))}
          onClose={() => close()}
          onDone={() => close()}
        />
      )}
    </div>
  )
}
