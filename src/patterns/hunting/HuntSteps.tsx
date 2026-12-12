import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

export type HuntStep = 'rules' | 'hosts' | 'configurations'
const steps: { id: HuntStep; label: string }[] = [
  { id: 'rules', label: 'Rules' },
  { id: 'hosts', label: 'Hosts' },
  { id: 'configurations', label: 'Configurations' },
]

/**
 * Figma: "Pattern / Investigate / Hunt steps" — Rules → Hosts → Configurations. Done steps show a green
 * check and a green connector, the current one is a primary circle, later ones are outlined. Steps are links.
 */
export function HuntSteps({ current, onStep }: { current: HuntStep; onStep: (s: HuntStep) => void }) {
  const idx = steps.findIndex((s) => s.id === current)
  return (
    <nav aria-label="Hunt steps" className="flex h-[82px] items-center justify-center rounded-[var(--card-radius)] border border-line bg-card px-6">
      <ol className="flex items-center gap-5">
        {steps.map((s, i) => {
          const done = i < idx
          const on = i === idx
          return (
            <li key={s.id} className="flex items-center gap-5">
              {i > 0 && <span aria-hidden className={cn('h-0.5 w-[154px]', i <= idx ? 'bg-[var(--tone-green-solid)]' : 'bg-line-strong')} />}
              <button type="button" aria-current={on ? 'step' : undefined} onClick={() => onStep(s.id)} className="flex items-center gap-3 rounded-md">
                <span
                  className={cn(
                    'grid size-8 place-items-center rounded-full text-sm font-medium',
                    done ? 'bg-[var(--tone-green-solid)] text-fg' : on ? 'border-2 border-line-focus bg-primary text-fg' : 'border border-line-strong text-fg-secondary',
                  )}
                >
                  {done ? <Icon icon={Tick02Icon} size={16} strokeWidth={2} /> : i + 1}
                </span>
                <span className={cn('text-sm', on ? 'font-bold text-fg' : done ? 'font-medium text-fg' : 'text-fg-secondary')}>{s.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
