import { useState, type ReactNode } from 'react'
import { ArrowDown01Icon, Calendar03Icon, FileExportIcon, GridTableIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { DropListDivider, DropListGroupLabel, DropListItem, DropListPanel, DropListSearch } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { AnchoredMenu } from '@/patterns/vulnerability/AnchoredMenu'

/**
 * Table Block toolbar menus shared by Hunt results, Hit detections and Log Discovery.
 * Menus are portalled (AnchoredMenu) so the Table Block's rounded overflow never clips them.
 */

const triggerCls = (open: boolean) =>
  cn('flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors hover:bg-control-hover disabled:opacity-50', open && 'bg-control')

/** Figma: "Drop list / Panel" · Export as [3] / [7] — PDF, CSV. */
export function ExportMenu({ onExport, disabled, formats = ['PDF', 'CSV'] }: { onExport: (format: string) => void; disabled?: boolean; formats?: string[] }) {
  return (
    <AnchoredMenu
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={disabled} className={triggerCls(open)}>
          <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="animate-pop origin-top-right">
          <DropListPanel width={260} label="Export as">
            {formats.map((f) => (
              <DropListItem
                key={f}
                label={f}
                onSelect={() => {
                  close()
                  onExport(f)
                }}
              />
            ))}
          </DropListPanel>
        </div>
      )}
    </AnchoredMenu>
  )
}

export interface ColumnDef {
  key: string
  label: string
  /** Can't be hidden (ID, title). */
  locked?: boolean
}

/** Figma: "Drop list / Menu / Table columns" [3.1] — Manage table columns, search, checkboxes, n/total. */
export function ColumnsMenu({ columns, hidden, onChange, disabled }: { columns: ColumnDef[]; hidden: string[]; onChange: (h: string[]) => void; disabled?: boolean }) {
  return (
    <AnchoredMenu
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-label="Manage table columns" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} disabled={disabled} className={triggerCls(open)}>
          <Icon icon={GridTableIcon} size={20} /> <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {() => <ColumnsPanel columns={columns} hidden={hidden} onChange={onChange} />}
    </AnchoredMenu>
  )
}

export function ColumnsPanel({ columns, hidden, onChange }: { columns: ColumnDef[]; hidden: string[]; onChange: (h: string[]) => void }) {
  const [q, setQ] = useState('')
  const shown = columns.filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="animate-pop origin-top-right">
      <DropListPanel width={240} label="Manage table columns" role="dialog">
        <DropListGroupLabel>
          <span className="flex w-full justify-between">
            Manage table columns
            <span>
              {columns.length - hidden.length}/{columns.length}
            </span>
          </span>
        </DropListGroupLabel>
        <DropListSearch value={q} onChange={setQ} placeholder="Search columns" />
        <DropListDivider />
        <div className="max-h-72 overflow-y-auto">
          {shown.length === 0 && <p className="px-2 py-3 text-xs text-fg-muted">No columns match “{q}”.</p>}
          {shown.map((c) => (
            <DropListItem
              key={c.key}
              label={c.label}
              selection="checkbox"
              checked={!hidden.includes(c.key)}
              disabled={c.locked}
              onSelect={() => onChange(hidden.includes(c.key) ? hidden.filter((h) => h !== c.key) : [...hidden, c.key])}
            />
          ))}
        </div>
      </DropListPanel>
    </div>
  )
}

export type RangeId = '7d' | '30d' | '60d' | '90d'
export const ranges: { id: RangeId; label: string; days: number }[] = [
  { id: '7d', label: 'Last 7 days', days: 7 },
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '60d', label: 'Last 60 days', days: 60 },
  { id: '90d', label: 'Last 90 days', days: 90 },
]
export const isRange = (v: string | null): v is RangeId => ranges.some((r) => r.id === v)
export const inRange = (iso: string, r: RangeId) => Date.now() - new Date(iso).getTime() <= ranges.find((x) => x.id === r)!.days * 86_400_000

/** Figma: "Date filter" + "Drop list / Menu / Time range" [3.2] (220 wide). */
export function DateRangeMenu({ value, onChange, disabled }: { value: RangeId; onChange: (r: RangeId) => void; disabled?: boolean }) {
  const current = ranges.find((r) => r.id === value)!
  return (
    <AnchoredMenu
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={disabled} className={cn(triggerCls(open), 'px-4')}>
          <Icon icon={Calendar03Icon} size={20} />
          <span>Date:</span>
          <span className="font-normal text-link">{current.label}</span>
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="animate-pop origin-top-right">
          <DropListPanel width={220} label="Date range">
            {ranges.map((r) => (
              <button
                key={r.id}
                type="button"
                role="menuitemradio"
                aria-checked={r.id === value}
                onClick={() => {
                  onChange(r.id)
                  close()
                }}
                className={cn('flex h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm transition-colors hover:bg-control-hover', r.id === value && 'bg-selected font-medium')}
              >
                <span className="flex-1">{r.label}</span>
                {r.id === value && <Icon icon={Tick02Icon} size={16} />}
              </button>
            ))}
          </DropListPanel>
        </div>
      )}
    </AnchoredMenu>
  )
}

/** Divider-separated toolbar group (Figma toolbar actions have a 1px divider left of each). */
export function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className="flex items-center divide-x divide-line [&>*]:pl-1">{children}</div>
}
