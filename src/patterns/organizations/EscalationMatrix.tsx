import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Add01Icon,
  Alert02Icon,
  ArrowDown02Icon,
  ArrowUp02Icon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  InformationCircleIcon,
  SecurityCheckIcon,
  UserAdd01Icon,
  UserRemove01Icon,
  Exchange01Icon,
  Clock01Icon,
} from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { EscalationContact, EscalationMatrixData, HistoryEntry, TierId } from '@/mocks/settings/myOrganization'
import { EscalationContactsSheet } from './EscalationContactsSheet'
import { escalationTiers, fmtShort, fmtUpdated, tierLabel } from './EscalationTiers'

const iconBtn = 'grid size-8 place-items-center rounded-md border transition-colors disabled:opacity-40'

/**
 * Figma: "Pattern / Organizations / Escalation matrix" — client editing (94:4215), MSSP editing (79:107479),
 * read-only (79:109489), empty (79:111115), remove contact (94:6651 · 79:111774), done (79:113178).
 * Shared by My Organization (client / MSSP own org) and View Organization › Escalation Matrix.
 *   mode='edit'     add contacts per tier (platform users or manual), reorder, edit manual contacts, remove
 *   mode='readonly' no actions + "Read-only" banner
 * States: loading skeleton, error + retry, empty (set up), change history with pagination.
 */
export function EscalationMatrix({ orgId, mode }: { orgId: string; mode: 'edit' | 'readonly' }) {
  return <MatrixInner key={orgId} orgId={orgId} mode={mode} />
}

