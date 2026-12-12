import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatNumber } from '@/lib/format'
import { withFlags } from '@/lib/url'
import type { DetectRange } from '@/mocks/detect/overviewData'
import { WORLD_H, WORLD_W, worldCountries } from './worldMapPaths'

/**
 * Figma: "Threats Intelligence map" (Pattern / Detect / Threat map card body). Countries on
 * tone/blue; threat origins tinted violet by volume (the top origin is solid). Hover shows the
 * country and its threat count; click opens the threats list filtered by that origin country.
 */
export function WorldThreatMap({ origins, range }: { origins: { country: string; count: number }[]; range?: DetectRange }) {
  const navigate = useNavigate()
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null)
  const max = Math.max(1, ...origins.map((o) => o.count))
  const byName = useMemo(() => new Map(origins.map((o) => [o.country, o.count])), [origins])
  const hoverCount = hover ? byName.get(hover.name) : undefined

  return (
    <div className="relative w-full" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} className="block h-auto w-full" role="img" aria-label={`Threat origins map. Top origins: ${origins.slice(0, 3).map((o) => `${o.country} ${o.count}`).join(', ')}`}>
        {worldCountries.map(([name, d]) => {
          const n = byName.get(name)
          const share = n ? n / max : 0
          return (
            <path
              key={name}
              d={d}
              onMouseMove={(e) => {
                const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
                setHover({ name, x: e.clientX - r.left, y: e.clientY - r.top })
              }}
              onClick={n ? () => navigate(withFlags(`/detect/threats?country=${encodeURIComponent(name)}${range && range.id !== 'custom' ? `&range=${range.id}` : ''}`)) : undefined}
              className="transition-[fill-opacity,filter] duration-150 hover:brightness-125"
              style={{
                fill: n ? 'var(--chart-3)' : 'var(--chart-1)',
                fillOpacity: n ? 0.35 + share * 0.65 : 0.55,
                stroke: 'var(--surface-page)',
                strokeWidth: 0.5,
                cursor: n ? 'pointer' : 'default',
              }}
            >
              <title>{n ? `${name}: ${formatNumber(n)} threats` : name}</title>
            </path>
          )
        })}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-tooltip px-3 py-2 text-xs shadow-tooltip" style={{ left: hover.x, top: hover.y - 8 }}>
          <p className="font-medium text-fg">{hover.name}</p>
          <p className="text-fg-secondary">{hoverCount ? `${formatNumber(hoverCount)} threats · click to view` : 'No threats from here'}</p>
        </div>
      )}
      <div className="mt-4 flex items-center gap-4 text-xs text-fg-muted">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: 'var(--chart-3)' }} /> Threat origin (darker = more)
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm opacity-60" style={{ background: 'var(--chart-1)' }} /> No threats
        </span>
      </div>
    </div>
  )
}
