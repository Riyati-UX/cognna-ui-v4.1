import { useCallback, useEffect, useMemo, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { Alert02Icon, ArrowDataTransferVerticalIcon, Cancel01Icon, Clock01Icon, MinusSignIcon, PlusSignIcon, SecurityCheckIcon } from '@hugeicons/core-free-icons'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { SlaPolicyData, SlaRow, SlaUnit } from '@/mocks/settings/myOrganization'
import { fmtShort } from './EscalationTiers'
import { DiscardChangesModal } from './SlaDiscardModal'

const order = ['critical', 'high', 'medium', 'low'] as const
const hours = (r: SlaRow) => r.target * (r.unit === 'days' ? 24 : 1)
const max = { hrs: 720, days: 30 }
const label = (s: SlaRow['severity']) => s[0].toUpperCase() + s.slice(1)

/** 43.2 → "43h 12m" */
function dur(h: number) {
  const mins = Math.round(h * 60)
  const H = Math.floor(mins / 60)
  const M = mins % 60
  return H && M ? `${H}h ${M}m` : H ? `${H}h` : `${M}m`
}
const short = (r: SlaRow) => `${r.target}${r.unit === 'hrs' ? 'h' : 'd'} @ ${r.warnAt}%`

/** Ordering rule: a more severe level can't have a longer target than a less severe one. */
function validate(rows: SlaRow[]): Record<string, string | undefined> {
  const by = Object.fromEntries(rows.map((r) => [r.severity, r]))
  const out: Record<string, string | undefined> = {}
  order.forEach((s, i) => {
    const r = by[s]
    if (!r) return
    if (r.target < 1 || r.target > max[r.unit]) out[s] = `Enter 1–${max[r.unit]} ${r.unit}`
    const next = order.slice(i + 1).map((n) => by[n]).find(Boolean)
    if (!out[s] && next && hours(r) > hours(next)) out[s] = `Must not be longer than ${label(next.severity)} (${next.target} ${next.unit})`
  })
  return out
}

/**
 * Figma: "Pattern / Organizations / SLA policy" — MSSP editing (79:114546), edited (79:115683),
 * save confirm (79:116799), saved (79:117794), error (79:118689), client view-only (79:119827 · 94:6652),
 * no access (79:120710). Shared by My Organization and View Organization › SLA Policy.
 *   mode='edit'      MTTR target stepper + hrs/days, near-breach slider + %, Discard / Save bar, confirm modal,
 *                    unsaved-changes guard, ordering validation
 *   mode='readonly'  targets + "at 80% · 1h 36m"
 *   mode='no-access' permission message
 */
export function SlaPolicy({ orgId, mode }: { orgId: string; mode: 'edit' | 'readonly' | 'no-access' }) {
  if (mode === 'no-access')
    return (
      <section className="rounded-2xl border border-line bg-card">
        <TableEmptyState type="no-access" title="You don’t have access to the SLA policy" body="Ask your administrator for the SLA permission to view or change MTTR targets." />
      </section>
    )
  return <SlaPolicyInner orgId={orgId} edit={mode === 'edit'} />
}

function SlaPolicyInner({ orgId, edit }: { orgId: string; edit: boolean }) {
  const load = useCallback(() => api.myOrg.getSla(orgId), [orgId])
  const q = useMockQuery(load)
  const [saved, setSaved] = useState<SlaPolicyData | null>(null)
  const policy = saved ?? q.data
  const [rows, setRows] = useState<SlaRow[] | null>(null)
  const [desc, setDesc] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [bannerOpen, setBannerOpen] = useState(true)
  const toast = useToast()

  useEffect(() => {
    if (q.data && !rows) setRows(structuredClone(q.data.rows))
  }, [q.data, rows])

  const base = policy?.rows ?? []
  const changed = useMemo(
    () => (rows ?? []).filter((r) => {
      const b = base.find((x) => x.severity === r.severity)
      return b && (b.target !== r.target || b.unit !== r.unit || b.warnAt !== r.warnAt)
    }),
    [rows, base],
  )
  const dirty = edit && changed.length > 0
  const errors = validate(rows ?? [])
  const invalid = Object.values(errors).some(Boolean)

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  if (q.status === 'loading' && !policy) return <SlaSkeleton />
  if (q.status === 'error' && !policy)
    return (
      <section className="rounded-2xl border border-line bg-card">
        <TableEmptyState type="error" onAction={q.refetch} title="We couldn’t load the SLA policy" body="Check your connection and try again." />
      </section>
    )
  if (!policy || !rows) return <SlaSkeleton />

  const sorted = [...rows].sort((a, b) => (order.indexOf(a.severity) - order.indexOf(b.severity)) * (desc ? -1 : 1))
  const set = (sev: SlaRow['severity'], patch: Partial<SlaRow>) => setRows((rs) => rs!.map((r) => (r.severity === sev ? { ...r, ...patch } : r)))

  return (
    <div className="flex flex-col gap-6">
      <section className="animate-enter overflow-hidden rounded-2xl border border-line bg-card" aria-labelledby="sla-title">
        <header className="flex items-center gap-4 px-5 py-4">
          <span className="grid size-8 place-items-center rounded-md bg-[var(--tone-blue-bg)] text-[var(--tone-blue-fg)]">
            <Icon icon={SecurityCheckIcon} size={18} />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="sla-title" className="flex flex-wrap items-center gap-2 text-lg font-medium">
              Default SLA Policy
              <Badge tone="blue">Applies to all organizations</Badge>
              <Badge tone="violet">Custom per-customer profiles</Badge>
              {!edit && <Badge tone="gray">Read-only</Badge>}
            </h2>
            <p className="text-xs text-fg-muted">
              Last updated by {policy.updatedBy} · {fmtShort(policy.updatedAt)} UTC
            </p>
          </div>
        </header>

        <table className="w-full text-sm">
          <thead>
            <tr className="h-[var(--table-header-comfortable)] border-y border-line-brand bg-[var(--table-head-bg)] text-left text-xs text-[var(--table-head-text)]">
              <th scope="col" className="w-[260px] px-4 font-normal" aria-sort={desc ? 'descending' : 'ascending'}>
                <button type="button" onClick={() => setDesc((d) => !d)} className="flex w-full items-center justify-between hover:text-fg">
                  Severity <Icon icon={ArrowDataTransferVerticalIcon} size={14} />
                </button>
              </th>
              <th scope="col" className="px-4 font-normal">MTTR target</th>
              {edit && <th scope="col" className="px-4 font-normal">Near-breach warning</th>}
              <th scope="col" className={cn('px-4 font-normal', edit && 'w-40')}>Warning starts at</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const warn = dur((hours(r) * r.warnAt) / 100)
              const err = edit ? errors[r.severity] : undefined
              const isChanged = changed.includes(r)
              return (
                <tr key={r.severity} className={cn('border-t border-[var(--table-border)] text-fg-secondary transition-colors', isChanged && 'bg-selected-wash')}>
                  <td className="h-[73px] px-4">
                    <SeverityBadge level={r.severity} />
                  </td>
                  {edit ? (
                    <>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Stepper
                            value={r.target}
                            min={1}
                            max={max[r.unit]}
                            label={`${label(r.severity)} MTTR target`}
                            invalid={!!err}
                            onChange={(v) => set(r.severity, { target: v })}
                          />
                          <Segmented value={r.unit} label={`${label(r.severity)} unit`} onChange={(u) => set(r.severity, { unit: u, target: Math.min(r.target, max[u]) })} />
                        </div>
                        {err && (
                          <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-error">
                            <Icon icon={Alert02Icon} size={12} /> {err}
                          </p>
                        )}
                      </td>
                      <td className="px-4">
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={50}
                            max={95}
                            step={1}
                            value={r.warnAt}
                            aria-label={`${label(r.severity)} near-breach warning`}
                            onChange={(e) => set(r.severity, { warnAt: Number(e.target.value) })}
                            className="h-1 w-60 cursor-pointer accent-[var(--primary)]"
                          />
                          <Stepper value={r.warnAt} min={50} max={95} suffix="%" label={`${label(r.severity)} warning percent`} onChange={(v) => set(r.severity, { warnAt: v })} />
                        </div>
                      </td>
                      <td className="px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-control px-2 py-1 text-sm font-medium text-fg-secondary">
                          {warn} <Icon icon={Clock01Icon} size={16} />
                        </span>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 text-fg">
                        {r.target}
                        {r.unit}
                      </td>
                      <td className="px-4 text-fg">
                        at {r.warnAt}% · {warn}
                      </td>
                    </>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      {edit
        ? bannerOpen && (
            <NotificationBanner
              tone="info"
              title={`Changes apply immediately to new cases and to cases whose MTTR is still running (${policy.runningCases} right now). Recorded MTTRs and their SLA results do not change. The clock runs 24/7. Defaults: Critical 2h, High 6h, Medium 24h, Low 48h.`}
              action={
                <button type="button" aria-label="Dismiss" onClick={() => setBannerOpen(false)} className="grid size-7 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
                  <Icon icon={Cancel01Icon} size={16} />
                </button>
              }
            />
          )
        : (
            <NotificationBanner
              tone="info"
              title="MTTR is measured from the first alert at case creation until our SOC hands the case to you (On Hold: Pending Customer Action) or closes it. The clock runs 24/7. Time your team spends on a requested action is shown as Customer Hold Time and does not affect the SLA."
            />
          )}

      {dirty && (
        <div className="animate-enter flex items-center justify-end gap-3 rounded-2xl border border-line bg-card px-5 py-4">
          <span className="mr-auto text-sm text-fg-muted">
            {changed.length} unsaved change{changed.length > 1 ? 's' : ''}
          </span>
          <Button variant="secondary" className="!bg-transparent" onClick={() => setRows(structuredClone(base))}>
            Discard
          </Button>
          <Button onClick={() => setConfirm(true)} disabled={invalid}>
            Save changes
          </Button>
        </div>
      )}

      {confirm && (
        <SaveSlaModal
          runningCases={policy.runningCases}
          changes={changed.map((r) => ({ row: r, before: base.find((b) => b.severity === r.severity)! }))}
          onClose={() => setConfirm(false)}
          onDiscard={() => {
            setRows(structuredClone(base))
            setConfirm(false)
          }}
          onSave={async () => {
            const next = await api.myOrg.saveSla(orgId, rows)
            setSaved(next)
            setRows(structuredClone(next.rows))
            setConfirm(false)
            toast({ tone: 'success', title: 'Default SLA policy saved', body: `Applied to new cases and the ${policy.runningCases} running ones.` })
          }}
        />
      )}

      {blocker.state === 'blocked' && (
        <DiscardChangesModal
          body="You have unsaved SLA changes. If you leave this page now, they’ll be lost."
          onKeep={() => blocker.reset()}
          onDiscard={() => blocker.proceed()}
        />
      )}
    </div>
  )
}

function Stepper({
  value,
  min,
  max,
  onChange,
  label,
  suffix,
  invalid,
}: {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  label: string
  suffix?: string
  invalid?: boolean
}) {
  const btn = 'grid h-full w-8 place-items-center text-fg-secondary hover:bg-control-hover hover:text-fg disabled:opacity-40'
  return (
    <div className={cn('flex h-8 items-center overflow-hidden rounded-md border', invalid ? 'border-error-solid' : 'border-line-strong')}>
      <button type="button" className={btn} aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Icon icon={MinusSignIcon} size={16} />
      </button>
      <label className="flex h-full items-center border-x border-line-strong px-1">
        <input
          type="text"
          inputMode="numeric"
          aria-label={label}
          aria-invalid={invalid || undefined}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, ''))
            onChange(Number.isFinite(n) ? Math.min(max, n) : min)
          }}
          className="w-9 bg-transparent text-center text-sm font-medium text-fg outline-none"
        />
        {suffix && <span className="pr-1 text-xs text-fg-muted">{suffix}</span>}
      </label>
      <button type="button" className={btn} aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Icon icon={PlusSignIcon} size={16} />
      </button>
    </div>
  )
}