function MatrixInner({ orgId, mode }: { orgId: string; mode: 'edit' | 'readonly' }) {
  const load = useCallback(() => api.myOrg.getEscalation(orgId), [orgId])
  const q = useMockQuery(load)
  const [local, setLocal] = useState<EscalationMatrixData | null>(null)
  const data = local ?? q.data
  const toast = useToast()
  const [sheet, setSheet] = useState<{ tier: TierId; editing?: EscalationContact } | null>(null)
  const [removing, setRemoving] = useState<EscalationContact | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [flashId, setFlashId] = useState<string | null>(null)

  const refresh = async () => {
    const fresh = await api.myOrg.getEscalation(orgId).catch(() => null)
    if (fresh) setLocal(fresh)
    else q.refetch()
  }
  const isMine = orgId === 'my-org'
  const edit = mode === 'edit'

  if (q.status === 'loading' && !local) return <MatrixSkeleton />
  if (q.status === 'error' && !local)
    return (
      <section className="rounded-2xl border border-line bg-card">
        <TableEmptyState type="error" onAction={q.refetch} title="We couldn’t load the escalation matrix" body="Check your connection and try again." />
      </section>
    )
  if (!data) return null

  const count = data.contacts.length
  const tiersUsed = new Set(data.contacts.map((c) => c.tier)).size

  const move = async (c: EscalationContact, dir: -1 | 1) => {
    setBusyId(c.id)
    try {
      await api.myOrg.moveContact(orgId, c.id, dir)
      await refresh()
      setFlashId(c.id)
      setTimeout(() => setFlashId((x) => (x === c.id ? null : x)), 1500)
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t change the call order', body: (e as Error).message })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="animate-enter flex flex-col gap-2 rounded-2xl border border-line bg-card px-5 py-5" aria-labelledby="esc-title">
        <div className="flex items-start gap-3">
          <h2 id="esc-title" className="flex-1 text-lg font-medium">
            Escalation Matrix
          </h2>
          <Badge tone="green">
            <Icon icon={SecurityCheckIcon} size={14} /> Visible to COGNNA SOC
          </Badge>
        </div>
        <p className="text-sm text-fg-secondary">
          {isMine
            ? 'Who COGNNA SOC contacts at your organization during an incident, in call order.'
            : edit
              ? `Who your SOC contacts at ${data.orgName} during an incident, in call order. You can update it on the client’s behalf — changes are logged under your name and visible to the client.`
              : `Who COGNNA SOC contacts at ${data.orgName} during an incident, in call order.`}
        </p>
        <p className="flex flex-wrap gap-x-4 text-xs text-fg-muted">
          {data.updatedAt ? (
            <span>
              Last updated {fmtUpdated(data.updatedAt)} by {data.updatedBy}
            </span>
          ) : (
            <span>Not set up yet</span>
          )}
          <span>
            {count} contact{count === 1 ? '' : 's'}
            {count ? ` across ${tiersUsed} tier${tiersUsed === 1 ? '' : 's'}` : ''}
          </span>
        </p>
      </section>

      {!edit && (
        <NotificationBanner tone="info" title={`Read-only. This list is owned by ${data.orgName}. If a contact is wrong, ask the customer to update it here or in the user’s profile.`} />
      )}

      {count === 0 ? (
        <section className="animate-enter flex flex-col items-center gap-3 rounded-2xl border border-line-focus bg-card px-6 py-16 text-center">
          <span className="mb-2 grid size-16 place-items-center rounded-full bg-control text-fg-secondary">
            <Icon icon={UserAdd01Icon} size={28} />
          </span>
          <h3 className="text-base font-medium">Set up the escalation matrix</h3>
          <p className="max-w-lg text-sm text-fg-muted">
            Replace the spreadsheet. Choose who COGNNA analysts should call first, who investigates, and who in management needs to know. Pick platform users (details stay in sync) or add people manually.
          </p>
          {edit ? (
            <Button variant="secondary" className="mt-2 !border-line-focus" leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={() => setSheet({ tier: 1 })}>
              Add first responders
            </Button>
          ) : (
            <p className="text-sm text-fg-secondary">{data.orgName} hasn’t added any contacts yet.</p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {escalationTiers.map((t) => (
              <Badge key={t.id} tone={t.tone}>
                {tierLabel(t.id)}
              </Badge>
            ))}
          </div>
        </section>
      ) : (
        escalationTiers.map((t, ti) => {
          const rows = data.contacts.filter((c) => c.tier === t.id)
          return (
            <section
              key={t.id}
              aria-labelledby={`tier-${t.id}`}
              className="animate-enter stagger overflow-hidden rounded-2xl border border-l-2 border-line bg-card"
              style={{ borderLeftColor: `var(--tone-${t.tone}-solid)`, ['--i' as string]: ti }}
            >
              <header className="flex items-start gap-3 px-5 py-5">
                <span className="mt-6 grid size-6 place-items-center rounded-md" style={{ color: `var(--tone-${t.tone}-fg)`, background: `var(--tone-${t.tone}-bg)` }}>
                  <Icon icon={t.icon} size={14} />
                </span>
                <div className="flex flex-1 flex-col gap-1">
                  <h3 id={`tier-${t.id}`} className="flex items-center gap-2 text-base font-medium">
                    Tier {t.id} · {t.name}
                    <Badge tone={t.tone}>
                      {rows.length} contact{rows.length === 1 ? '' : 's'}
                    </Badge>
                  </h3>
                  <p className="text-sm font-medium" style={{ color: `var(--tone-${t.tone}-fg)` }}>
                    {t.focus}
                  </p>
                  <p className="text-sm text-fg-muted">{t.body}</p>
                </div>
                {edit && (
                  <Button variant="secondary" className="!bg-transparent" leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={() => setSheet({ tier: t.id })}>
                    Add contacts
                  </Button>
                )}
              </header>
              {rows.length === 0 ? (
                <p className="border-t border-[var(--table-border)] px-5 py-6 text-sm text-fg-muted">
                  No contacts in this tier yet.
                  {edit && (
                    <button type="button" onClick={() => setSheet({ tier: t.id })} className="ml-1 text-link underline underline-offset-4">
                      Add contacts
                    </button>
                  )}
                </p>
              ) : (
                <table className="w-full table-fixed text-sm">
                  <thead>
                    <tr className="h-[var(--table-header-comfortable)] bg-[var(--table-head-bg)] text-left text-xs text-[var(--table-head-text)]">
                      <th scope="col" className="w-20 px-4 font-normal">Order</th>
                      <th scope="col" className="w-[24%] px-4 font-normal">Contact</th>
                      <th scope="col" className="w-[30%] px-4 font-normal">Email</th>
                      <th scope="col" className="px-4 font-normal">Phone</th>
                      <th scope="col" className="w-32 px-4 font-normal">Type / Role</th>
                      {edit && <th scope="col" className="w-44 px-4 font-normal">Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c, i) => (
                      <tr
                        key={c.id}
                        className={cn(
                          'group h-[var(--table-row-comfortable)] border-t border-[var(--table-border)] text-fg-secondary transition-colors',
                          flashId === c.id && 'bg-selected',
                        )}
                      >
                        <td className="px-4">
                          <span className="grid size-6 place-items-center rounded-sm bg-control text-xs">{i + 1}</span>
                        </td>
                        <td className="px-4">
                          <span className="flex items-center gap-2">
                            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line-strong text-2xs" aria-hidden>
                              {c.name[0]}
                            </span>
                            <span className="flex flex-col">
                              <span className="text-fg">{c.name}</span>
                              <span className="text-xs text-fg-muted">{c.jobTitle}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-4">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate">{c.email}</span>
                            <CopyBtn value={c.email} />
                          </span>
                        </td>
                        <td className="px-4">
                          {c.phone ? (
                            c.phone
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                              <Icon icon={Alert02Icon} size={16} className="text-[var(--tone-yellow-fg)]" /> Not set on profile
                            </span>
                          )}
                        </td>
                        <td className="px-4">
                          <Badge tone={c.role === 'Admin' ? 'blue' : 'gray'}>{c.role}</Badge>
                        </td>
                        {edit && (
                          <td className="px-4">
                            <span className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Move ${c.name} up`}
                                disabled={i === 0 || busyId === c.id}
                                onClick={() => move(c, -1)}
                                className={cn(iconBtn, 'border-transparent text-fg-muted hover:bg-control-hover hover:text-fg')}
                              >
                                <Icon icon={ArrowUp02Icon} size={16} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Move ${c.name} down`}
                                disabled={i === rows.length - 1 || busyId === c.id}
                                onClick={() => move(c, 1)}
                                className={cn(iconBtn, 'border-transparent text-fg-muted hover:bg-control-hover hover:text-fg')}
                              >
                                <Icon icon={ArrowDown02Icon} size={16} />
                              </button>
                              {c.source === 'manual' && (
                                <button type="button" aria-label={`Edit ${c.name}`} onClick={() => setSheet({ tier: c.tier, editing: c })} className={cn(iconBtn, 'border-primary bg-primary text-fg hover:bg-primary-hover')}>
                                  <Icon icon={Edit02Icon} size={16} />
                                </button>
                              )}
                              <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setRemoving(c)} className={cn(iconBtn, 'border-line-focus text-fg hover:bg-control-hover')}>
                                <Icon icon={Delete02Icon} size={16} />
                              </button>
                            </span>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )
        })
      )}

      <ChangeHistory entries={data.history} />

      {sheet && (
        <EscalationContactsSheet
          orgId={orgId}
          tier={sheet.tier}
          editing={sheet.editing}
          onClose={() => setSheet(null)}
          onDone={async (msg) => {
            setSheet(null)
            await refresh()
            toast({ tone: 'success', title: msg, body: 'COGNNA analysts see the change right away.' })
          }}
        />
      )}
      {removing && (
        <RemoveContactModal
          contact={removing}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await api.myOrg.removeContact(orgId, removing.id)
            const name = removing.name
            setRemoving(null)
            await refresh()
            toast({ tone: 'success', title: `${name} removed`, body: `They’re no longer in ${tierLabel(removing.tier)}.` })
          }}
        />
      )}
    </div>
  )
}

function CopyBtn({ value }: { value: string }) {
  const toast = useToast()
  return (
    <button
      type="button"
      aria-label={`Copy ${value}`}
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => {})
        toast({ tone: 'success', title: 'Email copied' })
      }}
      className="grid size-6 place-items-center rounded-sm text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-fg focus-visible:opacity-100"
    >
      <Icon icon={Copy01Icon} size={16} />
    </button>
  )
}

/** Figma: Remove contact (94:6651 / 79:111774). */
function RemoveContactModal({ contact, onConfirm, onClose }: { contact: EscalationContact; onConfirm: () => Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Modal
      title={`Remove ${contact.name}?`}
      icon={Delete02Icon}
      tone="destructive"
      busy={busy}
      onClose={onClose}
      description={`They’ll be removed from ${tierLabel(contact.tier)}. COGNNA analysts will stop seeing them as a contact immediately.${contact.source === 'platform' ? ' Their platform account isn’t affected.' : ''}`}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button
            size="lg"
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setError(null)
              try {
                await onConfirm()
              } catch (e) {
                setError((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Removing…' : 'Remove contact'}
          </Button>
          <Button size="lg" variant="secondary" className="!bg-transparent" onClick={onClose} disabled={busy}>
            No, keep them
          </Button>
        </div>
      }
    >
      {error && (
        <div className="pt-2 text-left">
          <NotificationBanner tone="error" title="Couldn’t remove this contact">
            {error}
          </NotificationBanner>
        </div>
      )}
    </Modal>
  )
}

const historyIcon: Record<HistoryEntry['kind'], { icon: IconSvgElement; tone: string }> = {
  added: { icon: UserAdd01Icon, tone: 'green' },
  removed: { icon: UserRemove01Icon, tone: 'red' },
  reordered: { icon: Exchange01Icon, tone: 'blue' },
  edited: { icon: Edit02Icon, tone: 'cyan' },
  sla: { icon: Clock01Icon, tone: 'yellow' },
}

function ChangeHistory({ entries }: { entries: HistoryEntry[] }) {
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(5)
  const pages = Math.max(1, Math.ceil(entries.length / size))
  const cur = Math.min(page, pages)
  const visible = entries.slice((cur - 1) * size, cur * size)
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-card" aria-labelledby="esc-history">
      <header className="flex items-center gap-3 px-5 py-5">
        <h3 id="esc-history" className="flex-1 text-base font-medium">
          Change history
        </h3>
        <Link to={`/settings/audit-logs${window.location.search}`} className="text-sm font-medium text-link underline underline-offset-4 hover:text-fg">
          View all in Audit logs
        </Link>
      </header>
      {entries.length === 0 ? (
        <p className="flex items-center gap-2 border-t border-[var(--table-border)] px-5 py-5 text-sm text-fg-muted">
          <Icon icon={InformationCircleIcon} size={16} /> No changes yet.
        </p>
      ) : (
        <>
          <ul>
            {visible.map((h) => {
              const ic = historyIcon[h.kind]
              return (
                <li key={h.id} className="flex items-center gap-3 border-t border-[var(--table-border)] bg-inset/40 px-5 py-2.5 text-sm">
                  <span className="grid size-5 place-items-center rounded-full" style={{ color: `var(--tone-${ic.tone}-fg)`, background: `var(--tone-${ic.tone}-bg)` }}>
                    <Icon icon={ic.icon} size={12} />
                  </span>
                  <span className="flex-1 text-fg-secondary">{h.text}</span>
                  <time dateTime={h.at} className="text-xs text-fg-muted">
                    {fmtShort(h.at)}
                  </time>
                </li>
              )
            })}
          </ul>
          <Pagination
            bare
            page={cur}
            pageSize={size}
            pageSizes={[5, 10, 20]}
            total={entries.length}
            onPage={setPage}
            onPageSize={(s) => {
              setSize(s)
              setPage(1)
            }}
          />
        </>
      )}
    </section>
  )
}

function MatrixSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading escalation matrix">
      <div className="skeleton h-[104px] !rounded-2xl" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
          <div className="skeleton h-4 w-56 !rounded-sm" />
          <div className="skeleton h-3 w-80 !rounded-sm" />
          {[0, 1, 2].map((r) => (
            <div key={r} className="skeleton h-10 !rounded-md" style={{ animationDelay: `${r * 80}ms` }} />
          ))}
        </div>
      ))}
    </div>
  )
}
