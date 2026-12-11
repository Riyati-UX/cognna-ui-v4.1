import { complianceLabel, type Compliance } from '@/mocks/settings/marketplace'
import { complianceTone } from './offerMeta'

/** Figma: "Badge" Outline + Dot, Size 28 — status badge in the Gap assessment table. */
export function ComplianceBadge({ status }: { status: Compliance }) {
  const t = complianceTone[status]
  return (
    <span
      className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-sm font-medium whitespace-nowrap"
      style={{ color: `var(--tone-${t}-fg)`, borderColor: `var(--tone-${t}-border)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${t}-solid)` }} aria-hidden />
      {complianceLabel[status]}
    </span>
  )
}
