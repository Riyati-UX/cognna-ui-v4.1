import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { Status } from '@/mocks/types'

/** Figma: "Badge" (2632:6291). Style Outline/Solid/Soft × Colour × Size 24/28/32. */
export type Tone = 'gray' | 'blue' | 'cyan' | 'green' | 'yellow' | 'orange' | 'red' | 'violet'
type Size = 24 | 28 | 32

const sizeCls: Record<Size, string> = {
  24: 'h-6 px-2 text-xs',
  28: 'h-7 px-2.5 text-xs',
  32: 'h-8 px-3 text-sm',
}

export function Badge({
  tone = 'gray',
  size = 24,
  dot,
  children,
}: {
  tone?: Tone
  size?: Size
  dot?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap',
        sizeCls[size],
      )}
      style={{
        color: `var(--tone-${tone}-fg)`,
        background: `var(--tone-${tone}-bg)`,
        borderColor: `var(--tone-${tone}-border)`,
      }}
    >
      {dot && (
        <span
          className="size-1.5 rounded-full"
          style={{ background: `var(--tone-${tone}-solid)` }}
          aria-hidden
        />
      )}
      {children}
    </span>
  )
}

/** Status rule from the DS: Outline + Dot, colour per status. */
const statusMap: Record<Status, { tone: Tone; label: string }> = {
  open: { tone: 'blue', label: 'Open' },
  in_progress: { tone: 'blue', label: 'In progress' },
  pending: { tone: 'yellow', label: 'Pending' },
  on_hold: { tone: 'orange', label: 'On hold' },
  completed: { tone: 'green', label: 'Completed' },
  closed: { tone: 'gray', label: 'Closed' },
}

export function StatusBadge({ status }: { status: Status }) {
  const s = statusMap[status]
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  )
}
