import { useMemo, useState } from 'react'
import { AddCircleIcon, Add01Icon, ArrowDown01Icon, Delete02Icon, FileExportIcon, FileSyncIcon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { Tooltip } from '@/components/ui/Tooltip'
import type { HuntRule, RuleSeverity } from '@/mocks/investigate/huntBuilder'
import { cn } from '@/lib/cn'

export function RuleSeverityBadge({ level }: { level: RuleSeverity }) {
  return level === 'custom' ? (
    <Badge tone="blue" size={28} dot>
      Custom
    </Badge>
  ) : (
    <SeverityBadge level={level} />
  )
}

/** Toolbar button with the 48 px outline style used by "Add New Rule" / "Add New Host" / "New notification". */
export function TableAddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-12 items-center gap-3 rounded-lg border border-line-brand bg-[var(--tone-blue-bg)] px-5 text-base font-medium whitespace-nowrap transition-colors hover:bg-control-hover disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon icon={AddCircleIcon} size={24} />
      {label}
    </button>
  )
}

export function IconAction({ label, icon, onClick, tone = 'primary' }: { label: string; icon: typeof Delete02Icon; onClick: () => void; tone?: 'primary' | 'outline' }) {
  return (
    <Tooltip content={label.split(' ')[0]}>
      {(t) => (
      <button
        {...t}
        type="button"
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
        className={cn(
          'grid size-10 place-items-center rounded-md transition-colors',
          tone === 'primary' ? 'bg-primary text-fg hover:bg-primary-hover' : 'border border-line-brand text-fg hover:bg-control-hover',
        )}
      >
        <Icon icon={icon} size={20} />
      </button>
      )}
    </Tooltip>
  )
}

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Export ▾ — CSV / JSON of the rules shown. */
export function ExportMenu({ rules, name }: { rules: HuntRule[]; name: string }) {
  const toast = useToast()
  const run = (fmt: 'csv' | 'json') => {
    if (!rules.length) {
      toast({ tone: 'info', title: 'Nothing to export', body: 'Add at least one rule first.' })
      return
    }
    const file = `${name.trim().replace(/\s+/g, '-').toLowerCase() || 'hunt'}-rules.${fmt}`
    if (fmt === 'csv') download(file, ['type,value,severity', ...rules.map((r) => `${r.type},"${r.value.replace(/"/g, '""')}",${r.severity}`)].join('\n'), 'text/csv')
    else download(file, JSON.stringify(rules.map(({ type, value, severity }) => ({ type, value, severity })), null, 2), 'application/json')
    toast({ tone: 'success', title: 'Rules exported', body: `${rules.length} rules saved as ${file}.` })
  }
  return (
    <Popover
      align="end"
      trigger={({ open, toggle }) => (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="inline-flex h-10 items-center gap-2 rounded-md px-2 text-xs font-medium hover:bg-control-hover">
          <Icon icon={FileExportIcon} size={20} />
          Export
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={180} label="Export rules" className="animate-pop origin-top-right">
          {(['csv', 'json'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="menuitem"
              onClick={() => {
                run(f)
                close()
              }}
              className="flex h-10 w-full items-center rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm hover:bg-control-hover"
            >
              Export as {f.toUpperCase()}
            </button>
          ))}
        </DropListPanel>
      )}
    </Popover>
  )
}

/**
 * Figma: "Pattern / Investigate / Rules table" (349:108979) — Rules ( n ) · search by rule type or value ·
 * Export ▾ · Add New Rule; columns Rule type / Value / Severity / Action (edit, delete).
 * Empty: "No Rules Added" with an Add New Rule button. `readOnly` drops the actions column.
 */
export function RulesTable({
  rules,
  status = 'success',
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  readOnly,
  huntName = 'hunt',
  highlight,
}: {
  rules: HuntRule[] | undefined
  status?: 'loading' | 'error' | 'success'
  onRetry?: () => void
  onAdd?: () => void
  onEdit?: (r: HuntRule) => void
  onDelete?: (r: HuntRule) => void
  readOnly?: boolean
  huntName?: string
  highlight?: string | null
}) {
  const columns = useMemo<Column<HuntRule>[]>(() => {
    const cols: Column<HuntRule>[] = [
      { key: 'type', header: 'Rule type', width: '130px', cell: (r) => <span className="text-fg">{r.type.toLowerCase()}</span>, searchValue: (r) => r.type, filter: { value: (r) => r.type } },
      {
        key: 'value',
        header: 'Value',
        cell: (r) => (
          <span className="block max-w-[420px] truncate font-mono text-xs text-fg" title={r.value}>
            {r.value}
          </span>
        ),
        searchValue: (r) => r.value,
      },
      {
        key: 'severity',
        header: 'Severity',
        width: '30%',
        cell: (r) => <RuleSeverityBadge level={r.severity} />,
        filter: {
          value: (r) => r.severity,
          options: ['low', 'medium', 'high', 'critical', 'custom'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })),
        },
      },
    ]
    if (!readOnly && (onEdit || onDelete))
      cols.push({
        key: 'action',
        header: 'Action',
        width: '120px',
        cell: (r) => (
          <div className="flex gap-2">
            {onEdit && <IconAction label={`Edit rule ${r.type} ${r.value.slice(0, 12)}`} icon={PencilEdit02Icon} onClick={() => onEdit(r)} />}
            {onDelete && <IconAction label={`Delete rule ${r.type} ${r.value.slice(0, 12)}`} icon={Delete02Icon} tone="outline" onClick={() => onDelete(r)} />}
          </div>
        ),
      })
    return cols
  }, [readOnly, onEdit, onDelete])

  return (
    <TableBlock
      title="Rules"
      count={rules?.length}
      columns={columns}
      rows={rules}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by rule type or value"
      rowClassName={(r) => (r.id === highlight ? 'bg-selected-wash' : undefined)}
      toolbar={
        <>
          <ExportMenu rules={rules ?? []} name={huntName} />
          {!readOnly && onAdd && <TableAddButton label="Add New Rule" onClick={onAdd} />}
        </>
      }
      empty={{
        title: 'No Rules Added',
        body: 'You didn’t add any rule yet.',
        icon: FileSyncIcon,
        action:
          !readOnly && onAdd ? (
            <Button leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={onAdd}>
              Add New Rule
            </Button>
          ) : undefined,
      }}
      error={{ title: 'Couldn’t load the rules', body: 'Something went wrong. Try again.' }}
    />
  )
}
