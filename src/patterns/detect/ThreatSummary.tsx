import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown01Icon, PlusSignIcon, Shield01Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import { currentRole } from '@/mocks/session'
import { MoreActionsMenu, TagsMenu, type MoreAction } from './ThreatActions'
import { AiVerdictLine } from './TriageReport'
import { TagChip, ThreatStatusBadge, assetLink, fmtTime } from './meta'

/** Saves tags (optimistic, reverts on failure). */
export function useTagSaver(threat: Threat, onChanged: (t: Threat) => void) {
  const toast = useToast()
  return (tags: string[]) => {
    const prev = threat
    onChanged({ ...threat, tags })
    api.threats.update(threat.id, { tags }).then(
      () => toast({ tone: 'success', title: 'Tags updated', body: `${threat.id}: ${tags.length ? tags.join(', ') : 'no tags'}.` }),
      (e: Error) => (onChanged(prev), toast({ tone: 'error', title: 'Couldn’t update tags', body: e.message })),
    )
  }
}

/** Tag chips with × and the "+" Tags menu. */
export function TagEditor({ threat, onChanged, size = 'sm' }: { threat: Threat; onChanged: (t: Threat) => void; size?: 'sm' | 'md' }) {
  const save = useTagSaver(threat, onChanged)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {threat.tags.map((t) => (
        <TagChip key={t} label={t} size={size} onRemove={() => save(threat.tags.filter((x) => x !== t))} />
      ))}
      <Popover
        align="end"
        trigger={({ open, toggle }) => (
          <button type="button" aria-label="Edit tags" aria-expanded={open} onClick={toggle} className="grid size-8 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover">
            <Icon icon={PlusSignIcon} size={18} />
          </button>
        )}
      >
        {({ close }) => <TagsMenu value={threat.tags} onApply={(tags) => (save(tags), close())} />}
      </Popover>
    </div>
  )
}

/** Associated case(s): the count opens the case (one) or a menu listing every linked case (several). */
export function CasesLink({ threat }: { threat: Threat }) {
  const navigate = useNavigate()
  const n = threat.cases.length
  if (!n) return <span className="text-fg-muted">0</span>
  if (n === 1)
    return (
      <Link to={withFlags(`/respond/cases/${threat.cases[0]}`)} onClick={(e) => e.stopPropagation()} className="font-medium text-link hover:underline" title={`Open ${threat.cases[0]}`}>
        {n}
      </Link>
    )
  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex">
      <Popover
        align="start"
        trigger={({ open, toggle }) => (
          <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="font-medium text-link hover:underline" title={threat.cases.join(', ')} aria-label={`${n} associated cases`}>
            {n}
          </button>
        )}
      >
        {({ close }) => (
          <DropListPanel width={200} className="animate-pop" label="Associated cases">
            {threat.cases.map((c) => (
              <DropListItem key={c} label={c} onSelect={() => (close(), navigate(withFlags(`/respond/cases/${c}`)))} />
            ))}
          </DropListPanel>
        )}
      </Popover>
    </span>
  )
}

/**
 * Figma: "Summary / Main · Threat" (422:232331) — the threat page header: title, severity / status /
 * detection type / category, Actions ▾, details row (ID, Asset, Organization, Timestamp,
 * Associated case(s), tags) and the AI Investigation line once triaged.
 */
export function ThreatSummary({ threat, onChanged, onAction, onViewInvestigation }: { threat: Threat; onChanged: (t: Threat) => void; onAction: (a: MoreAction) => void; onViewInvestigation: () => void }) {
  const client = currentRole() === 'client'
  return (
    <section className="animate-enter flex flex-col gap-4 rounded-[20px] border border-line-brand bg-[linear-gradient(180deg,var(--tone-blue-bg),transparent)] px-6 py-6">
      <div className="flex items-start gap-4 border-b border-line pb-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-lg font-bold">{threat.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <SeverityBadge level={threat.severity} size={32} />
            <ThreatStatusBadge status={threat.status} size={32} />
            <Badge tone="gray" size={32}>
              <Icon icon={Shield01Icon} size={18} /> <span className="uppercase">{threat.detectionType.split(' ')[0]}</span>
              {threat.detectionType.split(' ').slice(1).join(' ')}
            </Badge>
            <span className="inline-flex h-8 items-center rounded-md bg-control px-2 text-sm font-medium">{threat.category}</span>
          </div>
        </div>
        <Popover
          align="end"
          trigger={({ open, toggle }) => (
            <Button size="lg" aria-haspopup="menu" aria-expanded={open} onClick={toggle} rightIcon={<Icon icon={ArrowDown01Icon} size={20} className={open ? 'rotate-180' : ''} />}>
              Actions
            </Button>
          )}
        >
          {({ close }) => <MoreActionsMenu threat={threat} full={false} onAction={(a) => (close(), onAction(a))} />}
        </Popover>
      </div>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-2 text-xs">
        <Detail label="ID">{threat.id}</Detail>
        <Detail label="Asset">
          <Link to={assetLink(threat.hostId)} className="text-link hover:underline">
            {threat.assetIp}
          </Link>
        </Detail>
        {!client && <Detail label="Organization">{threat.org}</Detail>}
        <Detail label="Timestamp">
          <span className="font-medium text-link">{fmtTime(threat.timestamp)}</span>
        </Detail>
        <Detail label="Associated Case(s)">
          <CasesLink threat={threat} />
        </Detail>
        <div className="ml-auto">
          <TagEditor threat={threat} onChanged={onChanged} />
        </div>
      </div>
      {threat.ai && (
        <div className="border-t border-line pt-4">
          <AiVerdictLine threat={threat} onView={onViewInvestigation} />
        </div>
      )}
    </section>
  )
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="font-medium">{label}:</span>
      <span className="text-fg-secondary">{children}</span>
    </span>
  )
}
