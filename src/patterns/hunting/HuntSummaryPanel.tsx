import type { HuntSummary } from '@/mocks/investigate/hunting'
import { ContentRow, fmtLong, HuntSeverityBadge, HuntStatusBadge, RulesSummaryGrid, Section } from './meta'

/**
 * Figma: "Pattern / Investigate / Hunt summary panel" (349:108072) — 400 wide column of accordion sections:
 * "Hunt name" (ID, Created Time, Created by, Modified time, Status, Severity, Hunt type),
 * "Description", "Rules Summary (n)". `open` picks which ones start expanded (details: name; hosts / config: description).
 */
export function HuntSummaryPanel({
  hunt,
  open = ['name'],
  ruleCount,
}: {
  hunt: HuntSummary
  open?: ('name' | 'description' | 'rules')[]
  /** Live rule count when the page edits rules. */
  ruleCount?: number
}) {
  return (
    <aside className="flex w-[400px] shrink-0 flex-col gap-4" aria-label="Hunt summary">
      <Section title={hunt.name} defaultOpen={open.includes('name')}>
        <dl className="flex flex-col gap-4">
          <ContentRow label="ID">{hunt.uuid}</ContentRow>
          <ContentRow label="Created Time">{fmtLong(hunt.createdAt)}</ContentRow>
          <ContentRow label="Created by">
            {hunt.createdBy.name} from {hunt.createdBy.org}
          </ContentRow>
          <ContentRow label="Modified time">{fmtLong(hunt.modifiedAt)}</ContentRow>
          <ContentRow label="Status">
            <HuntStatusBadge status={hunt.status} />
          </ContentRow>
          <ContentRow label="Severity">
            <HuntSeverityBadge level={hunt.severity} />
          </ContentRow>
          <ContentRow label="Hunt type">{hunt.huntType}</ContentRow>
        </dl>
      </Section>
      <Section title="Description" defaultOpen={open.includes('description')}>
        <p className="text-sm">{hunt.description || <span className="text-fg-disabled">No description</span>}</p>
      </Section>
      <Section title={`Rules Summary (${ruleCount ?? hunt.ruleCount})`} defaultOpen={open.includes('rules')}>
        <RulesSummaryGrid summary={hunt.ruleSummary} />
      </Section>
    </aside>
  )
}

export function HuntSummarySkeleton() {
  return (
    <div className="flex w-[400px] shrink-0 flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-[var(--card-radius)] border border-line bg-card p-4">
        <div className="skeleton h-4 w-32 rounded-sm" />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="skeleton h-3 w-20 rounded-sm" />
            <div className="skeleton h-4 w-56 rounded-sm" />
          </div>
        ))}
      </div>
      <div className="skeleton h-14 rounded-[var(--card-radius)]" />
      <div className="skeleton h-14 rounded-[var(--card-radius)]" />
    </div>
  )
}
