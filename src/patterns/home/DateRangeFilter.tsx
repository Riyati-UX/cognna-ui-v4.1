import { ArrowDown01Icon, Calendar03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Popover } from '@/components/ui/Popover'
import { DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { dateRanges, type DateRange } from '@/mocks/data/home'

/**
 * Figma: "Date filter" trigger + "Drop list / Menu / Time range" (221:23452, 220 wide).
 * The range applies to every KPI, the score and the insights.
 */
export function DateRangeFilter({ value, onChange }: { value: DateRange; onChange: (r: DateRange) => void }) {
  const current = dateRanges.find((r) => r.id === value)!
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
          className={cn(
            'flex h-10 items-center gap-2 whitespace-nowrap rounded-md px-4 transition-colors hover:bg-control-hover',
            open && 'bg-[var(--ui-control)]',
          )}
        >
          <Icon icon={Calendar03Icon} size={20} />
          <span className="text-xs font-medium">Date:</span>
          <span className="text-xs text-link">{current.label}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform duration-200', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={220} label="Date range" className="animate-pop origin-top-right">
          {dateRanges.map((r) => {
            const selected = r.id === value
            return (
              <button
                key={r.id}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChange(r.id)
                  close()
                }}
                className={cn(
                  'flex h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm transition-colors hover:bg-control-hover',
                  selected && 'bg-selected font-medium',
                )}
              >
                <span className="flex-1">{r.label}</span>
                {selected && <Icon icon={Tick02Icon} size={16} />}
              </button>
            )
          })}
        </DropListPanel>
      )}
    </Popover>
  )
}
