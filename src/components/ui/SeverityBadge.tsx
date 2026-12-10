import { AlertOctagon, AlertTriangle, ArrowDownCircle, Info, ShieldAlert } from 'lucide-react'
import type { Severity } from '@/mocks/types'

/** Figma: "Badge / Severity" (4687:88687). Each level has its own icon. Size 28 / 32. */
const config: Record<Severity, { label: string; Icon: typeof Info }> = {
  critical: { label: 'Critical', Icon: AlertOctagon },
  high: { label: 'High', Icon: ShieldAlert },
  medium: { label: 'Medium', Icon: AlertTriangle },
  low: { label: 'Low', Icon: ArrowDownCircle },
  info: { label: 'Info', Icon: Info },
}

export function SeverityBadge({ level, size = 28 }: { level: Severity; size?: 28 | 32 }) {
  const { label, Icon } = config[level]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 text-xs font-medium ${size === 28 ? 'h-7' : 'h-8'}`}
      style={{ color: `var(--severity-${level}-fg)`, borderColor: `var(--severity-${level}-border)` }}
    >
      <Icon className="size-4" style={{ color: `var(--severity-${level}-solid)` }} strokeWidth={1.75} aria-hidden />
      {label}
    </span>
  )
}
