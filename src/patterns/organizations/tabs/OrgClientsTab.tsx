import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Add01Icon,
  Alert02Icon,
  ArrowDown01Icon,
  Building03Icon,
  Cancel01Icon,
  Delete02Icon,
  PencilEdit02Icon,
  Search01Icon,
  SearchRemoveIcon,
} from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { OrgClient } from '@/mocks/settings/orgTabs'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { ConfirmModal } from './shared'
import { useAction, useRows } from './hooks'

/**
 * Figma: "Pattern / Organizations / Clients list" — View Organization › Org. clients (67:70484).
 * Header (title + count, search by client name, Add Client) and one card per client org:
 * name · Sector / Added by / Agents / Expiry · footer More ▾ (Row actions: Organization) | Edit.
 * URL flags: ?tabState=loading|empty|error (or page-wide ?state=) · ?clients=error (delete fails).
 * Navigation: Add Client → /settings/organizations/new?parent=<orgId>; Edit → /settings/organizations/<clientId>/edit.
 */
export function OrgClientsTab({ orgId }: { orgId: string }) {
  const toast = useToast()
  const navigate = useNavigate()
  const fn = useCallback(() => api.orgTabs.clients(orgId), [orgId])
  const { status, rows, setRows, refetch } = useRows(fn)
  const [q, setQ] = useState('')
  const [deleting, setDeleting] = useState<OrgClient | null>(null)
  const { busy, run } = useAction()

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (rows ?? []).filter((c) => !t || c.name.toLowerCase().includes(t))
  }, [rows, q])

  const edit = (c: OrgClient) => navigate(`/settings/organizations/${c.id}/edit`)
  const add = () => navigate(`/settings/organizations/new?parent=${encodeURIComponent(orgId)}`)

  const confirmDelete = () =>
    deleting &&
    run(
      () => api.orgTabs.deleteClient(orgId, deleting.id),
      (next) => {
        setRows(next)
        setDeleting(null)
        toast({ tone: 'success', title: 'Client deleted', body: `${deleting.name} and its users no longer have access.` })
      },
      (e) => toast({ tone: 'error', title: 'Couldn’t delete the client', body: e.message }),
    )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-h-[76px] items-center gap-4 rounded-2xl border border-line-brand bg-alpha-50 px-5 py-4">
        <h2 className="flex min-w-0 flex-1 items-center gap-2 text-lg">
          <span className="truncate font-medium">Organization clients</span>
          {status === 'success' && <span className="text-fg-muted">( {rows?.length ?? 0} )</span>}
        </h2>
        <label className="flex h-10 w-80 items-center gap-2 border-l border-line pl-4 text-fg-muted">
          <Icon icon={Search01Icon} size={20} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by client name"
            aria-label="Search by client name"
            disabled={status !== 'success' || !rows?.length}
            className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted"
          />
          {q && (
            <>
              <span className={cn('shrink-0 text-xs', visible.length ? 'text-fg-muted' : 'text-error')}>{visible.length} results</span>
              <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="grid size-5 place-items-center rounded-sm hover:bg-control-hover">
                <Icon icon={Cancel01Icon} size={14} />
              </button>
            </>
          )}
        </label>
        <Button size="lg" leftIcon={<Icon icon={Add01Icon} size={24} />} onClick={add}>
          Add Client
        </Button>
      </div>

      {status === 'loading' &&
        Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-[var(--card-radius)] border border-line bg-card" aria-hidden>
            <div className="border-b border-line bg-alpha-50 px-6 py-5">
              <div className="skeleton h-4 w-48 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
            </div>
            <div className="grid grid-cols-4 gap-6 px-6 py-6">
              {Array.from({ length: 4 }, (_, j) => (
                <div key={j} className="flex flex-col gap-2">
                  <div className="skeleton h-3 w-16 rounded-sm" />
                  <div className="skeleton h-3.5 w-28 rounded-sm" />
                </div>
              ))}
            </div>
            <div className="h-[66px] border-t border-line" />
          </div>
        ))}

      {status === 'error' && (
        <div className="rounded-2xl border border-line bg-alpha-50">
          <StateMessage
            icon={Alert02Icon}
            tone="error"
            title="Couldn’t load clients"
            body="The service did not respond. Check your connection and try again."
            action={<Button variant="secondary" onClick={refetch}>Try again</Button>}
          />
        </div>
      )}

      {status === 'success' && rows?.length === 0 && (
        <div className="rounded-2xl border border-line bg-alpha-50">
          <StateMessage
            icon={Building03Icon}
            title="No clients yet"
            body="Client organizations this MSSP manages will show here."
            action={<Button leftIcon={<Icon icon={Add01Icon} size={20} />} onClick={add}>Add Client</Button>}
          />
        </div>
      )}

      {status === 'success' && !!rows?.length && visible.length === 0 && (
        <div className="rounded-2xl border border-line bg-alpha-50">
          <StateMessage
            icon={SearchRemoveIcon}
            title={`No results for “${q}”`}
            body="Check the spelling or try a different client name."
            action={<Button variant="secondary" onClick={() => setQ('')}>Clear search</Button>}
          />
        </div>
      )}

      {status === 'success' &&
        visible.map((c, i) => (
          <ClientCard key={c.id} client={c} index={i} onEdit={() => edit(c)} onDelete={() => setDeleting(c)} />
        ))}

      {deleting && (
        <ConfirmModal
          title="Delete client?"
          body={
            <>
              <span className="text-fg">{deleting.name}</span>, its users and its data will be removed. You can’t undo this.
            </>
          }
          icon={Delete02Icon}
          tone="destructive"
          confirmLabel="Delete client"
          busy={busy}
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  )
}

