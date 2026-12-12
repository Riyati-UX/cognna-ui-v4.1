import { useState } from 'react'
import {
  ArrowDown01Icon,
  FileExportIcon,
  Layout3ColumnIcon,
  PencilEdit02Icon,
  PlusSignIcon,
  Tick02Icon,
} from '@hugeicons/core-free-icons'
import {
  DropListDivider,
  DropListGroupLabel,
  DropListItem,
  DropListPanel,
  DropListSearch,
} from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'

const trigger = (open: boolean) =>
  cn('flex h-10 items-center gap-2 rounded-md px-4 text-xs font-medium whitespace-nowrap transition-colors hover:bg-control-hover disabled:opacity-50', open && 'bg-control')

/** Download rows as a CSV file (Export › CSV). */
export function downloadCsv(name: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Figma: Export toolbar action + "Drop list / Panel" (Data Stream [2.7] 286:11934): PDF · CSV. */
export function ExportMenu({ onExport, disabled }: { onExport: (f: 'pdf' | 'csv') => void; disabled?: boolean }) {
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={disabled} className={trigger(open)}>
          <Icon icon={FileExportIcon} size={20} />
          Export
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={260} label="Export" className="animate-pop origin-top-right">
          {(['pdf', 'csv'] as const).map((f) => (
            <DropListItem
              key={f}
              label={f.toUpperCase()}
              onSelect={() => {
                onExport(f)
                close()
              }}
            />
          ))}
        </DropListPanel>
      )}
    </Popover>
  )
}

export interface ColumnOption {
  key: string
  label: string
}

/** Figma: "Drop list / Menu / Table columns" (Data Stream [2.4] 286:10995) — search, All, a checkbox per column. */
export function ColumnsPanel({
  columns,
  visible,
  onChange,
  title = 'Columns',
}: {
  columns: ColumnOption[]
  visible: string[]
  onChange: (keys: string[]) => void
  title?: string
}) {
  const [q, setQ] = useState('')
  const shown = columns.filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase()))
  const all = visible.length === columns.length
  const toggle = (k: string) => {
    const next = visible.includes(k) ? visible.filter((x) => x !== k) : [...visible, k]
    if (next.length) onChange(columns.map((c) => c.key).filter((x) => next.includes(x)))
  }
  return (
    <DropListPanel width={240} label={title} className="animate-pop origin-top-right">
      <DropListGroupLabel count={undefined}>
        <span className="flex w-full justify-between">
          {title}
          <span>
            {visible.length}/{columns.length}
          </span>
        </span>
      </DropListGroupLabel>
      <DropListSearch value={q} onChange={setQ} placeholder="Search columns" />
      <DropListDivider />
      <div className="max-h-[300px] overflow-y-auto">
        {!q && (
          <DropListItem
            label="All"
            selection="checkbox"
            checked={all}
            onSelect={() => onChange(all ? [columns[0].key] : columns.map((c) => c.key))}
          />
        )}
        {shown.map((c) => (
          <DropListItem key={c.key} label={c.label} selection="checkbox" checked={visible.includes(c.key)} onSelect={() => toggle(c.key)} />
        ))}
        {shown.length === 0 && <p className="px-3 py-2 text-xs text-fg-muted">No columns match “{q}”.</p>}
      </div>
    </DropListPanel>
  )
}

/** Icon-only "View options" toolbar action (Findings) → columns panel. */
export function ColumnsMenu(props: { columns: ColumnOption[]; visible: string[]; onChange: (keys: string[]) => void; disabled?: boolean }) {
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-label="Columns" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} disabled={props.disabled} className={trigger(open)}>
          <Icon icon={Layout3ColumnIcon} size={20} />
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {() => <ColumnsPanel {...props} />}
    </Popover>
  )
}

export interface ViewOption {
  id: string
  name: string
  columns: string[]
}

/**
 * Figma: "Default" view toolbar action → "Saved views" (Data Stream [2.5] 286:11275):
 * Default view ✓ · custom views · New view; "Rename" (286:11708) puts the view name in an
 * input above the list; "Default view · Columns" (286:10995) edits the active view's columns.
 */
export function ViewsMenu({
  views,
  activeId,
  columns,
  onSelect,
  onSave,
  max = 10,
  disabled,
}: {
  views: ViewOption[]
  activeId: string
  columns: ColumnOption[]
  onSelect: (id: string) => void
  onSave: (view: ViewOption) => Promise<unknown>
  max?: number
  disabled?: boolean
}) {
  const [mode, setMode] = useState<'list' | 'rename' | 'columns'>('list')
  const [renaming, setRenaming] = useState<ViewOption | null>(null)
  const [name, setName] = useState('')
  const active = views.find((v) => v.id === activeId) ?? views[0]

  const startRename = (v: ViewOption) => {
    setRenaming(v)
    setName(v.name)
    setMode('rename')
  }
  const commitRename = () => {
    if (renaming && name.trim() && name.trim() !== renaming.name) onSave({ ...renaming, name: name.trim() })
    setMode('list')
  }

  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            setMode('list')
            toggle()
          }}
          className={trigger(open)}
        >
          <Icon icon={Layout3ColumnIcon} size={20} />
          {active?.id === 'default' ? 'Default' : active?.name}
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) =>
        mode === 'columns' ? (
          <ColumnsPanel
            title={active.name}
            columns={columns}
            visible={active.columns}
            onChange={(cols) => onSave({ ...active, columns: cols })}
          />
        ) : (
          <DropListPanel width={260} label="Saved views" className="animate-pop origin-top-right">
            {mode === 'rename' && (
              <>
                <form
                  className="p-1"
                  onSubmit={(e) => {
                    e.preventDefault()
                    commitRename()
                  }}
                >
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setMode('list'))}
                    onBlur={commitRename}
                    aria-label="View name"
                    maxLength={40}
                    className="h-8 w-full rounded-[var(--input-radius)] border border-line-focus bg-inset px-3 text-xs outline-none"
                  />
                </form>
                <DropListDivider />
              </>
            )}
            {views.map((v) => (
              <DropListItem
                key={v.id}
                label={v.name}
                checked={v.id === active.id}
                onSelect={() => {
                  onSelect(v.id)
                  close()
                }}
                trailing={
                  <span className="flex items-center gap-1">
                    {v.id !== 'default' && (
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Rename ${v.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          startRename(v)
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && (e.stopPropagation(), startRename(v))}
                        className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-control-hover hover:text-fg"
                      >
                        <Icon icon={PencilEdit02Icon} size={14} />
                      </span>
                    )}
                    {v.id === active.id && <Icon icon={Tick02Icon} size={16} className="text-link" />}
                  </span>
                }
              />
            ))}
            <DropListDivider />
            <DropListItem label="Edit columns" icon={Layout3ColumnIcon} onSelect={() => setMode('columns')} />
            <DropListItem
              label="New view"
              icon={PlusSignIcon}
              disabled={views.length >= max}
              description={views.length >= max ? `Up to ${max} saved views` : undefined}
              onSelect={() => {
                const n = views.length
                const v = { id: `view-${Date.now()}`, name: `Custom view ${String(n).padStart(2, '0')}`, columns: active.columns }
                onSave(v).then(() => {
                  onSelect(v.id)
                  startRename(v)
                })
              }}
            />
          </DropListPanel>
        )
      }
    </Popover>
  )
}
