import { useEffect, useRef, useState } from 'react'

/**
 * Motion helpers shared by every animated component (charts, counters, panels).
 * Rules: animate transform / opacity / stroke-dashoffset only, ease-out, 400–1200 ms,
 * and honour prefers-reduced-motion (values jump to their end state).
 */

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
export const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

/**
 * Tween a number from its previous value to `target` (0 on first mount).
 * Re-runs whenever `target` changes, so filters and date ranges animate too.
 */
export function useTween(target: number, { duration = 1200, delay = 0, ease = easeOutExpo } = {}) {
  const reduced = prefersReducedMotion()
  const [value, setValue] = useState(() => (reduced ? target : 0))
  const from = useRef(value)

  useEffect(() => {
    if (reduced) return
    const start = from.current
    let raf = 0
    let t0 = 0
    const step = (now: number) => {
      if (!t0) t0 = now
      const p = Math.min(1, Math.max(0, (now - t0 - delay) / duration))
      const v = start + (target - start) * ease(p)
      from.current = v
      setValue(v)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, delay, ease, reduced])

  return reduced ? target : value
}

/** 0 → 1 progress that plays after mount and again whenever `key` changes (chart draw-in). */
export function useDrawIn(duration = 1000, delay = 0, key?: unknown) {
  const reduced = prefersReducedMotion()
  const [state, setState] = useState<{ key: unknown; p: number }>({ key, p: 0 })

  useEffect(() => {
    if (reduced) return
    let raf = 0
    let t0 = 0
    const step = (now: number) => {
      if (!t0) t0 = now
      const x = Math.min(1, Math.max(0, (now - t0 - delay) / duration))
      setState({ key, p: easeOutCubic(x) })
      if (x < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [duration, delay, key, reduced])

  if (reduced) return 1
  return state.key === key ? state.p : 0
}

/** Format a tweened number the same way as its final value (keeps decimals stable). */
export function formatCompact(v: number) {
  const abs = Math.abs(v)
  if (abs >= 1e9) return `${(v / 1e9).toFixed(1).replace(/\.0$/, '')}B`
  if (abs >= 1e6) return `${(v / 1e6).toFixed(abs >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`
  if (abs >= 1e4) return `${(v / 1e3).toFixed(0)}K`
  return Math.round(v).toLocaleString('en-US')
}
