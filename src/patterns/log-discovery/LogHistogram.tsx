import { useState } from 'react'
import type { LogSearchResult } from '@/mocks/investigate/logs'
import { cn } from '@/lib/cn'

const fmtTick = (iso: string, spanMs: number) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return spanMs <= 86_400_000 ? `${p(d.getHours())}:${p(d.getMinutes())}` : `${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()}`
}

/**
 * Event timeline (Chart / Column, single series): events per bucket over the selected range.
 * Hover shows the bucket range + count; bars grow from the baseline. Loading = skeleton bars.
 */
export function LogHistogram({ data, loading, total }: { data?: LogSearchResult['buckets']; loading?: boolean; total?: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const buckets = data ?? []
  const max = Math.max(1, ...buckets.map((b) => b.count))
  const span = buckets.length ? new Date(buckets[buckets.length - 1].end).getTime() - new Date(buckets[0].start).getTime() : 0
  const step = Math.max(1, Math.ceil(buckets.length / 8))
  const h = hover !== null ? buckets[hover] : null
  const empty = !loading && !buckets.some((b) => b.count > 0)

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-[var(--table-border)] bg-alpha-50 px-5 py-4" aria-label="Event timeline">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-medium">
          Events {!loading && total !== undefined && <span className="font-normal text-fg-secondary">( {total.toLocaleString('en-US')} )</span>}
        </h2>
        <span className="text-xs text-fg-muted" aria-live="polite">
          {h ? `${fmtTick(h.start, span)} – ${fmtTick(h.end, span)} · ${h.count} events` : empty ? '' : 'Hover a bar for details'}
        </span>
      </div>
      <div className="flex gap-2">
        <div className="flex w-8 shrink-0 flex-col items-end justify-between text-xs text-[var(--chart-axis)]" aria-hidden>
          <span>{loading || empty ? '' : max}</span>
          <span>{loading || empty || max < 2 ? '' : Math.round(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <div
            className="relative flex h-[120px] items-end gap-[3px] border-b border-[var(--chart-grid)]"
            role="img"
            aria-label={loading ? 'Loading timeline' : `Events per interval: ${buckets.map((b) => b.count).join(', ')}`}
            onMouseLeave={() => setHover(null)}
          >
            {empty && <p className="absolute inset-0 grid place-items-center text-sm text-fg-muted">No events in this time range</p>}
            {loading
              ? Array.from({ length: 24 }, (_, i) => <div key={i} className="skeleton flex-1 rounded-t-sm" style={{ height: `${25 + ((i * 37) % 70)}%`, animationDelay: `${i * 40}ms` }} />)
              : buckets.map((b, i) => (
                  <div key={b.start} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
                    <div
                      className={cn('animate-enter w-full rounded-t-sm bg-[var(--chart-1)] transition-opacity', hover !== null && hover !== i && 'opacity-40')}
                      style={{ height: b.count ? `${Math.max(3, (b.count / max) * 100)}%` : 0, ['--i' as string]: Math.min(i, 20) }}
                    />
                  </div>
                ))}
          </div>
          <div className="flex justify-between text-xs text-[var(--chart-axis)]" aria-hidden>
            {!loading && buckets.filter((_, i) => i % step === 0).map((b) => <span key={b.start}>{fmtTick(b.start, span)}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}
