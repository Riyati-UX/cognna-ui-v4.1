import { Badge, type Tone } from '@/components/ui/Badge'
import type { RuleSeverity } from '@/mocks/investigate/huntBuilder'
import type { HuntSummary } from '@/mocks/investigate/hunting'
import { RuleSeverityBadge } from './RulesTable'
import { DetailRow, Section } from './Section'

export const fmtDateTime = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} | ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}

const statusTone: Record<string, Tone> = {
  Published: 'green',
  Completed: 'green',
  Active: 'green',
  'In progress': 'blue',
  Scheduled: 'blue',
  Draft: 'gray',
  Unpublished: 'gray',
  Paused: 'orange',
  Failed: 'red',
}
export function HuntStatusBadge({ status, size = 28 }: { status: string; size?: 24 | 28 | 32 }) {
  return (
    <Badge tone={statusTone[status] ?? 'gray'} size={size} dot>
      {status}
    </Badge>
  )
}

/** What the summary panel shows — the builder's HuntRecord fits as is; the hunting list maps its HuntSummary. */
export interface SummaryHunt {
  /** Shown as "ID" (the hunt's long id when it has one). */
  id: string
  name: string
  description: string
  createdAt: string
  modifiedAt: string
  /** "Ahmed Sami from Cognna" */
  createdBy: string
  status: string
  severity: RuleSeverity
  type: string
}

/** Hunting list / details / scheduled hunts → summary panel data (long id, "Name from Org"). */
export function summaryOfListed(h: HuntSummary): { hunt: SummaryHunt; rules: { type: string }[] } {
  return {
    hunt: { id: h.uuid, name: h.name, description: h.description, createdAt: h.createdAt, modifiedAt: h.modifiedAt, createdBy: `${h.createdBy.name} from ${h.createdBy.org}`, status: h.status, severity: h.severity, type: h.huntType },
    rules: Object.entries(h.ruleSummary).flatMap(([type, n]) => Array.from({ length: n }, () => ({ type }))),
  }
}

/** "[05] Sigma" — rule counts per type, two columns. */
export function RulesSummary({ rules }: { rules: { type: string }[] }) {
  const counts = new Map<string, number>()
  rules.forEach((r) => counts.set(r.type, (counts.get(r.type) ?? 0) + 1))
  if (!counts.size) return <p className="text-sm text-fg-muted">No rules yet.</p>
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm font-medium">
      {[...counts].map(([type, n]) => (
        <li key={type}>
          [{String(n).padStart(2, '0')}] {type}
        </li>
      ))}
    </ul>
  )
}

export type SummarySection = 'name' | 'description' | 'rules'

/**
 * Figma: "Pattern / Investigate / Hunt summary panel" (349:108072) — left column of Hunting details, Start hunt,
 * the Hunt now review and a scheduled hunt: three accordions (Hunt name details · Description · Rules Summary (n)).
 * `open` picks the section expanded first (Rules step → Hunt name, Hosts / Config → Description, review → Rules).
 */
export function HuntSummaryPanel({ hunt, rules, open = 'name' }: { hunt: SummaryHunt; rules: { type: string }[]; open?: SummarySection }) {
  return (
    <aside className="flex w-[400px] shrink-0 flex-col gap-4" aria-label="Hunt summary">
      <Section title={hunt.name} collapsible defaultOpen={open === 'name'}>
        <dl className="flex flex-col gap-4">
          <DetailRow label="ID">{hunt.id}</DetailRow>
          <DetailRow label="Created Time">{fmtDateTime(hunt.createdAt)}</DetailRow>
          <DetailRow label="Created by">{hunt.createdBy}</DetailRow>
          <DetailRow label="Modified time">{fmtDateTime(hunt.modifiedAt)}</DetailRow>
          <DetailRow label="Status">
            <HuntStatusBadge status={hunt.status} />
          </DetailRow>
          <DetailRow label="Severity">
            <RuleSeverityBadge level={hunt.severity} />
          </DetailRow>
          <DetailRow label="Hunt type">{hunt.type}</DetailRow>
        </dl>
      </Section>
      <Section title="Description" collapsible defaultOpen={open === 'description'}>
        <p className="text-sm leading-5 text-fg">{hunt.description || '—'}</p>
      </Section>
      <Section title={`Rules Summary (${rules.length})`} collapsible defaultOpen={open === 'rules'}>
        <RulesSummary rules={rules} />
      </Section>
    </aside>
  )
}

export function HuntSummarySkeleton() {
  return (
    <div className="flex w-[400px] shrink-0 flex-col gap-4" aria-busy>
      {[220, 58, 58].map((h, i) => (
        <div key={i} className="skeleton rounded-lg" style={{ height: h }} />
      ))}
    </div>
  )
}
