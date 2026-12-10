import {
  Alert02Icon,
  AlertCircleIcon,
  ArrowDown02Icon,
  InformationCircleIcon,
  ShieldEnergyIcon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from './Icon'
import type { Severity } from '@/mocks/types'

/** Figma: "Badge / Severity" (4687:88687). Each level has its own icon. Size 28 / 32. */
// TODO: swap to the exact per-level icons from "Badge / Severity" when that pattern is implemented.
const config: Record<Severity, { label: string; icon: IconSvgElement }> = {
  critical: { label: 'Critical', icon: AlertCircleIcon },
  high: { label: 'High', icon: ShieldEnergyIcon },
  medium: { label: 'Medium', icon: Alert02Icon },
  low: { label: 'Low', icon: ArrowDown02Icon },
  info: { label: 'Info', icon: InformationCircleIcon },
}

export function SeverityBadge({ level, size = 28 }: { level: Severity; size?: 28 | 32 }) {
  const { label, icon } = config[level]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 text-xs font-medium ${size === 28 ? 'h-7' : 'h-8'}`}
      style={{
        color: `var(--severity-${level}-fg)`,
        borderColor: `var(--severity-${level}-border)`,
      }}
    >
      <span style={{ color: `var(--severity-${level}-solid)` }}>
        <Icon icon={icon} size={16} />
      </span>
      {label}
    </span>
  )
}
