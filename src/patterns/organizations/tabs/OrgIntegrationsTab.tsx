import { useCallback, useState } from 'react'
import { CancelCircleIcon, FlashIcon, FlashOffIcon, Plug01Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/mocks/api'
import type { OrgIntegration } from '@/mocks/settings/orgTabs'
import type { RowActionsVariant } from '@/patterns/menus/rowActions'
import { ConfirmModal, RowActions, StatusDot } from './shared'
import { statusFilterFromUrl, useAction, useRows } from './hooks'

/**
 * Figma: "Pattern / Organizations / Integrations table" — View Organization › Integrations (67:73915).
 * States: loading 67:87736 · empty 67:88663 · filter 204:132611 · filtered 204:131590.
 * Row menus (Pattern / Menus / Row actions): Active 67:76039 → Deactivate confirm 67:76959 → toast 67:77995;
 * Inactive 67:79013 → Activate confirm 67:79929 → toast 67:80886; Requested 67:81853 → Activate, or
 * Cancel request confirm 67:82794 → toast 67:83746.
 * URL flags: ?tabState=loading|empty|error (or page-wide ?state=) · ?integration=error (action fails).
 */
type Pending = { row: OrgIntegration; action: 'activate' | 'deactivate' | 'cancel-request' }

const copy = {
  activate: { title: 'Activate integration?', confirm: 'Activate', icon: FlashIcon, tone: 'default', done: 'Integration activated' },
  deactivate: { title: 'Deactivate integration?', confirm: 'Deactivate', icon: FlashOffIcon, tone: 'destructive', done: 'Integration deactivated' },
  'cancel-request': { title: 'Cancel request?', confirm: 'Cancel request', icon: CancelCircleIcon, tone: 'destructive', done: 'Request cancelled' },
} as const

export function OrgIntegrationsTab({ orgId, orgName = 'this organization' }: { orgId: string; orgName?: string }) {
  const toast = useToast()
  const fn = useCallback(() => api.orgTabs.integrations(orgId), [orgId])
  const { status, rows, setRows, refetch } = useRows(fn)
  const [pending, setPending] = useState<Pending | null>(null)
  const { busy, run } = useAction()

  const body = (p: Pending) => {
    const n = <span className="text-fg">{p.row.name}</span>
    if (p.action === 'activate') return <>Are you sure you want to activate {n} for {orgName}? It starts sending data right away.</>
    if (p.action === 'deactivate') return <>Are you sure you want to deactivate {n} for {orgName}? It stops sending data until you activate it again.</>
    return <>Are you sure you want to cancel the {n} request for {orgName}?</>
  }

  const confirm = () => {
    if (!pending) return
    const c = copy[pending.action]
    run(
      () => api.orgTabs.setIntegration(orgId, pending.row.id, pending.action),
      (next) => {
        setRows(next)
        setPending(null)
        toast({ tone: 'success', title: c.done, body: `${pending.row.name} · ${orgName}` })
      },
      (e) => toast({ tone: 'error', title: `Couldn’t ${c.confirm.toLowerCase()}`, body: e.message }),
    )
  }

  const columns: Column<OrgIntegration>[] = [
    { key: 'id', header: 'ID', width: '70px', cell: (r) => r.id },
    { key: 'name', header: 'Integration', cell: (r) => <span className="text-fg">{r.name}</span>, searchValue: (r) => r.name },
    { key: 'requestedAt', header: 'Requested at', width: '200px', cell: (r) => r.requestedAt },
    { key: 'activatedAt', header: 'Activated at', width: '200px', cell: (r) => r.activatedAt ?? '—' },
    {
      key: 'status',
      header: 'Status',
      width: '240px',
      cell: (r) => <StatusDot status={r.status} />,
      filter: { value: (r) => r.status, options: ['Active', 'Inactive', 'Requested'].map((v) => ({ value: v, label: v })) },
    },
    {
      key: 'action',
      header: 'Action',
      width: '120px',
      align: 'center',
      cell: (r) => (
        <div className="flex justify-center">
          <RowActions
            variant={`Integration · ${r.status}` as RowActionsVariant}
            label={`${r.name} actions`}
            onAction={(id) => setPending({ row: r, action: id as Pending['action'] })}
          />
        </div>
      ),
    },
  ]

  const c = pending && copy[pending.action]
  return (
    <>
      <TableBlock
        title="Integrations list"
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        status={status}
        onRetry={refetch}
        searchPlaceholder="Search by integration name"
        initialFilters={statusFilterFromUrl()}
        empty={{ title: 'No integrations yet', body: 'Integrations this organization requests or activates will show here.', icon: Plug01Icon }}
        error={{ title: 'Couldn’t load integrations', body: 'The service did not respond. Check your connection and try again.' }}
      />
      {pending && c && (
        <ConfirmModal
          title={c.title}
          body={body(pending)}
          icon={c.icon}
          tone={c.tone}
          confirmLabel={c.confirm}
          cancelLabel={pending.action === 'cancel-request' ? 'No, Keep it' : 'No, Cancel'}
          busy={busy}
          onConfirm={confirm}
          onClose={() => setPending(null)}
        />
      )}
    </>
  )
}

