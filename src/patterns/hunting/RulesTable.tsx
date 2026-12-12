import { AddCircleIcon, Delete02Icon, PencilEdit02Icon, PlusSignIcon, Shield01Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { HuntRule } from '@/mocks/investigate/huntingData'
import { ExportMenu } from './ExportMenu'
import { HuntSeverityBadge, severityLabel, severityOptions } from './meta'

/** Square icon button used in table Action cells (Figma: blue Edit, outlined Delete / View, 40×40). */
export function IconAction({ icon, label, onClick, tone = 'outline' }: { icon: Parameters<typeof Icon>[0]['icon']; label: string; onClick: () => void; tone?: 'primary' | 'outline' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={
        tone === 'primary'
          ? 'grid size-10 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover'
          : 'grid size-10 place-items-center rounded-md border border-primary text-fg hover:bg-control-hover'
      }
    >
      <Icon icon={icon} size={20} />
    </button>
  )
}

/**
 * Figma: "Pattern / Investigate / Rules table" (Table Block): Rules ( n ), search by rule type or value,
 * Export, Add New Rule; Rule type · Value · Severity · Action (Edit / Delete). `readOnly` hides the
 * add + action column (view-only users, [2.1] 356:12298). Empty: "No Rules Added" ([1.1] 357:126062).
 */
export function RulesTable({
  rules,
  status,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  readOnly,
}: {
  rules: HuntRule[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  onAdd: () => void
  onEdit: (r: HuntRule) => void
  onDelete: (r: HuntRule) => void
  readOnly?: boolean
}) {
  const columns: Column<HuntRule>[] = [
    { key: 'type', header: 'Rule type', width: '140px', cell: (r) => r.type.toLowerCase(), searchValue: (r) => r.type, filter: { value: (r) => r.type } },
    {
      key: 'value',
      header: 'Value',
      cell: (r) => (
        <span className="block max-w-[420px] truncate" title={r.value}>
          {r.value}
        </span>
      ),
      searchValue: (r) => r.value,
    },
    {
      key: 'severity',
      header: 'Severity',
      cell: (r) => <HuntSeverityBadge level={r.severity} />,
      filter: { value: (r) => r.severity, options: severityOptions },
    },
  ]
  if (!readOnly)
    columns.push({
      key: 'action',
      header: 'Action',
      width: '124px',
      cell: (r) => (
        <div className="flex gap-2">
          <IconAction icon={PencilEdit02Icon} label={`Edit rule ${r.id}`} tone="primary" onClick={() => onEdit(r)} />
          <IconAction icon={Delete02Icon} label={`Delete rule ${r.id}`} onClick={() => onDelete(r)} />
        </div>
      ),
    })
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
      toolbar={
        <>
          <ExportMenu
            name="hunt-rules"
            disabled={!rules?.length}
            rows={() => (rules ?? []).map((r) => ({ Type: r.type, Value: r.value, Severity: severityLabel[r.severity] }))}
          />
          {!readOnly && (
            <Button variant="secondary" size="lg" onClick={onAdd} leftIcon={<Icon icon={AddCircleIcon} size={24} />}>
              Add New Rule
            </Button>
          )}
        </>
      }
      empty={{
        title: 'No Rules Added',
        body: readOnly ? 'This hunt has no rules yet.' : 'You didn’t add any rule yet.',
        icon: Shield01Icon,
        action: readOnly ? undefined : (
          <Button size="sm" onClick={onAdd} leftIcon={<Icon icon={PlusSignIcon} size={16} />}>
            Add New Rule
          </Button>
        ),
      }}
      error={{ title: 'We couldn’t load the rules', body: 'Check your connection and try again.' }}
    />
  )
}
