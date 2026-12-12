import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert02Icon, ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { withFlags } from '@/lib/url'
import { HuntHitsTable } from '@/patterns/hunt-builder/HuntResults'
import { HuntStatusBadge } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { huntCrumbs } from './crumbs'

/**
 * After Finish (no schedule): progress of the started hunt + a preview of its first results.
 * Not a Figma frame — the "Hunt started" toast [6.1] points here; "View all results" opens Hunt Results.
 * Rows link to the threat (/detect/threats/:id) and the host (/discover/assets/:id).
 */
export function HuntRunPage() {
  const [params] = useSearchParams()
  const id = params.get('hunt') ?? 'HNT-101'
  const loadHunt = useCallback(() => api.huntBuilder.hunt(id), [id])
  const loadHits = useCallback(() => api.huntBuilder.hits(id), [id])
  const hunt = useMockQuery(loadHunt)
  const hits = useMockQuery(loadHits)
  const [progress, setProgress] = useState(8)
  useEffect(() => {
    const t = setInterval(() => setProgress((p) => (p >= 100 ? 100 : Math.min(100, p + 7))), 700)
    return () => clearInterval(t)
  }, [])
  const done = progress >= 100
  const hostCount = hunt.data?.hostIds.length ?? 0
  const shown = hits.data?.slice(0, Math.max(1, Math.round(((hits.data?.length ?? 0) * progress) / 100)))

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={huntCrumbs({ label: hunt.data?.name ?? id, to: withFlags(`/investigate/hunting/${id}`) }, { label: 'Results' })} />
      {hunt.status === 'error' ? (
        <StateMessage icon={Alert02Icon} tone="error" title="Couldn’t load the hunt" body={hunt.error.message} action={<Button variant="secondary" onClick={hunt.refetch}>Try again</Button>} />
      ) : (
        <>
          <section className="flex items-center gap-8 rounded-lg border border-line bg-card px-6 py-5" aria-live="polite">
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex items-center gap-3">
                {hunt.data ? <h1 className="text-xl font-medium">{hunt.data.name}</h1> : <div className="skeleton h-7 w-56 rounded-md" />}
                <HuntStatusBadge status={done ? 'Completed' : 'In progress'} />
              </div>
              <div role="progressbar" aria-label="Hunt progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-control">
                <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-sm text-fg-muted">
                {done ? `Finished on ${hostCount} host${hostCount === 1 ? '' : 's'}.` : `Scanning ${hostCount} host${hostCount === 1 ? '' : 's'} · ${progress}%`} {shown?.length ?? 0} match{shown?.length === 1 ? '' : 'es'} so far.
              </p>
            </div>
            <Link to={withFlags(`/investigate/hunt-results?hunt=${id}`)} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-base font-medium hover:bg-primary-hover">
              View all results
              <Icon icon={ArrowRight02Icon} size={20} />
            </Link>
          </section>
          <HuntHitsTable rows={hits.status === 'success' ? shown : undefined} status={hits.status} onRetry={hits.refetch} running={!done} />
        </>
      )}
    </div>
  )
}
