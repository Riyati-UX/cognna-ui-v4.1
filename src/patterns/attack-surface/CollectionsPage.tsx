import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight01Icon, Calendar03Icon, Edit02Icon, Layers01Icon, PlusSignIcon, Timer02Icon } from '@hugeicons/core-free-icons'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { withFlags } from '@/lib/url'
import type { CollectionSummary, CollectionsOverview } from '@/mocks/discover/attackSurface'
import { OverviewCard } from '@/patterns/data-stream/Overview'

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
const fmtScan = (iso: string) => {
  const d = new Date(iso)
  return `${fmtDate(iso)} | ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}

/**
 * Figma: "Pattern / Attack Surface / Collections page" — Attack Surface Overview header
 * (stats + New Collection) and the collection cards. [1] default · [1.1] empty · [1.2] limit reached.
 */
export function CollectionsView({
  status,
  data,
  onRetry,
  onNew,
  onEdit,
  onScan,
}: {
  status: 'loading' | 'error' | 'success'
  data?: CollectionsOverview
  onRetry: () => void
  onNew: () => void
  onEdit: (c: CollectionSummary) => void
  onScan: (c: CollectionSummary) => void
}) {
  const stats = [
    ['Collections', data?.collections.length],
    ['Total seeds', data?.totalSeeds],
    ['Total scans', data?.totalScans],
  ] as const
  return (
    <div className="flex flex-col gap-[30px]">
      <OverviewCard
        title="Attack Surface Overview"
        description="Monitor and manage your external attack surface."
        action={
          <Button size="lg" leftIcon={<Icon icon={PlusSignIcon} size={20} />} onClick={onNew} disabled={status !== 'success'}>
            New Collection
          </Button>
        }
      >
        <dl className="flex items-center justify-between gap-6 px-6 py-4 text-xs">
          {stats.map(([k, v]) => (
            <div key={k} className="flex flex-1 gap-1">
              <dt>{k}:</dt>
              <dd className="text-fg-muted">{status === 'success' ? v : <span className="skeleton inline-block h-2.5 w-6 rounded-sm" />}</dd>
            </div>
          ))}
          <div className="flex gap-1">
            <dt>Last update:</dt>
            <dd className="text-fg-muted">{data ? fmtDate(data.lastUpdate) : '—'}</dd>
          </div>
        </dl>
      </OverviewCard>

      {status === 'loading' && Array.from({ length: 2 }, (_, i) => <CardSkeleton key={i} />)}
      {status === 'error' && (
        <div className="rounded-[20px] border border-line-brand bg-alpha-50">
          <TableEmptyState type="error" title="Couldn’t load collections" body="The attack surface service didn’t respond. Check your connection and try again." onAction={onRetry} actionLabel="Try again" />
        </div>
      )}
      {status === 'success' && data!.collections.length === 0 && (
        <div className="flex flex-col items-center rounded-[20px] border border-line-brand bg-alpha-50">
          <TableEmptyState type="no-records" icon={Layers01Icon} title="No collections added" body="Start adding your first collection to manage its seeds" />
          <div className="-mt-10 pb-12">
            <Button leftIcon={<Icon icon={PlusSignIcon} size={20} />} onClick={onNew}>
              New Collection
            </Button>
          </div>
        </div>
      )}
      {status === 'success' &&
        data!.collections.map((c, i) => <CollectionCard key={c.id} c={c} index={i} onEdit={() => onEdit(c)} onScan={() => onScan(c)} />)}
    </div>
  )
}

/** Figma: "Pattern / Attack Surface / Collection card". */
export function CollectionCard({ c, index = 0, onEdit, onScan }: { c: CollectionSummary; index?: number; onEdit: () => void; onScan: () => void }) {
  const navigate = useNavigate()
  const to = withFlags(`/discover/attack-surface/${c.id}`)
  return (
    <article
      aria-label={c.name}
      className="animate-enter stagger overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50"
      style={{ ['--i' as string]: index }}
    >
      <header className="flex items-center gap-4 border-b border-line px-6 py-5">
        <Icon icon={Layers01Icon} size={20} />
        <h2 className="flex-1 text-lg font-medium">
          <button type="button" onClick={() => navigate(to)} className="hover:underline">
            {c.name}
          </button>
        </h2>
        <Button variant="secondary" leftIcon={<Icon icon={Edit02Icon} size={20} />} onClick={onEdit}>
          Edit
        </Button>
        <Button variant="secondary" leftIcon={<Icon icon={Timer02Icon} size={20} />} onClick={onScan}>
          On demand Scan
        </Button>
        <Link to={to} className="ml-6 flex items-center gap-2 text-base font-medium text-link underline underline-offset-4 hover:text-fg">
          View details
          <Icon icon={ArrowRight01Icon} size={20} />
        </Link>
      </header>
      <dl className="grid grid-cols-[1fr_184px_184px_184px_260px] gap-6 px-6 py-5 text-sm">
        <Stat label="Workflow" value={c.workflow} />
        <Stat label="Entities" value={c.entities} />
        <Stat label="Issues" value={c.issues} />
        <Stat label="Seeds" value={c.seeds} />
        <Stat
          label="Last scan"
          value={
            <span className="flex items-center gap-2">
              <Icon icon={Calendar03Icon} size={16} className="text-fg-muted" />
              {fmtScan(c.lastScan)}
            </span>
          }
        />
      </dl>
    </article>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-xs text-fg-secondary">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function CardSkeleton() {
  return (
    <div className="rounded-[20px] border border-line-brand bg-alpha-50" aria-busy>
      <div className="flex items-center gap-4 border-b border-line px-6 py-5">
        <span className="skeleton h-5 w-48 rounded-sm" />
        <span className="ml-auto skeleton h-10 w-80 rounded-md" />
      </div>
      <div className="flex gap-6 px-6 py-5">
        {[240, 60, 60, 60, 180].map((w, i) => (
          <span key={i} className="skeleton h-8 rounded-sm" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}
