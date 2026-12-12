import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert02Icon, CheckmarkCircle02Icon, FileSyncIcon, ViewIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { PublishedOrg } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { IconAction, TableAddButton } from './RulesTable'

function Box({ checked, mixed, label, onChange }: { checked: boolean; mixed?: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer" onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" className="peer sr-only" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Checkbox checked={checked || !!mixed} className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus" />
    </label>
  )
}

function useSelectColumns(rows: PublishedOrg[] | undefined, selected: string[], onSelect: (ids: string[]) => void) {
  const ids = (rows ?? []).map((r) => r.id)
  const all = ids.length > 0 && ids.every((id) => selected.includes(id))
  return {
    key: 'pick',
    label: 'Select',
    width: '48px',
    header: <Box checked={all} mixed={!all && selected.length > 0} label="Select all organizations" onChange={(on) => onSelect(on ? ids : [])} />,
    cell: (r: PublishedOrg) => <Box checked={selected.includes(r.id)} label={`Select ${r.name}`} onChange={(on) => onSelect(on ? [...selected, r.id] : selected.filter((x) => x !== r.id))} />,
  } satisfies Column<PublishedOrg>
}

/**
 * Figma: "Pattern / Investigate / Published organizations table" (349:124660) — Published Organizations (n),
 * search by name, Publish More; ID / Organization / Hosts No. Row hover (1.1), loading (1.2), empty (3).
 */
export function PublishedOrgsTable({
  rows,
  status,
  onRetry,
  onPublishMore,
  selected,
  onSelect,
}: {
  rows: PublishedOrg[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  onPublishMore: () => void
  selected: string[]
  onSelect: (ids: string[]) => void
}) {
  const navigate = useNavigate()
  const pick = useSelectColumns(rows, selected, onSelect)
  const columns = useMemo<Column<PublishedOrg>[]>(
    () => [
      ...(rows && rows.length ? [pick] : []),
      { key: 'no', header: 'ID', width: '110px', cell: (r) => r.no },
      { key: 'name', header: 'Organization', cell: (r) => <span className="text-fg">{r.name}</span>, searchValue: (r) => r.name, filter: { value: (r) => r.name, search: true } },
      { key: 'hosts', header: 'Hosts No', align: 'right', width: '160px', cell: (r) => r.hosts },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, selected],
  )
  return (
    <TableBlock
      title="Published Organizations"
      count={rows?.length}
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by name"
      onRowClick={(r) => navigate(withFlags(`/settings/organizations/${r.id}`))}
      rowClassName={(r) => (selected.includes(r.id) ? 'bg-selected-wash' : undefined)}
      toolbar={<TableAddButton label="Publish More" onClick={onPublishMore} />}
      empty={{ title: 'No organizations', body: 'There are no organizations has been published yet', icon: FileSyncIcon }}
      error={{ title: 'Couldn’t load the organizations', body: 'Something went wrong. Try again.' }}
    />
  )
}

/**
 * Figma: Hunt Status [2] "Publish new Organization" side panel — pick organizations (eye opens the org),
 * footer Copy URL (sensor download link) + Download Sensor, which publishes the hunt to the selection.
 */
export function PublishPanel({
  huntName,
  rows,
  status,
  onRetry,
  onClose,
  onPublish,
  onCopyUrl,
}: {
  huntName: string
  rows: PublishedOrg[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onClose: () => void
  onPublish: (ids: string[]) => Promise<unknown>
  onCopyUrl: () => void
}) {
  const navigate = useNavigate()
  const [selected, setSelected] = useState<string[]>([])
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const pick = useSelectColumns(rows, selected, setSelected)
  const columns: Column<PublishedOrg>[] = [
    pick,
    { key: 'no', header: 'ID', width: '80px', cell: (r) => r.no },
    { key: 'name', header: 'Organization', cell: (r) => <span className="block max-w-[200px] truncate" title={r.name}>{r.name}</span>, searchValue: (r) => r.name },
    { key: 'hosts', header: 'Hosts No', align: 'right', width: '100px', cell: (r) => r.hosts },
    { key: 'action', header: 'Action', width: '80px', cell: (r) => <IconAction label={`View ${r.name}`} icon={ViewIcon} onClick={() => navigate(withFlags(`/settings/organizations/${r.id}`))} /> },
  ]
  const publish = async () => {
    setTried(true)
    if (!selected.length) return
    setBusy(true)
    setFailed(null)
    try {
      await onPublish(selected)
    } catch (e) {
      setFailed((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <SidePanel
      title={huntName}
      subtitle={<span className="text-base font-medium text-link">Publish new Organization</span>}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="lg" onClick={onCopyUrl} disabled={busy}>
            Copy URL
          </Button>
          <Button size="lg" onClick={publish} loading={busy}>
            {busy ? 'Publishing…' : selected.length ? `Download Sensor (${selected.length})` : 'Download Sensor'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {failed && (
          <NotificationBanner tone="error" title="Couldn’t publish the hunt">
            {failed}
          </NotificationBanner>
        )}
        {tried && !selected.length && (
          <NotificationBanner tone="warning" title="Select at least one organization">
            Pick the organizations to publish “{huntName}” to.
          </NotificationBanner>
        )}
        <TableBlock
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          status={status}
          onRetry={onRetry}
          searchPlaceholder="Search by name"
          onRowClick={(r) => setSelected((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))}
          rowClassName={(r) => (selected.includes(r.id) ? 'bg-selected-wash' : undefined)}
          empty={{ title: 'Published everywhere', body: 'This hunt is already published to every organization.', icon: CheckmarkCircle02Icon }}
        />
      </div>
    </SidePanel>
  )
}

/** Figma: "Modal · End Publish" [4] / submitting [4.1]. */
export function EndPublishModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <Modal
      title="End Publish"
      icon={Alert02Icon}
      tone="destructive"
      description="Are you sure you want to end this hunt publishing?"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            No, Keep it
          </Button>
          <Button
            variant="danger"
            size="lg"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setFailed(null)
              try {
                await onConfirm()
              } catch (e) {
                setFailed((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Ending…' : 'Yes, Confirm'}
          </Button>
        </>
      }
    >
      {failed ? (
        <NotificationBanner tone="error" title="Couldn’t end publishing">
          {failed}
        </NotificationBanner>
      ) : undefined}
    </Modal>
  )
}
