import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { formatNumber } from '@/lib/format'
import type { Sev } from '@/mocks/settings/marketplace'

/**
 * Figma: "Pattern / Marketplace / Severity counts" — 2 × 2 grid (Low · Medium / High · Critical),
 * Badge / Severity on top of a Heading count, a vertical divider between the columns.
 * Each cell can filter the findings table (onSelect).
 */
const order: Sev[] = ['low', 'medium', 'high', 'critical']

export function SeverityCounts({ counts, onSelect }: { counts: Record<Sev, number>; onSelect?: (s: Sev) => void }) {
  return (
    <div className="relative grid flex-1 grid-cols-2 grid-rows-2">
      <span aria-hidden className="absolute inset-y-8 left-1/2 w-px bg-line" />
      {order.map((s, i) => (
        <button
          key={s}
          type="button"
          disabled={!onSelect}
          onClick={() => onSelect?.(s)}
          className="animate-enter stagger flex flex-col items-center justify-center gap-3 rounded-lg py-6 transition-colors enabled:hover:bg-hover-wash"
          style={{ ['--i' as string]: i }}
          aria-label={`${counts[s]} ${s} findings${onSelect ? ', show in table' : ''}`}
        >
          <SeverityBadge level={s} />
          <AnimatedNumber value={counts[s]} format={(v) => formatNumber(Math.round(v))} className="text-xl font-bold" />
        </button>
      ))}
    </div>
  )
}
