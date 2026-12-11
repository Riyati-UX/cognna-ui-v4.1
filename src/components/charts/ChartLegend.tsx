import { cn } from '@/lib/cn'
import { formatCompact } from '@/lib/motion'

/**
 * Figma: "Chart / Legend" Layout=Horizontal (140:18645) + "Chart / Legend item" (140:18474).
 * Swatch + label + value, so colour is never the only key. Hovering an item highlights
 * the matching series (State=Hover); other items dim.
 */
export function ChartLegend({
  items,
  active,
  onActiveChange,
  className,
  layout = 'horizontal',
}: {
  layout?: 'horizontal' | 'vertical'
  items: { key: string; label: string; value?: number | string; color: string }[]
  active?: string | null
  onActiveChange?: (key: string | null) => void
  className?: string
}) {
  return (
    <ul className={cn(layout === 'vertical' ? 'flex w-[200px] flex-col gap-3' : 'flex w-full flex-wrap items-center gap-x-4 gap-y-2', className)}>
      {items.map((it, i) => (
        <li
          key={it.key}
          className="animate-enter stagger"
          style={{ ['--i' as string]: i + 4 }}
          onMouseEnter={() => onActiveChange?.(it.key)}
          onMouseLeave={() => onActiveChange?.(null)}
        >
          <span
            className={cn(
              'flex items-center gap-2 text-xs transition-opacity duration-200',
              layout === 'vertical' && 'w-full',
              active && active !== it.key && 'opacity-40',
            )}
          >
            <span className="size-2 rounded-full" style={{ background: it.color }} aria-hidden />
            <span
              className={cn(
                'max-w-[200px] truncate',
                layout === 'vertical' && 'flex-1',
                active === it.key ? 'font-medium text-fg' : 'text-fg-muted',
              )}
            >
              {it.label}
            </span>
            {it.value !== undefined && (
              <span className="pl-2 font-medium text-fg">
                {typeof it.value === 'number' ? formatCompact(it.value) : it.value}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
