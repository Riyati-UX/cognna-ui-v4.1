import { useMemo, useState } from 'react'
import {
  Add01Icon,
  CancelCircleIcon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  Key01Icon,
  RefreshIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Switch } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import type { ApiKey } from '@/mocks/settings/apiAccessData'
import { KeyStatusBadge, PermissionTag, RowMenuButton, daysLeft, keyStatusLabel, type MenuAction } from './parts'

export type KeyAction = 'edit' | 'rotate' | 'copy' | 'revoke' | 'revoke-previous' | 'delete' | 'view'

const A: Record<KeyAction, MenuAction> = {
  edit: { id: 'edit', label: 'Edit', icon: Edit02Icon },
  rotate: { id: 'rotate', label: 'Rotate', icon: RefreshIcon },
  copy: { id: 'copy', label: 'Copy key prefix', icon: Copy01Icon },
  revoke: { id: 'revoke', label: 'Revoke', icon: CancelCircleIcon, destructive: true },
  'revoke-previous': { id: 'revoke-previous', label: 'Revoke now', icon: CancelCircleIcon, destructive: true },
  delete: { id: 'delete', label: 'Delete', icon: Delete02Icon, destructive: true },
  view: { id: 'view', label: 'View details', icon: ViewIcon },
}

/** Figma: "Keys · Row actions menu" (141:21377) — Edit / Rotate / Copy key prefix / Revoke; other statuses get fewer items. */
export function keyActions(k: ApiKey): MenuAction[] {
  if (k.status === 'active' || (k.status === 'expiring' && !k.previousOf)) return [A.edit, A.rotate, A.copy, A.revoke]
  if (k.status === 'expiring') return [A.view, A.copy, A['revoke-previous']]
  if (k.status === 'expired') return [A.view, A.delete]
  return [A.view]
}

const isLive = (k: ApiKey) => k.status === 'active' || k.status === 'expiring'

/**
 * Figma: "Pattern / API / Keys table" (139:11355) — search, "Expired & revoked" and "Deleted" switches,
 * New API key (disabled at the plan limit, with the reason in a tooltip), column filters on Permissions + Status.
 */
export function KeysTable({
  keys,
  status,
  onRetry,
  onAction,
  onCreate,
  createDisabledReason,
  usageUnavailable,
  initialFilters,
  highlight,
}: {
  keys: ApiKey[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  onAction: (a: KeyAction, k: ApiKey) => void
  onCreate: () => void
  /** Set when the plan limit is reached — disables New API key. */
  createDisabledReason?: string
  usageUnavailable?: boolean
  initialFilters?: Record<string, string[]>
  highlight?: string | null
}) {
  const [showEnded, setShowEnded] = useState(false)
  const [showDeleted, setShowDeleted] = useState(false)
  const ended = keys?.filter((k) => k.status === 'expired' || k.status === 'revoked').length ?? 0
  const deleted = keys?.filter((k) => k.status === 'deleted').length ?? 0
  const forced = useMemo(() => initialFilters?.status ?? [], [initialFilters])
  const rows = useMemo(
    () =>
      keys?.filter(
        (k) =>
          isLive(k) ||
          ((showEnded || forced.some((s) => s === 'Expired' || s === 'Revoked')) && (k.status === 'expired' || k.status === 'revoked')) ||
          ((showDeleted || forced.includes('Deleted')) && k.status === 'deleted'),
      ),
    [keys, showEnded, showDeleted, forced],
  )

  const columns: Column<ApiKey>[] = [
    {
      key: 'name',
      header: 'Name',
      width: '22%',
      searchValue: (k) => `${k.name} ${k.description}`,
      cell: (k) => (
        <span className="flex max-w-[260px] flex-col">
          <span className={cn('truncate text-sm', k.status === 'deleted' ? 'text-fg-muted line-through' : 'text-fg')}>{k.name}</span>
          <span className="truncate text-xs text-fg-muted">{k.description || '—'}</span>
        </span>
      ),
    },
    {
      key: 'permissions',
      header: 'Permissions',
      width: '17%',
      searchValue: (k) => k.permissions.join(' '),
      filter: { value: (k) => k.permissions },
      cell: (k) => (
        <span className="flex gap-1">
          {k.permissions.slice(0, 2).map((p) => (
            <PermissionTag key={p} id={p} />
          ))}
          {k.permissions.length > 2 && (
            <span className="inline-flex h-6 items-center rounded-md bg-control px-2 text-xs text-fg-secondary">+{k.permissions.length - 2}</span>
          )}
        </span>
      ),
    },
    { key: 'created', header: 'Created', width: '10%', cell: (k) => k.createdAt },
    {
      key: 'expires',
      header: 'Expires',
      width: '10%',
      cell: (k) => (
        <span className={cn(isLive(k) && daysLeft(k) <= 14 && 'text-error')}>{k.expiresAt}</span>
      ),
    },
    {
      key: 'lastUsed',
      header: 'Last used',
      width: '10%',
      cell: (k) =>
        usageUnavailable && isLive(k) ? (
          <span className="text-fg-muted" title="Per-key usage is temporarily unavailable">
            —
          </span>
        ) : (
          k.lastUsed
        ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '12%',
      filter: {
        value: (k) => keyStatusLabel(k.status),
        options: ['Active', 'Expiring', 'Expired', 'Revoked', 'Deleted'].map((v) => ({ value: v, label: v })),
      },
      cell: (k) => <KeyStatusBadge status={k.status} days={daysLeft(k)} />,
    },
    {
      key: 'actions',
      header: '',
      width: '72px',
      cell: (k) => <RowMenuButton label={`Actions for ${k.name}`} actions={keyActions(k)} onAction={(id) => onAction(id as KeyAction, k)} />,
    },
  ]

  const newButton = (
    <Button size="lg" leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={onCreate} disabled={!!createDisabledReason || status !== 'success'}>
      New API key
    </Button>
  )

  return (
    <TableBlock
      columns={columns}
      rows={rows}
      rowKey={(k) => k.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by name or permission"
      initialFilters={initialFilters}
      onRowClick={(k) => onAction(isLive(k) ? 'edit' : 'view', k)}
      rowClassName={(k) => (k.id === highlight ? 'bg-selected-wash' : undefined)}
      toolbar={
        <>
          <Switch checked={showEnded} onChange={setShowEnded} label={`Expired & revoked (${ended})`} disabled={status !== 'success'} />
          <Switch checked={showDeleted} onChange={setShowDeleted} label={`Deleted (${deleted})`} disabled={status !== 'success'} />
          {createDisabledReason ? (
            <Tooltip content={createDisabledReason}>{(p) => <span {...p}>{newButton}</span>}</Tooltip>
          ) : (
            newButton
          )}
        </>
      }
      empty={{
        title: 'No API keys yet',
        body: 'Create a key to connect your SIEM, SOAR, ticketing or BI tool. Keys expire after 90 days.',
        icon: Key01Icon,
        action: (
          <Button leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={onCreate} disabled={!!createDisabledReason}>
            Create API key
          </Button>
        ),
      }}
      error={{ title: 'We couldn’t load your API keys', body: 'The keys service didn’t respond. Your keys still work. Try again in a moment.' }}
    />
  )
}
