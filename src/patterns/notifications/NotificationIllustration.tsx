import { asset } from '@/lib/asset'

const parts: { src: string; left: number; top: number; w: number; h: number; inset: string; rotate?: number }[] = [
  { src: 'base', left: 0, top: 15.83, w: 141.859, h: 108.408, inset: '0' },
  { src: 'bell', left: 57.37, top: 3.03, w: 35.703, h: 35.211, inset: '-2.84% 0' },
  { src: 'card-bottom', left: 39.1, top: 93.89, w: 76.953, h: 30.886, inset: '-35.62% -28.59% -106.85% -28.59%' },
  { src: 'card-top', left: 30.94, top: 45.71, w: 91.145, h: 40.183, inset: '-27.37% -24.14% -82.12% -24.14%' },
  { src: 'spark-1', left: 91.27, top: 0, w: 1.72, h: 3.906, inset: '-23% -60%', rotate: 0 },
  { src: 'spark-2', left: 94.68, top: 2.48, w: 6.759, h: 7.306, inset: '0' },
]

/**
 * Figma: "Illustration / Notifications" (41:5128), dark rebuild, native 142 × 125. Empty states of the
 * Notification center and Home › Notifications. Parts exported from Figma (public/illustrations).
 * Motion: the bell swings once when it appears.
 */
export function NotificationIllustration({ scale = 1 }: { scale?: number }) {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: 141.859 * scale, height: 124.78 * scale }}>
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: 141.859, height: 124.78, transform: `scale(${scale})` }}>
        {parts.map((p) => (
          <div
            key={p.src}
            className={p.src === 'bell' ? 'absolute origin-top animate-[bell-swing_1.2s_var(--ease-out-expo)_300ms_both]' : 'absolute'}
            style={{ left: p.left, top: p.top, width: p.w, height: p.h }}
          >
            <div className="absolute" style={{ inset: p.inset }}>
              <img src={asset(`illustrations/notifications/${p.src}.svg`)} alt="" className="block size-full max-w-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
