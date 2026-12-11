import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowDown01Icon,
  Delete02Icon,
  FileExportIcon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  PlusSignIcon,
  UserBlock01Icon,
  UserMultiple02Icon,
  UserSwitchIcon,
  CancelCircleIcon,
} from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Badge, type Tone } from '@/components/ui/Badge'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type { ManagedUser, MatrixRow, UserInput, UserStatus } from '@/mocks/settings/users'
import { rowActions, type RowActionsVariant } from '@/patterns/menus/rowActions'
import { AnchoredMenu } from './AnchoredMenu'
import { PermissionsMatrixModal } from './PermissionsMatrix'
import { ConfirmUserAction, OwnerTransferModal, UserLimitModal } from './UserDialogs'
import { UserFormModal } from './UserFormModal'

/**
 * Figma: "Pattern / Users / Table" — users table with all user flows (add, edit, suspend/deactivate,
 * activate, delete, resend / cancel invite, transfer ownership, user limit). Shared by Settings ›
 * Manage Users (107:10664 Client · 107:10672 MSSP · 107:10680 Super User, states 111:14999, 24:8452)
 * and View Organization › Users (58:31434).
 * orgId: scope to one organization (View Organization); omit for Manage Users.
 *
 * Role-aware (?role=super|mssp|client): the Organization column and the form's Organization field
 * show for Super User / MSSP in Manage Users; Client and org-scoped tables hide them.
 * Manage Users says "Deactivate", View Organization says "Suspend" (as in Figma).
 * Column filters from the URL: ?f_status=Active,Inactive  ?f_role=Responder  ?f_org=…  ?f_addedBy=…
 * Other flags: ?state=loading|empty|error, ?save=error (every write fails), ?limit=reached.
 */
