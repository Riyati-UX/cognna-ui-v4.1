import { cn } from '@/lib/cn'
import type { Vendor } from '@/mocks/settings/integrations'

/**
 * Figma: "Integration item" logo (134:11572) — 40 px round vendor logo.
 * Vendor artwork isn't shipped, so the tile shows the vendor monogram on its tone.
 */
export function IntegrationLogo({
  vendor,
  size = 40,
  className,
}: {
  vendor: Vendor
  size?: number
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={`${vendor.name} logo`}
      title={vendor.name}
      className={cn(
        'grid shrink-0 place-items-center rounded-full border font-bold tracking-tight',
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: vendor.mono.length > 2 ? size * 0.28 : size * 0.36,
        color: `var(--tone-${vendor.tone}-fg)`,
        background: `var(--tone-${vendor.tone}-bg)`,
        borderColor: `var(--tone-${vendor.tone}-border)`,
      }}
    >
      {vendor.mono}
    </span>
  )
}
