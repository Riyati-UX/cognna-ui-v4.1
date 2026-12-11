import type { ReactNode } from 'react'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'

/**
 * Figma: the empty / unavailable / access-denied cards on the API pages ("Keys · State=Empty" 139:16246,
 * "Usage · Data unavailable" 139:17114, "Access denied" 139:17560): bordered alpha-50 card, centred
 * illustration tile, title, body (≤ 2 lines), optional action.
 */
export function ApiStateCard({ icon, title, children, action }: { icon: IconSvgElement; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section role="status" className="animate-enter flex flex-col items-center gap-4 rounded-2xl border border-line-brand bg-alpha-50 px-10 py-10 text-center">
      <span className="relative grid size-20 place-items-center rounded-full bg-inset text-fg-secondary">
        <span className="absolute inset-3 rounded-full border border-dashed border-line-strong" aria-hidden />
        <Icon icon={icon} size={28} />
      </span>
      <h2 className="text-base font-medium">{title}</h2>
      <div className="max-w-[820px] text-sm text-fg-secondary">{children}</div>
      {action}
    </section>
  )
}
