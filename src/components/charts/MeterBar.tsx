import { useDrawIn } from '@/lib/motion'

/**
 * Figma: "Chart / Meter" (2944:1669). One horizontal track split by share, 4 px gaps,
 * radius full. Motion: segments grow left → right one after another.
 */
export function MeterBar({
  data,
  label,
  animateKey,
}: {
  data: { key: string; label: string; value: number; color: string }[]
  label: string
  animateKey?: unknown
}) {
  const p = useDrawIn(900, 150, animateKey)
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const starts = data.map((_, i) => data.slice(0, i).reduce((s, d) => s + d.value, 0) / total)
  return (
    <div
      role="img"
      aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
      className="flex h-2 w-full gap-1"
    >
      {data.map((d, i) => {
        const share = d.value / total
        const start = starts[i]
        const local = Math.max(0, Math.min(1, (p - start) / share))
        return (
          <span
            key={d.key}
            className="h-full origin-left rounded-full"
            style={{ flexGrow: d.value, background: d.color, transform: `scaleX(${local})` }}
          />
        )
      })}
    </div>
  )
}