export function UsersTable({ orgId, orgName }: { orgId?: string; orgName?: string }) {
  const role = currentRole()
  const scoped = !!orgId
  const showOrg = !scoped && role !== 'client'
  const suspendLabel = scoped ? 'Suspend' : 'Deactivate'
  const toast = useToast()

  const fetchUsers = useCallback(() => api.users.listUsers(orgId), [orgId])
  const q = useMockQuery(fetchUsers)
  const [override, setOverride] = useState<{ src: unknown; rows: ManagedUser[] } | null>(null)
  const rows = override && override.src === q.data ? override.rows : q.data
  const setRows = useCallback((f: (r: ManagedUser[]) => ManagedUser[]) => {
    if (!q.data) return
    setOverride((o) => ({ src: q.data, rows: f(o && o.src === q.data ? o.rows : q.data!) }))
  }, [q.data])
  /** Re-read the store quietly after a write (no skeleton flash). */
  const reload = useCallback(
    () =>
      fetchUsers()
        .then((r) => setRows(() => r))
        .catch(() => {}),
    [fetchUsers, setRows],
  )

  const [flash, setFlash] = useState<string | null>(null)
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 2400)
    return () => clearTimeout(t)
  }, [flash])

  const options = useMockQuery(api.users.formOptions)
  const [matrix, setMatrix] = useState<MatrixRow[] | null>(null)
  const [matrixOpen, setMatrixOpen] = useState(false)
  const openMatrix = () => {
    setMatrixOpen(true)
    api.users.permissionMatrix().then(setMatrix)
  }

  type Dialog =
    | { kind: 'add' }
    | { kind: 'edit'; user: ManagedUser }
    | { kind: 'limit'; used: number; limit: number }
    | { kind: 'confirm'; action: 'suspend' | 'delete' | 'cancel-invite'; user: ManagedUser }
    | { kind: 'owner'; mode: 'transfer' | 'suspend' | 'delete'; user: ManagedUser }
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const close = () => setDialog(null)

  const [checkingLimit, setCheckingLimit] = useState(false)
  const newUser = async () => {
    setCheckingLimit(true)
    const { used, limit } = await api.users.userLimit(orgId)
    setCheckingLimit(false)
    setDialog(used >= limit ? { kind: 'limit', used, limit } : { kind: 'add' })
  }

  const fail = (title: string) => (e: Error) => toast({ tone: 'error', title, body: e.message })

  /** Optimistic status change (Activate) with rollback. */
  const activate = (u: ManagedUser) => {
    setRows((r) => r.map((x) => (x.id === u.id ? { ...x, status: 'Active' } : x)))
    setFlash(u.id)
    api.users
      .setStatus(u.id, 'Active')
      .then(() => toast({ tone: 'success', title: 'User activated', body: `${u.name} can sign in again.` }))
      .catch((e: Error) => {
        setRows((r) => r.map((x) => (x.id === u.id ? { ...x, status: u.status } : x)))
        fail(`Couldn’t activate ${u.name}`)(e)
      })
  }
  const resend = (u: ManagedUser) => {
    toast({ tone: 'info', title: 'Sending invitation…', body: `To ${u.email}` })
    api.users
      .resendInvite(u.id)
      .then(() => {
        reload()
        setFlash(u.id)
        toast({ tone: 'success', title: 'Invitation resent', body: `We sent a new invitation link to ${u.email}.` })
      })
      .catch(fail('Couldn’t resend the invitation'))
  }

  const onAction = (u: ManagedUser, id: string) => {
    const owner = u.role === 'Owner'
    if (id === 'activate') activate(u)
    else if (id === 'resend-invite') resend(u)
    else if (id === 'transfer-ownership') setDialog({ kind: 'owner', mode: 'transfer', user: u })
    else if (id === 'suspend') setDialog(owner ? { kind: 'owner', mode: 'suspend', user: u } : { kind: 'confirm', action: 'suspend', user: u })
    else if (id === 'delete') setDialog(owner ? { kind: 'owner', mode: 'delete', user: u } : { kind: 'confirm', action: 'delete', user: u })
    else if (id === 'cancel-invite') setDialog({ kind: 'confirm', action: 'cancel-invite', user: u })
  }

  const submitForm = async (input: UserInput, user?: ManagedUser) => {
    const saved = user ? await api.users.updateUser(user.id, input) : await api.users.createUser(input)
    close()
    await reload()
    setFlash(saved.id)
    toast(
      user
        ? { tone: 'success', title: 'Changes saved', body: `${saved.name}’s details were updated.` }
        : { tone: 'success', title: 'User invited', body: `We sent an invitation to ${saved.email}. They’ll show as Invited until they accept.` },
    )
  }

  const columns = useMemo<Column<ManagedUser>[]>(() => {
    const text = (s: string, tone: 'fg' | 'secondary' | 'muted' = 'fg', max = 120) => (
      <span title={s} style={{ maxWidth: max }} className={cn('block truncate text-xs', tone === 'fg' ? 'text-fg' : tone === 'secondary' ? 'text-fg-secondary' : 'text-fg-muted')}>
        {s}
      </span>
    )
    const cols: (Column<ManagedUser> | false)[] = [
      {
        key: 'name',
        header: 'Name',
        width: '170px',
        cell: (r) => (
          <span className="flex min-w-0 items-center gap-2">
            <span title={r.name} className="max-w-[130px] truncate text-xs text-fg">
              {r.self ? shortName(r.name) : r.name}
            </span>
            {r.self && (
              <span className="inline-flex h-6 shrink-0 items-center rounded-md border border-line-control px-2 text-xs font-medium text-fg">
                Yourself
              </span>
            )}
          </span>
        ),
        searchValue: (r) => `${r.name} ${r.username}`,
      },
      { key: 'email', header: 'Email', width: '140px', cell: (r) => text(r.email, 'secondary', showOrg ? 100 : 130), searchValue: (r) => r.email },
      showOrg && {
        key: 'org',
        header: 'Organization',
        width: '140px',
        cell: (r) => text(r.orgName, 'fg', 100),
        filter: { value: (r) => r.orgName, search: true },
      },
      { key: 'role', header: 'Role', width: '100px', cell: (r) => text(r.role, 'fg', 80), filter: { value: (r) => r.role } },
      { key: 'position', header: 'Position', width: '120px', cell: (r) => text(r.position, 'fg', showOrg ? 90 : 110), filter: { value: (r) => r.position } },
      {
        key: 'phone',
        header: 'Phone No',
        width: '130px',
        cell: (r) => (r.phone ? text(`${r.phoneCode} ${r.phone}`, 'fg', showOrg ? 92 : 120) : text('N/A', 'muted')),
      },
      {
        key: 'status',
        header: 'Status',
        width: '110px',
        cell: (r) => <StatusBadge status={r.status} />,
        filter: {
          value: (r) => r.status,
          options: (['Active', 'Invited', 'Inactive'] as const).map((s) => ({ value: s, label: s })),
        },
      },
      { key: 'addedBy', header: 'Added by', width: '130px', cell: (r) => text(r.addedBy, 'fg', showOrg ? 95 : 110), filter: { value: (r) => r.addedBy, search: true } },
      { key: 'createdOn', header: 'Created on', width: '100px', cell: (r) => text(formatDay(r.createdOn)) },
      { key: 'lastSeen', header: 'Last seen', width: '100px', cell: (r) => (r.lastSeen ? text(formatDay(r.lastSeen)) : text('Never', 'muted')) },
      {
        key: 'action',
        header: 'Action',
        width: '118px',
        align: 'center',
        cell: (r) => (
          <RowActions
            user={r}
            suspendLabel={suspendLabel}
            onEdit={() => setDialog({ kind: 'edit', user: r })}
            onAction={(id) => onAction(r, id)}
          />
        ),
      },
    ]
    return cols.filter(Boolean) as Column<ManagedUser>[]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOrg, suspendLabel, rows])

  const initialFilters = useMemo(() => {
    const p = new URLSearchParams(window.location.search)
    const f: Record<string, string[]> = {}
    for (const k of ['status', 'role', 'org', 'addedBy', 'position']) {
      const v = p.get(`f_${k}`)
      if (v) f[k] = v.split(',')
    }
    return f
  }, [])

  const candidates = (owner: ManagedUser) =>
    (rows ?? []).filter((u) => u.orgId === owner.orgId && u.id !== owner.id && u.status === 'Active' && u.role === 'Admin')

  const label = suspendLabel.toLowerCase()
  const dialogs: Record<'suspend' | 'delete' | 'cancel-invite', (u: ManagedUser) => ReactNode> = {
    suspend: (u) => (
      <ConfirmUserAction
        title={`${suspendLabel} user?`}
        body={`${u.name} won’t be able to sign in until an admin activates the account again. Their data and history are kept.`}
        icon={UserBlock01Icon}
        confirmLabel={suspendLabel}
        onClose={close}
        onConfirm={async () => {
          await api.users.setStatus(u.id, 'Inactive')
          close()
          await reload()
          setFlash(u.id)
          toast({ tone: 'success', title: `User ${label === 'suspend' ? 'suspended' : 'deactivated'}`, body: `${u.name} can’t sign in until you activate the account.` })
        }}
      />
    ),
    delete: (u) => (
      <ConfirmUserAction
        title={`Delete ${u.name}?`}
        body={`${u.name} will lose access and be removed from ${orgName ?? u.orgName}. This can’t be undone.`}
        icon={Delete02Icon}
        confirmLabel="Yes, Delete it"
        cancelLabel="No, Keep it"
        onClose={close}
        onConfirm={async () => {
          await api.users.deleteUser(u.id)
          close()
          setRows((r) => r.filter((x) => x.id !== u.id))
          toast({ tone: 'success', title: 'User deleted', body: `${u.name} was removed.` })
        }}
      />
    ),
    'cancel-invite': (u) => (
      <ConfirmUserAction
        title="Cancel invitation?"
        body={`${u.name} won’t be able to use the invitation link sent to ${u.email}. You can invite them again later.`}
        icon={CancelCircleIcon}
        confirmLabel="Cancel invitation"
        cancelLabel="Keep invitation"
        onClose={close}
        onConfirm={async () => {
          await api.users.cancelInvite(u.id)
          close()
          setRows((r) => r.filter((x) => x.id !== u.id))
          toast({ tone: 'success', title: 'Invitation cancelled', body: `The link sent to ${u.email} no longer works.` })
        }}
      />
    ),
  }

  return (
    <>
      <TableBlock
        title="Users"
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        status={q.status}
        onRetry={q.refetch}
        searchPlaceholder="Search by admin name"
        initialFilters={initialFilters}
        rowClassName={(r) => (r.id === flash ? 'bg-selected-wash' : undefined)}
        empty={{
          title: 'No users yet',
          body: orgName ? `Invite the first user to ${orgName}.` : 'Invite your team to start working together in Cognna.',
          icon: UserMultiple02Icon,
          action: <NewUserButton onClick={newUser} loading={checkingLimit} />,
        }}
        error={{ title: 'Couldn’t load users', body: q.error?.message ?? 'Something went wrong. Try again.' }}
        toolbar={
          <>
            <button
              type="button"
              onClick={() => toast({ tone: 'info', title: 'Export started', body: 'users.csv will download when it’s ready.' })}
              disabled={q.status !== 'success'}
              className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50"
            >
              <Icon icon={FileExportIcon} size={20} /> Export <Icon icon={ArrowDown01Icon} size={16} />
            </button>
            <NewUserButton onClick={newUser} loading={checkingLimit} disabled={q.status !== 'success'} />
          </>
        }
      />

      {(dialog?.kind === 'add' || dialog?.kind === 'edit') && options.data && (
        <UserFormModal
          user={dialog.kind === 'edit' ? dialog.user : undefined}
          options={options.data}
          showOrg={showOrg}
          defaultOrgId={api.users.defaultOrg(orgId)}
          onClose={close}
          onSubmit={(input) => submitForm(input, dialog.kind === 'edit' ? dialog.user : undefined)}
          onViewMatrix={openMatrix}
        />
      )}
      {dialog?.kind === 'limit' && <UserLimitModal used={dialog.used} limit={dialog.limit} onClose={close} />}
      {dialog?.kind === 'confirm' && dialogs[dialog.action](dialog.user)}
      {dialog?.kind === 'owner' && (
        <OwnerTransferModal
          owner={dialog.user}
          mode={dialog.mode}
          suspendLabel={suspendLabel}
          candidates={candidates(dialog.user)}
          onClose={close}
          onSubmit={async (newOwnerId) => {
            const { mode, user } = dialog
            const next = await api.users.transferOwnership(user.id, newOwnerId, mode === 'transfer' ? 'keep' : mode)
            close()
            await reload()
            setFlash(next.id)
            toast({
              tone: 'success',
              title: mode === 'transfer' ? 'Ownership transferred' : mode === 'suspend' ? `Owner ${label === 'suspend' ? 'suspended' : 'deactivated'}` : 'Owner deleted',
              body: `${next.name} is now the owner of ${orgName ?? next.orgName}.`,
            })
          }}
        />
      )}
      {matrixOpen && <PermissionsMatrixModal scope={role} rows={matrix ?? undefined} onClose={() => setMatrixOpen(false)} />}
    </>
  )
}

