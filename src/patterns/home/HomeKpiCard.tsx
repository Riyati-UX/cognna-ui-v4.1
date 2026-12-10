import { forwardRef } from 'react'
import {
  Briefcase01Icon,
  Briefcase02Icon,
  Bug01Icon,
  Bug02Icon,
  Database01Icon,
  ServerStack01Icon,
  Shield02Icon,
  SoftwareIcon,
} from '@hugeicons/core-free-icons'
import { AnimatedNumber } from '@/components/charts/AnimatedNumber'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { HomeKpi, HomeKpiId } from '@/mocks/data/home'

const kpiIcons: Record<HomeKpiId, IconSvgElement> = {
  'raw-telemetry': Database01Icon,
  'new-threats': Bug01Icon,
  'new-cases': Briefcase01Icon,
  'new-vulnerabilities': Shield02Icon,
  'assets-at-risk': ServerStack01Icon,
  'potential-threats': Bug02Icon,
  'active-cases': Briefcase02Icon,
  'top-software': SoftwareIcon,
}

const shell =
  'relative flex w-full flex-col gap-2 overflow-hidden rounded-xl border border-[var(--tone-blue-border)] bg-alpha-50 p-4 text-left backdrop-blur-[6px]'

function Header({ kpi }: { kpi: Pick<HomeKpi, 'id' | 'label'> }) {
  return (
    <span className="flex w-full items-start gap-2">
      <span className="flex-1 text-sm text-fg-muted">{kpi.label}</span>
      <span className="grid size-7 place-items-center rounded-md bg-[var(--tone-blue-bg)] text-[var(--tone-blue-fg)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-6deg]">
        <Icon icon={kpiIcons[kpi.id]} size={16} />
      </span>
    </span>
  )
}

function Accent({ on }: { on?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'absolute inset-x-[-1px] bottom-[-1px] h-0.5 origin-center transition-transform duration-500',
        on ? 'scale-x-100' : 'scale-x-75 group-hover:scale-x-100',
      )}
      style={{ background: 'var(--kpi-accent)' }}
    />
  )
}

/**
 * Figma: "KPI Card" on Home (2986:140441, instances "KPI · Raw Telemetry" …).
 * Whole card is the trigger of its chart Popover (aria-haspopup=dialog).
 * Motion: value counts up (staggered per card), card lifts on hover, accent line widens,
 * open state keeps the brand border.
 */
export const HomeKpiCard = forwardRef<
  HTMLButtonElement,
  { kpi: HomeKpi; index: number; open: boolean; onToggle: () => void }
>(function HomeKpiCard({ kpi, index, open, onToggle }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onToggle}
      className={cn(
        shell,
        'group lift animate-enter stagger cursor-pointer outline-none hover:border-[var(--tone-blue-solid)] hover:bg-[var(--surface-hover-wash)] focus-visible:ring-2 focus-visible:ring-line-focus',
        open && 'border-[var(--tone-blue-solid)] bg-[var(--surface-hover-wash)]',
      )}
      style={{ ['--i' as string]: index }}
    >
      <Header kpi={kpi} />
      <AnimatedNumber value={kpi.value} delay={200 + index * 70} className="text-3xl font-bold" />
      <span className="text-sm text-fg-muted">{kpi.caption}</span>
      <Accent on={open} />
    </button>
  )
})

/** Loading: header stays, value is a skeleton bar (Figma [1.4]). */
export function HomeKpiCardSkeleton({ kpi }: { kpi: Pick<HomeKpi, 'id' | 'label'> }) {
  return (
    <div className={shell} aria-busy>
      <Header kpi={kpi} />
      <span className="skeleton my-2 h-6 w-20" />
      <Accent />
    </div>
  )
}

/** Error: "—" + "Couldn't load" (Figma [1.6]); the section retry lives in the hero. */
export function HomeKpiCardError({ kpi }: { kpi: Pick<HomeKpi, 'id' | 'label'> }) {
  return (
    <div className={shell}>
      <Header kpi={kpi} />
      <span className="text-3xl font-bold">—</span>
      <span className="text-sm text-fg-muted">Couldn’t load</span>
      <Accent />
    </div>
  )
}
