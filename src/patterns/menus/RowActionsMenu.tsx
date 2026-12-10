import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { rowActions, type RowActionsVariant } from './rowActions'

/** Figma: "Pattern / Menus / Row actions" (46:31590). Config lives in ./rowActions. */
export function RowActionsMenu({
  variant,
  onAction,
  label = 'Actions',
}: {
  variant: RowActionsVariant
  onAction?: (id: string) => void
  label?: string
}) {
  const { width, actions } = rowActions[variant]
  return (
    <DropListPanel width={width} label={label}>
      {actions.map((a) => (
        <DropListItem
          key={a.id}
          label={a.label}
          icon={a.icon}
          destructive={a.destructive}
          onSelect={() => onAction?.(a.id)}
        />
      ))}
    </DropListPanel>
  )
}
