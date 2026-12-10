import { asset } from '@/lib/asset'
/**
 * Figma: "Platform Pages Background" (locked inside Main Platform Layout).
 * 1440×1021 artwork centred in the page: blue gradient glow (color-dodge) + dotted pattern at 40%.
 * Assets: /public/brand/platform-bg-gradient.svg, /public/brand/platform-bg-pattern.png (from Figma).
 */
export function PlatformBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[1021px] w-[1440px] -translate-x-1/2 -translate-y-1/2">
        <div className="absolute top-[304.5px] left-[346px] h-[529px] w-[747px] mix-blend-color-dodge">
          <div className="absolute inset-[-48.39%_-34.27%]">
            <img
              src={asset('brand/platform-bg-gradient.svg')}
              alt=""
              className="block size-full max-w-none"
            />
          </div>
        </div>
        <div
          className="absolute top-[170px] left-[120px] h-[792px] w-[1200px] rotate-180 rounded-[10px] opacity-40"
          style={{
            backgroundImage: `url(${asset('brand/platform-bg-pattern.png')})`,
            backgroundSize: '400px 300px',
          }}
        />
      </div>
    </div>
  )
}
