import { asset } from '@/lib/asset'
import { cn } from '@/lib/cn'

/**
 * Figma: "AI avatar" (212:25493) — brand-blue disc with the Cognna mark and a conic
 * light sweep (mix-blend hard-light). The sweep rotates slowly so the assistant feels alive;
 * `busy` speeds it up while Cognna AI is thinking.
 */
export function AiAvatar({ size = 48, busy = false, className }: { size?: number; busy?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--cognna-brand-digital-blue)]', className)}
      style={{ width: size, height: size }}
    >
      <span
        className="absolute inset-[-40%] mix-blend-hard-light"
        style={{
          background:
            'conic-gradient(from 90deg, var(--ai-sweep-strong) 0%, var(--ai-sweep-weak) 23%, transparent 46%, transparent 100%)',
          animation: `conic-spin ${busy ? 1.2 : 6}s linear infinite`,
        }}
      />
      <img
        src={asset('brand/cognna-ai-mark.svg')}
        alt=""
        className="relative"
        style={{ width: size * 0.5, height: size * 0.53 }}
      />
    </span>
  )
}
