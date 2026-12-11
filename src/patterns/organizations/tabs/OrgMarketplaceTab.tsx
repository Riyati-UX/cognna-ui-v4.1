import { useCallback, useMemo, useState } from 'react'
import { CancelCircleIcon, CheckmarkCircle02Icon, FlashOffIcon, Store01Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { OfferStatus, OrgOffer } from '@/mocks/settings/orgTabs'
import type { RowActionsVariant } from '@/patterns/menus/rowActions'
import { OfferFileModal } from './OfferFileModal'
import { ConfirmModal, RowActions, StatusDot } from './shared'
import { statusFilterFromUrl, useAction, useRows } from './hooks'

/**
 * Figma: "Pattern / Organizations / Marketplace table" — View Organization › MarketPlace requests (78:90027).
 * An offer with versions shows "New version" and its versions (3.1, 3.2 …) as highlighted rows below it.
 * Menus: Requested 78:92461 (Activate → upload 78:93366/78:94356 → toast 78:95359; Reject 78:96363 → 78:97380) ·
 * Active 78:98294 (New version 78:99278/78:100252 · Upload file 78:101236 · Mark as complete 78:102268 → 78:103207 ·
 * Download · Deactivate 78:104143 → 78:105075) · Inactive / Completed (Download).
 * States: loading 78:106027 · empty 78:107012 · no results 78:107660 · error 78:108316 · filter 204:134577 · filtered 204:133566.
 * URL flags: ?tabState=loading|empty|error (or page-wide ?state=) · ?status=Active,Requested (filtered) · ?offer=error (actions fail).
 */
interface Row {
  key: string
  id: string
  name: string
  requestedBy?: { name: string; email: string }
  requestedAt?: string
  activatedAt?: string
  status: OfferStatus
  version: boolean
}

type Action = 'activate' | 'reject' | 'new-version' | 'upload-file' | 'mark-complete' | 'deactivate'

const menuFor = (s: OfferStatus): RowActionsVariant | null =>
  s === 'Active' ? 'Offer · Active' : s === 'Requested' || s === 'Pending' ? 'Offer · Requested' : s === 'New version' ? null : 'Offer · Inactive / Completed'

const flatten = (offers: OrgOffer[]): Row[] =>
  offers.flatMap((o) => [
    { key: o.id, id: o.id, name: o.name, requestedBy: o.requestedBy, requestedAt: o.requestedAt, activatedAt: o.activatedAt, status: o.status, version: false },
    ...(o.versions ?? []).map((v) => ({ key: v.id, id: v.id, name: v.name, activatedAt: v.activatedAt, status: v.status, version: true })),
  ])

const doneCopy: Record<Action, string> = {
  activate: 'Offer activated',
  reject: 'Request rejected',
  'new-version': 'New version added',
  'upload-file': 'File uploaded',
  'mark-complete': 'Offer marked as completed',
  deactivate: 'Offer deactivated',
}

export function OrgMarketplaceTab({ orgId, orgName = 'this organization' }: { orgId: string; orgName?: string }) {
  const toast = useToast()
  const fn = useCallback(() => api.orgTabs.offers(orgId), [orgId])
  const { status, rows: offers, setRows, refetch } = useRows(fn)
  const rows = useMemo(() => offers && flatten(offers), [offers])
  const [pending, setPending] = useState<{ row: Row; action: Action } | null>(null)
  const { busy, run } = useAction()

  const exec = (row: Row, action: Action, file?: string) =>
    run(
      () => api.orgTabs.offerAction(orgId, row.id, action, file),
      (next) => {
        setRows(next)
        setPending(null)
        toast({ tone: 'success', title: doneCopy[action], body: file ? `${row.name} · ${file}` : `${row.name} · ${orgName}` })
      },
      (e) => toast({ tone: 'error', title: 'Couldn’t update the offer', body: e.message }),
    )

  const onAction = (row: Row, id: string) => {
    if (id === 'download') {
      toast({ tone: 'info', title: 'Download started', body: `${row.name} files are downloading.` })
      return
    }
    setPending({ row, action: id as Action })
  }

  const columns: Column<Row>[] = [
    { key: 'id', header: 'ID', width: '70px', cell: (r) => r.id },
    { key: 'name', header: 'Offer name', cell: (r) => <span className="text-fg">{r.name}</span>, searchValue: (r) => r.name },
    {
      key: 'requestedBy',
      header: 'Requested by',
      width: '260px',
      cell: (r) =>
        r.requestedBy && (
          <span className="flex flex-col">
            <span className="text-fg">{r.requestedBy.name}</span>
            <span className="text-xs text-fg-muted">{r.requestedBy.email}</span>
          </span>
        ),
      filter: { value: (r) => r.requestedBy?.name ?? '', search: true },
    },
    { key: 'requestedAt', header: 'Requested at', width: '170px', cell: (r) => r.requestedAt },
    { key: 'activatedAt', header: 'Activated at', width: '170px', cell: (r) => r.activatedAt },
    {
      key: 'status',
      header: 'Status',
      width: '200px',
      cell: (r) => <StatusDot status={r.status} />,
      filter: { value: (r) => r.status, options: ['Active', 'Requested', 'Pending', 'New version', 'Inactive', 'Completed'].map((v) => ({ value: v, label: v })) },
    },
    {
      key: 'action',
      header: 'Action',
      width: '110px',
      align: 'center',
      cell: (r) => {
        const v = menuFor(r.status)
        return v ? (
          <div className="flex justify-center">
            <RowActions variant={v} label={`${r.name} actions`} onAction={(id) => onAction(r, id)} />
          </div>
        ) : null
      },
    },
  ]

  const p = pending
  const name = p && <span className="text-fg">{p.row.name}</span>
  return (
    <>
      <TableBlock
        title="MarketPlace requests"
        count={offers?.length}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.key}
        status={status}
        onRetry={refetch}
        searchPlaceholder="Search by offer name"
        initialFilters={statusFilterFromUrl()}
        rowClassName={(r) => cn(r.version && 'bg-selected-wash')}
        empty={{ title: 'No MarketPlace requests yet', body: 'Offers this organization requests from the MarketPlace will show here.', icon: Store01Icon }}
        error={{ title: 'Couldn’t load MarketPlace requests', body: 'The service did not respond. Check your connection and try again.' }}
      />

      {p && (p.action === 'activate' || p.action === 'new-version' || p.action === 'upload-file') && (
        <OfferFileModal
          title={p.action === 'activate' ? 'Activate offer request' : p.action === 'new-version' ? 'Add new version' : 'Upload file'}
          offerName={p.action === 'new-version' ? undefined : p.row.name}
          submitLabel={p.action === 'activate' ? 'Activate' : 'Add new'}
          busy={busy}
          onSubmit={(f) => exec(p.row, p.action, f.name)}
          onClose={() => setPending(null)}
        />
      )}
      {p?.action === 'reject' && (
        <ConfirmModal
          title="Reject offer request?"
          body={<>Are you sure you want to reject the {name} request from {orgName}?</>}
          icon={CancelCircleIcon}
          tone="destructive"
          confirmLabel="Reject request"
          busy={busy}
          onConfirm={() => exec(p.row, 'reject')}
          onClose={() => setPending(null)}
        />
      )}
      {p?.action === 'mark-complete' && (
        <ConfirmModal
          title="Turn this offer to completed?"
          body={<>Are you sure you want to change the {name} status to Completed?</>}
          icon={CheckmarkCircle02Icon}
          confirmLabel="Mark as complete"
          busy={busy}
          onConfirm={() => exec(p.row, 'mark-complete')}
          onClose={() => setPending(null)}
        />
      )}
      {p?.action === 'deactivate' && (
        <ConfirmModal
          title="Deactivate offer?"
          body={<>Are you sure you want to deactivate {name} for {orgName}? Its files stay available to download.</>}
          icon={FlashOffIcon}
          tone="destructive"
          confirmLabel="Deactivate"
          busy={busy}
          onConfirm={() => exec(p.row, 'deactivate')}
          onClose={() => setPending(null)}
        />
      )}
    </>
  )
}