function NewUserButton({ onClick, loading, disabled }: { onClick: () => void; loading?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className="flex items-center gap-3 rounded-md bg-primary py-3 pr-6 pl-5 text-base font-medium whitespace-nowrap transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Icon icon={PlusSignIcon} size={24} /> New User
    </button>
  )
}

const statusTone: Record<UserStatus, Tone> = { Active: 'green', Invited: 'yellow', Inactive: 'gray' }
export function StatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge tone={statusTone[status]} size={28} dot>
      {status}
    </Badge>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')
const formatDay = (iso: string) => {
  const d = new Date(iso)
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
}
/** "Ahmed Sami" → "Ahmed S." (the signed-in user, as in the profile menu). */
const shortName = (n: string) => {
  const [f, l] = n.split(' ')
  return l ? `${f} ${l[0]}.` : f
}

function variantFor(u: ManagedUser): RowActionsVariant | null {
  if (u.status === 'Invited') return 'User · Invited'
  if (u.status === 'Inactive') return 'User · Inactive'
  return u.role === 'Owner' ? 'User · Owner' : 'User · Active'
}

const iconBtn = 'grid size-10 place-items-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus'

/** Edit (primary icon button) + row actions menu (⋯, or the user-switch button for the owner). */
function RowActions({
  user,
  suspendLabel,
  onEdit,
  onAction,
}: {
  user: ManagedUser
  suspendLabel: string
  onEdit: () => void
  onAction: (id: string) => void
}) {
  const variant = variantFor(user)
  const ownerMenu = variant === 'User · Owner'
  return (
    <span className="flex items-center gap-2">
      <button type="button" aria-label={`Edit ${user.name}`} onClick={onEdit} className={cn(iconBtn, 'bg-primary hover:bg-primary-hover')}>
        <Icon icon={PencilEdit02Icon} size={20} />
      </button>
      {!user.self && variant && (
        <AnchoredMenu
          estimatedHeight={rowActions[variant].actions.length * 40 + 10}
          trigger={({ open, toggle, anchorRef }) => (
            <button
              ref={anchorRef}
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label={ownerMenu ? `Owner actions for ${user.name}` : `More actions for ${user.name}`}
              className={cn(iconBtn, 'border border-primary hover:bg-control-hover', open && 'bg-control-hover')}
            >
              <Icon icon={ownerMenu ? UserSwitchIcon : MoreHorizontalIcon} size={20} />
            </button>
          )}
        >
          {({ close }) => (
            <UserRowMenu
              variant={variant}
              suspendLabel={suspendLabel}
              label={`Actions for ${user.name}`}
              onAction={(id) => {
                close()
                onAction(id)
              }}
            />
          )}
        </AnchoredMenu>
      )}
    </span>
  )
}

/**
 * RowActionsMenu User Active / Invited / Inactive / Owner (rowActions.ts), with the Suspend label
 * swapped for "Deactivate" in Manage Users (Figma 24:8452).
 */
export function UserRowMenu({
  variant,
  suspendLabel = 'Suspend',
  label = 'Actions',
  onAction,
}: {
  variant: RowActionsVariant
  suspendLabel?: string
  label?: string
  onAction?: (id: string) => void
}) {
  const { width, actions } = rowActions[variant]
  return (
    <DropListPanel width={width} label={label}>
      {actions.map((a) => (
        <DropListItem
          key={a.id}
          label={a.id === 'suspend' ? suspendLabel : a.label}
          icon={a.icon}
          destructive={a.destructive}
          onSelect={() => onAction?.(a.id)}
        />
      ))}
    </DropListPanel>
  )
}
