import { ArrowDown01Icon, FileExportIcon } from '@hugeicons/core-free-icons'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'

export type ExportFormat = 'PDF' | 'CSV'

/** Figma: "[3.2]. Export as" (335:11182) / "[6]. Export as" (341:13784) — Drop list / Panel 260 wide: PDF · CSV. */
export function ExportAsPanel({ onSelect }: { onSelect: (f: ExportFormat) => void }) {
  return (
    <DropListPanel width={260} label="Export as" className="animate-pop origin-top-right">
      <DropListItem label="PDF" onSelect={() => onSelect('PDF')} />
      <DropListItem label="CSV" onSelect={() => onSelect('CSV')} />
    </DropListPanel>
  )
}

/** Toolbar "Export ▾" trigger + Export as menu. `variant="outline"` = the bordered Export button of a details header. */
export function ExportMenu({
  onExport,
  disabled,
  busy,
  variant = 'toolbar',
}: {
  onExport: (f: ExportFormat) => void
  disabled?: boolean
  busy?: boolean
  variant?: 'toolbar' | 'outline'
}) {
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          disabled={disabled || busy}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-busy={busy || undefined}
          className={cn(
            'inline-flex items-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            variant === 'toolbar'
              ? cn('h-10 px-3 text-xs hover:bg-control-hover', open && 'bg-control-hover')
              : cn('h-12 border border-[var(--tone-blue-solid)] px-6 text-sm hover:bg-control-hover', open && 'bg-control-hover'),
          )}
        >
          {variant === 'toolbar' && <Icon icon={FileExportIcon} size={20} />}
          Export
          {variant === 'toolbar' ? (
            <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
          ) : (
            <Icon icon={FileExportIcon} size={20} />
          )}
        </button>
      )}
    >
      {({ close }) => (
        <ExportAsPanel
          onSelect={(f) => {
            close()
            onExport(f)
          }}
        />
      )}
    </Popover>
  )
}
