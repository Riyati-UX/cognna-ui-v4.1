import { Fragment } from 'react'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

export const huntSteps = [
  { id: 'rules', label: 'Rules' },
  { id: 'hosts', label: 'Hosts' },
  { id: 'config', label: 'Configurations' },
] as const
export type HuntStepId = (typeof huntSteps)[number]['id']

/**
 * Figma: "Pattern / Investigate / Hunt steps" (349:111697) — DS Stepper, horizontal, 3 steps:
 * Rules → Hosts → Configurations. Completed steps show a check and can be revisited (`freeNav`: every step).
 * Shared by Start hunt and the scheduled hunt view (/investigate/scheduled-hunts/:id[/hosts|/configurations]).
 */
export function HuntSteps({ current, onStep, freeNav }: { current: HuntStepId; onStep?: (s: HuntStepId) => void; /** Any step can be opened (viewing a saved / scheduled hunt). */ freeNav?: boolean }) {
  const idx = huntSteps.findIndex((s) => s.id === current)
  return (
    <nav aria-label="Hunt steps" className="flex justify-center rounded-lg border border-line bg-card px-6 py-4">
      <ol className="flex w-[720px] items-start gap-2">
        {huntSteps.map((s, i) => {
          const status = i < idx ? 'completed' : i === idx ? 'current' : 'upcoming'
          const name = `Step ${i + 1} of ${huntSteps.length}: ${s.label}, ${status}`
          const inner = (
            <>
              <span
                aria-hidden
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium transition-colors',
                  status === 'completed' && 'bg-[var(--feedback-success-solid)] text-page',
                  status === 'current' && 'border-2 border-[var(--tone-blue-border)] bg-primary text-fg',
                  status === 'upcoming' && 'border border-line-strong bg-inset text-fg-muted',
                )}
              >
                {status === 'completed' ? <Icon icon={Tick02Icon} size={16} strokeWidth={2} /> : i + 1}
              </span>
              <span className={cn('flex min-h-8 items-center text-sm whitespace-nowrap', status === 'current' ? 'font-bold text-fg' : status === 'completed' ? 'font-medium text-fg' : 'font-medium text-fg-muted')}>
                {s.label}
              </span>
            </>
          )
          return (
            <Fragment key={s.id}>
              {i > 0 && (
                <li aria-hidden className="flex h-12 min-w-6 flex-1 items-center px-1">
                  <span className={cn('h-0.5 w-full rounded-full', i <= idx ? 'bg-[var(--feedback-success-solid)]' : 'bg-line-strong')} />
                </li>
              )}
              <li aria-current={status === 'current' ? 'step' : undefined}>
                {(status === 'completed' || (freeNav && status === 'upcoming')) && onStep ? (
                  <button type="button" aria-label={name} onClick={() => onStep(s.id)} className="flex items-start gap-3 rounded-md p-2 transition-colors hover:bg-control-hover">
                    {inner}
                  </button>
                ) : (
                  <span aria-label={name} className="flex items-start gap-3 p-2">
                    {inner}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
