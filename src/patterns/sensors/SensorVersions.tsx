import { useState } from 'react'
import { Add01Icon, Edit02Icon, MoreHorizontalIcon, Radar01Icon } from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import type { InstallTypeId, SensorType, SensorVersion } from '@/mocks/settings/sensors'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { GuideRow } from './SensorInstallView'

export type VersionAction = 'edit' | 'activate' | 'mark-default' | 'deactivate' | 'delete'

export function VersionStatusBadge({ v }: { v: Pick<SensorVersion, 'status' | 'isDefault'> }) {
  if (v.status === 'inactive')
    return (
      <Badge tone="gray" dot>
        Inactive
      </Badge>
    )
  return (
    <Badge tone="green" dot>
      {v.isDefault ? 'Active (Default)' : 'Active'}
    </Badge>
  )
}

/**
 * Figma: "Pattern / Sensors / Versions" (87:3020; Kubernetes 87:4350; Empty 87:5090).
 * Super user: "Sensors Management" card — install types on the left (selected = yellow edge; Mass shows its
 * description + Video Tutorial), versions on the right (edit + ⋯ row actions "Sensor version · Active/Inactive"),
 * the "Installation guide" row and pagination. States: loading (skeleton rows), empty (No Sensors), error.
 */
export function SensorVersions({
  type,
  versions,
  status,
  onRetry,
  installType,
  onInstallType,
  onNew,
  onAction,
  onGuide,
  highlightId,
}: {
  type: SensorType
  versions: SensorVersion[] | undefined
  status: 'loading' | 'error' | 'success'
  onRetry?: () => void
  installType: InstallTypeId
  onInstallType: (id: InstallTypeId) => void
  onNew: () => void
  onAction: (action: VersionAction, v: SensorVersion) => void
  onGuide: (mode: 'download' | 'preview', v: SensorVersion | undefined) => void
  /** Row that just changed (brief highlight). */
  highlightId?: string | null
}) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [pageKey, setPageKey] = useState(`${type.id}:${installType}`)
  if (pageKey !== `${type.id}:${installType}`) {
    setPageKey(`${type.id}:${installType}`)
    setPage(1)
  }

  const rows = (versions ?? []).filter((v) => v.installType === installType)
  const isEmpty = status === 'success' && (versions?.length ?? 0) === 0
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pages)
  const visible = rows.slice((current - 1) * pageSize, current * pageSize)
  const def = rows.find((v) => v.isDefault)

  return (
    <section className="overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50" aria-labelledby="sensors-mgmt">
      <header className="flex min-h-16 items-center gap-4 border-b border-[var(--table-border)] px-6 py-3">
        <h2 id="sensors-mgmt" className="flex-1 text-base font-medium">
          Sensors Management
        </h2>
        <Button leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={onNew} disabled={status !== 'success'}>
          New Sensor
        </Button>
      </header>

      {status === 'error' && <TableEmptyState type="error" onAction={onRetry} title="We couldn’t load the sensor versions" body="Check your connection and try again." />}

      {isEmpty && (
        <div className="flex flex-col items-center gap-2 py-28 text-center">
          <span className="mb-3 grid size-14 place-items-center rounded-full bg-control text-fg-secondary">
            <Icon icon={Radar01Icon} size={24} />
          </span>
          <p className="text-base font-medium">No sensors</p>
          <p className="text-sm text-fg-muted">No {type.label} sensor versions have been added yet.</p>
          <Button className="mt-4" leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={onNew}>
            Create new
          </Button>
        </div>
      )}

      {(status === 'loading' || (status === 'success' && !isEmpty)) && (
        <div className="flex min-h-[520px]">
          <nav aria-label="Installation type" className="w-[300px] shrink-0 border-r border-[var(--table-border)]">
            <ul>
              {type.installTypes.map((it) => {
                const on = it.id === installType
                return (
                  <li key={it.id}>
                    <button
                      type="button"
                      aria-current={on || undefined}
                      onClick={() => onInstallType(it.id)}
                      className={cn(
                        'w-full border-l-2 px-6 py-4 text-left text-sm transition-colors',
                        on ? 'border-l-warning bg-inset font-medium text-[var(--tone-yellow-fg)]' : 'border-l-transparent hover:bg-hover-wash',
                      )}
                    >
                      {it.label}
                    </button>
                    {on && it.description && (
                      <div className="flex flex-col items-start gap-3 border-l-2 border-l-warning bg-inset px-6 pb-4 text-xs text-fg-secondary">
                        <p>{it.description}</p>
                        <Button variant="secondary" onClick={() => window.open('https://example.com/videos/mass-installation', '_blank', 'noreferrer')}>
                          Video Tutorial
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-1 flex-col">
            <ol aria-label={`${type.label} versions`} aria-busy={status === 'loading' || undefined}>
              {status === 'loading' &&
                Array.from({ length: 6 }, (_, i) => (
                  <li key={i} className="flex h-[65px] items-center gap-4 border-b border-[var(--table-border)] px-6">
                    <div className="skeleton h-3 w-48 !rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
                    <div className="ml-auto skeleton size-10 !rounded-md" />
                    <div className="skeleton size-10 !rounded-md" />
                  </li>
                ))}
              {status === 'success' && rows.length === 0 && (
                <li className="px-6 py-16 text-center text-sm text-fg-muted">
                  No versions for this installation type yet.{' '}
                  <button type="button" onClick={onNew} className="text-link underline underline-offset-4">
                    Add one
                  </button>
                </li>
              )}
              {status === 'success' &&
                visible.map((v, i) => (
                  <li
                    key={v.id}
                    className={cn(
                      'animate-enter stagger relative flex h-[65px] items-center gap-3 border-b has-[[aria-expanded=true]]:z-10 border-[var(--table-border)] px-6 transition-colors',
                      highlightId === v.id && 'bg-selected',
                    )}
                    style={{ ['--i' as string]: i }}
                  >
                    <span className="w-6 text-sm text-fg-muted">{(current - 1) * pageSize + i + 1}.</span>
                    <span className="text-sm font-medium">{v.version}</span>
                    <VersionStatusBadge v={v} />
                    <div className="ml-auto flex items-center gap-2">
                      <Button className="!w-10 !px-0" aria-label={`Edit ${v.version}`} onClick={() => onAction('edit', v)}>
                        <Icon icon={Edit02Icon} size={20} />
                      </Button>
                      <Popover
                        align="end"
                        trigger={({ open, toggle }) => (
                          <Button
                            variant="secondary"
                            className={cn('!w-10 !border-line-focus !px-0', open && '!bg-control-hover')}
                            aria-label={`More actions for ${v.version}`}
                            aria-haspopup="menu"
                            aria-expanded={open}
                            onClick={toggle}
                          >
                            <Icon icon={MoreHorizontalIcon} size={20} />
                          </Button>
                        )}
                      >
                        {({ close }) => (
                          <div className="animate-pop origin-top-right">
                            <RowActionsMenu
                              variant={v.status === 'active' ? 'Sensor version · Active' : 'Sensor version · Inactive'}
                              label={`Actions for ${v.version}`}
                              onAction={(id) => {
                                close()
                                onAction(id as VersionAction, v)
                              }}
                            />
                          </div>
                        )}
                      </Popover>
                    </div>
                  </li>
                ))}
            </ol>

            {status === 'success' && rows.length > 0 && (
              <div className="border-b border-[var(--table-border)]">
                <GuideRow bare onDownload={() => onGuide('download', def)} onPreview={() => onGuide('preview', def)} disabled={!def} />
              </div>
            )}

            {status === 'success' && rows.length > 0 && (
              <div className="mt-auto">
                <Pagination
                  bare
                  page={current}
                  pageSize={pageSize}
                  total={rows.length}
                  onPage={setPage}
                  onPageSize={(s) => {
                    setPageSize(s)
                    setPage(1)
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
