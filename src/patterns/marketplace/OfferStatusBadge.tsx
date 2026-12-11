import { cn } from '@/lib/cn'
import type { OfferStatus } from '@/mocks/settings/marketplace'
import { statusBadge } from './offerMeta'

/**
 * Figma: "Badge" Style=Subtle, Size 24, Dot (248:289993) — tinted fill, neutral text, coloured dot.
 * `outline` = Badge Outline (modal header, upper-case label).
 */
export function OfferStatusBadge({ status, outline }: { status: OfferStatus; outline?: boolean }) {
  if (status === 'available') return null
  const s = statusBadge[status]
  if (outline)
    return (
      <span
        className="inline-flex h-7 items-center rounded-md border px-2 text-sm font-medium tracking-wide uppercase"
        style={{ color: `var(--tone-${s.tone}-fg)`, borderColor: `var(--tone-${s.tone}-border)` }}
      >
        {s.label}
      </span>
    )
  return (
    <span
      className={cn('animate-pop inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap text-fg')}
      style={{ background: `var(--tone-${s.tone}-bg)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${s.tone}-solid)` }} aria-hidden />
      {s.label}
    </span>
  )
}