/** Figma: client card inside "Pattern / Organizations / Clients list". */
function ClientCard({ client, index, onEdit, onDelete }: { client: OrgClient; index: number; onEdit: () => void; onDelete: () => void }) {
  const fields = [
    ['Sector', client.sector],
    ['Added by', client.addedBy],
    ['Agents', String(client.agents)],
    ['Expiry', client.expiry],
  ]
  return (
    <article className="animate-enter stagger overflow-hidden rounded-[var(--card-radius)] border border-line bg-card" style={{ ['--i' as string]: Math.min(index, 8) }}>
      <header className="border-b border-line bg-alpha-50 px-6 py-4">
        <h3 className="truncate text-base font-medium" title={client.name}>
          {client.name}
        </h3>
      </header>
      <dl className="grid grid-cols-4 gap-6 px-6 py-5">
        {fields.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-fg-muted">{k}</dt>
            <dd className="text-sm">{v}</dd>
          </div>
        ))}
      </dl>
      <footer className="flex border-t border-line">
        <div className="flex flex-1 items-center justify-center py-2">
          <Popover
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                className={cn('flex h-10 items-center gap-2 rounded-md pr-3 pl-4 text-sm hover:bg-control-hover', open && 'bg-control-hover')}
              >
                More <Icon icon={ArrowDown01Icon} size={20} className={cn('transition-transform', open && 'rotate-180')} />
              </button>
            )}
          >
            {({ close }) => (
              <div className="animate-pop origin-top-left">
                <RowActionsMenu
                  variant="Organization"
                  label={`${client.name} actions`}
                  onAction={(id) => {
                    close()
                    if (id === 'edit') onEdit()
                    else onDelete()
                  }}
                />
              </div>
            )}
          </Popover>
        </div>
        <div className="flex flex-1 items-center justify-center border-l border-line py-2">
          <button type="button" onClick={onEdit} className="flex h-12 items-center gap-3 rounded-lg pr-7 pl-6 text-base font-medium text-link hover:bg-control-hover">
            <Icon icon={PencilEdit02Icon} size={24} /> Edit
          </button>
        </div>
      </footer>
    </article>
  )
}
