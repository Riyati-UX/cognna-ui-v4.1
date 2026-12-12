import type { ComponentProps } from 'react'
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import type { Tone } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { ruleRequestStatuses, type RuleRequestStatus } from '@/mocks/detect/customDetections'
import { AnchoredMenu } from '@/patterns/users/AnchoredMenu'

export const ruleStatusTone: Record<RuleRequestStatus, Tone> = {
  Requested: 'blue',
  'In Progress': 'yellow',
  Active: 'green',
  Declined: 'red',
}

/** Status badge (Outline + Dot) with a chevron — the trigger of the status menu on a rule request row. */
export function RuleStatusBadge({
  status,
  open,
  interactive = true,
  ...rest
}: { status: RuleRequestStatus; open?: boolean; interactive?: boolean } & ComponentProps<'button'>) {
  const tone = ruleStatusTone[status]
  const cls = cn(
    'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-sm font-medium whitespace-nowrap transition-[filter]',
    interactive && 'hover:brightness-125 focus-visible:ring-2 focus-visible:ring-line-focus focus-visible:outline-none',
  )
  const style = {
    color: `var(--tone-${tone}-fg)`,
    background: `var(--tone-${tone}-bg)`,
    borderColor: `var(--tone-${tone}-border)`,
  }
  const inner = (
    <>
      <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} aria-hidden />
      {status}
      {interactive && <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />}
    </>
  )
  if (!interactive) return <span className={cls} style={style}>{inner}</span>
  return (
    <button type="button" className={cls} style={style} aria-haspopup="menu" aria-expanded={open} {...rest}>
      {inner}
    </button>
  )
}

/** Figma: "[2.1]. Status menu" (333:8677) — Drop list / Panel, 260 wide, current status checked. */
export function RuleStatusMenuPanel({ value, onSelect }: { value: RuleRequestStatus; onSelect: (s: RuleRequestStatus) => void }) {
  return (
    <DropListPanel width={260} label="Change status">
      {ruleRequestStatuses.map((s) => {
        const selected = s === value
        return (
          <button
            key={s}
            type="button"
            role="menuitem"
            aria-current={selected || undefined}
            onClick={() => onSelect(s)}
            className={cn(
              'flex h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover',
              selected && 'bg-selected',
            )}
          >
            <span className="flex-1">{s}</span>
            {selected && <Icon icon={Tick02Icon} size={16} className="text-fg-secondary" />}
          </button>
        )
      })}
    </DropListPanel>
  )
}

/** Status cell: badge trigger + anchored status menu; the change saves immediately. */
export function RuleStatusMenu({
  value,
  onChange,
  name,
}: {
  value: RuleRequestStatus
  onChange: (s: RuleRequestStatus) => void
  name: string
}) {
  return (
    <AnchoredMenu
      estimatedHeight={180}
      trigger={({ open, toggle, anchorRef }) => (
        <RuleStatusBadge
          ref={anchorRef}
          status={value}
          open={open}
          aria-label={`Status of ${name}: ${value}. Change status`}
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
        />
      )}
    >
      {({ close }) => (
        <RuleStatusMenuPanel
          value={value}
          onSelect={(s) => {
            close()
            if (s !== value) onChange(s)
          }}
        />
      )}
    </AnchoredMenu>
  )
}