function Segmented({ value, onChange, label }: { value: SlaUnit; onChange: (u: SlaUnit) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-8 overflow-hidden rounded-md border border-line-strong">
      {(['hrs', 'days'] as const).map((u) => (
        <button
          key={u}
          type="button"
          role="radio"
          aria-checked={value === u}
          onClick={() => onChange(u)}
          className={cn('px-4 text-sm transition-colors', value === u ? 'bg-primary font-medium text-fg' : 'text-fg-secondary hover:bg-control-hover')}
        >
          {u}
        </button>
      ))}
    </div>
  )
}

/** Figma: Save confirm (79:116799) + error (79:118689). */
function SaveSlaModal({
  changes,
  runningCases,
  onSave,
  onClose,
  onDiscard,
}: {
  changes: { row: SlaRow; before: SlaRow }[]
  runningCases: number
  onSave: () => Promise<void>
  onClose: () => void
  onDiscard: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Modal
      title="Save Default SLA Policy?"
      description={`Changes apply immediately to new cases and to the ${runningCases} cases whose MTTR is still running. Recorded MTTRs are not affected.`}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" className="!bg-transparent" onClick={onDiscard} disabled={busy}>
            Discard
          </Button>
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true)
              setError(null)
              try {
                await onSave()
              } catch (e) {
                setError((e as Error).message)
                setBusy(false)
              }
            }}
          >
            {busy ? 'Saving…' : error ? 'Try again' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {error && (
          <NotificationBanner tone="error" title="Couldn’t save the SLA policy">
            {error} Your edits are kept.
          </NotificationBanner>
        )}
        <ul className="flex flex-col gap-2" aria-label="Changes">
          {changes.map(({ row, before }) => (
            <li key={row.severity} className="flex items-center gap-3 text-sm">
              <SeverityBadge level={row.severity} />
              <span className="text-fg-muted line-through">{short(before)}</span>
              <span aria-hidden className="text-fg-muted">→</span>
              <span className="font-medium">{short(row)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}

function SlaSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5" aria-busy="true" aria-label="Loading SLA policy">
      <div className="skeleton h-5 w-72 rounded-sm" />
      <div className="skeleton h-3 w-48 rounded-sm" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="skeleton h-12 rounded-md" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  )
}
