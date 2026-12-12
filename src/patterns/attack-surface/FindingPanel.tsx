import { useState, type ReactNode } from 'react'
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Calendar03Icon,
  CheckmarkCircle02Icon,
  Globe02Icon,
  LinkSquare02Icon,
} from '@hugeicons/core-free-icons'
import { SidePanel } from '@/components/layout/SidePanel'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import type { Entity, Issue } from '@/mocks/discover/attackSurface'
import type { Severity } from '@/mocks/types'
import { shortStamp } from '@/patterns/data-stream/time'

const sevLabel: Record<Severity, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' }

/** Figma: "Section" (Side panel content card) — header with collapse chevron + content. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-alpha-50">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 w-full items-center justify-between px-4 text-sm font-medium hover:bg-hover-wash"
      >
        {title}
        <Icon icon={open ? ArrowUp01Icon : ArrowDown01Icon} size={20} />
      </button>
      {open && <div className="animate-fade border-t border-line p-4 text-sm leading-5">{children}</div>}
    </section>
  )
}

function Seen({ first, last }: { first: string; last: string }) {
  return (
    <div className="grid grid-cols-2 gap-6 text-sm">
      {[
        ['First seen:', first],
        ['Last seen:', last],
      ].map(([k, v]) => (
        <div key={k} className="flex items-center justify-between">
          <span className="text-fg-secondary">{k}</span>
          <span className="flex items-center gap-2">
            <Icon icon={Calendar03Icon} size={16} className="text-fg-muted" />
            {shortStamp(v)}
          </span>
        </div>
      ))}
    </div>
  )
}

const chip = 'inline-flex h-7 items-center gap-1 rounded-md border px-2 text-sm font-medium'

function Title({ name, onCopy }: { name: string; onCopy: () => void }) {
  return (
    <button type="button" onClick={onCopy} className="inline-flex items-center gap-2 text-link hover:underline" aria-label={`${name} — copy link`}>
      {name}
      <Icon icon={LinkSquare02Icon} size={16} />
    </button>
  )
}

/**
 * Figma: "Pattern / Attack Surface / Finding panel" in "Side panel" — Issue details [2.8]
 * (283:12012): severity (editable), affected entity, category; first / last seen; Description,
 * Remediation, References. Entity details [2.9] (283:13735): country, Network, Entity Overview.
 */
export function IssuePanel({
  issue,
  onClose,
  onSeverity,
  onOpenEntity,
}: {
  issue: Issue
  onClose: () => void
  onSeverity: (s: Severity) => Promise<unknown>
  onOpenEntity: (name: string) => void
}) {
  const toast = useToast()
  const copy = () => {
    void navigator.clipboard?.writeText(window.location.href).catch(() => {})
    toast({ tone: 'success', title: 'Link copied', body: `Anyone with access can open “${issue.name}”.` })
  }
  return (
    <SidePanel
      title="Issue details"
      onClose={onClose}
      subtitle={
        <div className="flex flex-col gap-3">
          <Title name={issue.name} onCopy={copy} />
          <div className="flex flex-wrap items-center gap-2 text-fg">
            <Popover
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label={`Severity: ${sevLabel[issue.severity]}. Change severity`}
                  onClick={toggle}
                  className={chip}
                  style={{ color: `var(--severity-${issue.severity}-${issue.severity === 'critical' ? 'solid' : 'fg'})`, borderColor: `var(--severity-${issue.severity}-border)` }}
                >
                  <SeverityIcon level={issue.severity} />
                  {sevLabel[issue.severity]}
                  <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {({ close }) => (
                <DropListPanel width={180} label="Severity" className="animate-pop origin-top-left">
                  {(Object.keys(sevLabel) as Severity[]).map((s) => (
                    <DropListItem
                      key={s}
                      label={sevLabel[s]}
                      checked={s === issue.severity}
                      trailing={<SeverityIcon level={s} />}
                      onSelect={() => {
                        close()
                        if (s !== issue.severity)
                          onSeverity(s)
                            .then(() => toast({ tone: 'success', title: 'Severity updated', body: `${issue.name} is now ${sevLabel[s]}.` }))
                            .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t change the severity', body: e.message }))
                      }}
                    />
                  ))}
                </DropListPanel>
              )}
            </Popover>
            <button type="button" onClick={() => onOpenEntity(issue.entity)} className={cn(chip, 'border-line-control text-fg hover:bg-control-hover')} aria-label={`Affected entity ${issue.entity} — open entity details`}>
              <Icon icon={CheckmarkCircle02Icon} size={16} />
              <span className="max-w-[220px] truncate">{issue.entity}</span>
              <Icon icon={ArrowDown01Icon} size={16} className="-rotate-90" />
            </button>
            <span className={cn(chip, 'border-transparent bg-[var(--tone-gray-bg)] text-fg')}>
              <Icon icon={Globe02Icon} size={16} />
              {issue.category}
            </span>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-2">
        <Seen first={issue.firstSeen} last={issue.lastSeen} />
        <Section title="Description">{issue.description}</Section>
        <Section title="Remediation">{issue.remediation}</Section>
        <Section title="References">
          <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-4">
            {[
              ['Report', 'TI agent reports for IOC from COGNNA'],
              ['Transcript', 'Full transcript of agent outputs'],
              ['Summary', 'Alert triage summary'],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-fg-secondary">{k}</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => toast({ tone: 'info', title: `${k} is being prepared`, body: 'COGNNA AI attaches it to this issue when the agent run finishes.' })}
                    className="inline-flex items-center gap-2 font-medium text-link hover:underline"
                  >
                    {v}
                    <Icon icon={LinkSquare02Icon} size={16} />
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </SidePanel>
  )
}

export function EntityPanel({ entity, onClose }: { entity: Entity; onClose: () => void }) {
  const toast = useToast()
  return (
    <SidePanel
      title="Entity details"
      onClose={onClose}
      subtitle={
        <div className="flex flex-col gap-3">
          <Title
            name={entity.name}
            onCopy={() => {
              void navigator.clipboard?.writeText(window.location.href).catch(() => {})
              toast({ tone: 'success', title: 'Link copied', body: `Anyone with access can open ${entity.name}.` })
            }}
          />
          <div className="flex flex-wrap items-center gap-2 text-fg">
            <span className={cn(chip, 'border-line-control')}>
              <Icon icon={CheckmarkCircle02Icon} size={16} />
              {entity.country}
            </span>
            <span className={cn(chip, 'border-transparent bg-[var(--tone-gray-bg)]')}>
              <Icon icon={Globe02Icon} size={16} />
              Network
            </span>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-2">
        <Seen first={entity.firstSeen} last={entity.lastSeen} />
        <Section title="Entity Overview">
          <dl className="grid grid-cols-[130px_1fr] gap-x-4 gap-y-4">
            {[
              ['Type', entity.type],
              ['Status code', entity.statusCode],
              ['Network name', entity.networkName],
              ['Cloud provider', entity.cloudProvider],
              ['Response header', entity.responseHeader],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-fg-secondary">{k}</dt>
                <dd className="break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </SidePanel>
  )
}
