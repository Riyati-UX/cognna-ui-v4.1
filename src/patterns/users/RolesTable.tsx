import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDown01Icon,
  Delete02Icon,
  FileExportIcon,
  GridTableIcon,
  PencilEdit02Icon,
  PlusSignIcon,
  UserShield01Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type { MatrixRow, RoleRecord } from '@/mocks/settings/users'
import { PermissionsMatrixModal } from './PermissionsMatrix'
import { ConfirmUserAction } from './UserDialogs'

/**
 * Figma: "Pattern / Users / Roles table" — Roles table (107:28220), Type filter (201:5002),
 * Filtered by Type (201:4096), Delete role (107:32386).
 * Managed roles: view only (eye). Custom roles: edit + delete.
 * URL: ?f_type=Custom (filtered), plus ?state= / ?save=error.
 */
const pad = (n: number) => String(n).padStart(2, '0')
const formatDay = (iso: string) => {
  const d = new Date(iso)
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
}
const iconBtn = 'grid size-10 place-items-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus'

export function RolesTable({ basePath = '/settings/roles' }: { basePath?: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const q = useMockQuery(api.users.listRoles)
  const [removed, setRemoved] = useState<string[]>([])
  const rows = q.data?.filter((r) => !removed.includes(r.id))
  const [deleting, setDeleting] = useState<RoleRecord | null>(null)
  const [matrix, setMatrix] = useState<MatrixRow[] | null>(null)
  const [matrixOpen, setMatrixOpen] = useState(false)
  const go = useCallback((path: string) => navigate(`${basePath}${path}${window.location.search}`), [navigate, basePath])

  const columns = useMemo<Column<RoleRecord>[]>(
    () => [
      {
        key: 'name',
        header: 'Role Name',
        width: '200px',
        cell: (r) => <span className="text-xs text-fg">{r.name}</span>,
        searchValue: (r) => r.name,
      },
      {
        key: 'type',
        header: 'Type',
        width: '130px',
        cell: (r) => <Badge tone={r.type === 'Managed' ? 'blue' : 'violet'} size={28}>{r.type}</Badge>,
        filter: { value: (r) => r.type, options: [{ value: 'Managed', label: 'Managed' }, { value: 'Custom', label: 'Custom' }] },
      },
      {
        key: 'purpose',
        header: 'Role Purpose',
        cell: (r) => (
          <span title={r.purpose} className="block max-w-[320px] truncate text-xs">
            {r.purpose || <span className="text-fg-muted">No purpose added</span>}
          </span>
        ),
        searchValue: (r) => r.purpose,
      },
      {
        key: 'createdBy',
        header: 'Created by',
        width: '190px',
        cell: (r) => <span className={cn('text-xs', r.createdBy ? 'text-fg' : 'text-fg-muted')}>{r.createdBy ?? 'N/A'}</span>,
        filter: { value: (r) => r.createdBy ?? 'N/A' },
      },
      { key: 'createdOn', header: 'Created date', width: '150px', cell: (r) => <span className="text-xs">{formatDay(r.createdOn)}</span> },
      {
        key: 'action',
        header: 'Action',
        width: '150px',
        align: 'center',
        cell: (r) =>
          r.type === 'Managed' ? (
            <span className="flex justify-center">
              <button type="button" aria-label={`View ${r.name}`} onClick={() => go(`/${r.id}`)} className={cn(iconBtn, 'bg-primary hover:bg-primary-hover')}>
                <Icon icon={ViewIcon} size={20} />
              </button>
            </span>
          ) : (
            <span className="flex justify-center gap-2">
              <button type="button" aria-label={`Edit ${r.name}`} onClick={() => go(`/${r.id}/edit`)} className={cn(iconBtn, 'bg-primary hover:bg-primary-hover')}>
                <Icon icon={PencilEdit02Icon} size={20} />
              </button>
              <button type="button" aria-label={`Delete ${r.name}`} onClick={() => setDeleting(r)} className={cn(iconBtn, 'border border-primary hover:bg-control-hover')}>
                <Icon icon={Delete02Icon} size={20} />
              </button>
            </span>
          ),
      },
    ],
    [go],
  )

  const initialFilters = useMemo<Record<string, string[]>>(() => {
    const t = new URLSearchParams(window.location.search).get('f_type')
    return t ? { type: t.split(',') } : ({} as Record<string, string[]>)
  }, [])

  const usage = deleting ? api.users.roleUsage(deleting.userLabel) : 0

  return (
    <>
      <TableBlock
        title="All roles"
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        status={q.status}
        onRetry={q.refetch}
        searchPlaceholder="Search by role name"
        initialFilters={initialFilters}
        empty={{ title: 'No roles yet', body: 'Add a custom role to fit your team’s responsibilities.', icon: UserShield01Icon }}
        error={{ title: 'Couldn’t load roles', body: q.error?.message ?? 'Something went wrong. Try again.' }}
        toolbar={
          <>
            <button
              type="button"
              onClick={() => {
                setMatrixOpen(true)
                api.users.permissionMatrix().then(setMatrix)
              }}
              className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium whitespace-nowrap hover:bg-control-hover"
            >
              <Icon icon={GridTableIcon} size={20} /> Permissions matrix
            </button>
            <button
              type="button"
              disabled={q.status !== 'success'}
              onClick={() => toast({ tone: 'info', title: 'Export started', body: 'roles.csv will download when it’s ready.' })}
              className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50"
            >
              <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
            </button>
            <button
              type="button"
              onClick={() => go('/new')}
              className="flex items-center gap-3 rounded-md bg-primary py-3 pr-6 pl-5 text-base font-medium whitespace-nowrap transition-colors hover:bg-primary-hover"
            >
              <Icon icon={PlusSignIcon} size={24} /> Add Custom Role
            </button>
          </>
        }
      />
      {deleting && (
        <ConfirmUserAction
          title={`Delete ${deleting.name}?`}
          body={
            usage > 0
              ? `${usage} user${usage === 1 ? '' : 's'} with this role will move to the Analyst role. Are you sure you want to remove it from this organization?`
              : 'Are you sure you want to remove this role from this organization?'
          }
          icon={Delete02Icon}
          confirmLabel="Yes, Delete it"
          cancelLabel="No, Keep it"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api.users.deleteRole(deleting.id)
            setRemoved((x) => [...x, deleting.id])
            toast({ tone: 'success', title: 'Role deleted', body: `${deleting.name} was removed.` })
            setDeleting(null)
          }}
        />
      )}
      {matrixOpen && <PermissionsMatrixModal scope={currentRole()} rows={matrix ?? undefined} onClose={() => setMatrixOpen(false)} />}
    </>
  )
}
