import { useState } from 'react'
import { AddCircleIcon, Cancel01Icon, InformationCircleIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import type { CaseRecord } from '@/mocks/respond/cases'
import { severityLabel, severityOrder, statusMeta, statusOrder } from './caseMeta'
import { FloatingMenu } from './FloatingMenu'

type FilterKey = 'severity' | 'status' | 'tags'
const filterLabel: Record<FilterKey, string> = { severity: 'Severity', status: 'Status', tags: 'Tags' }

function FilterButton({ k, options, value, onApply }: { k: FilterKey; options: { value: string; label: string }[]; value: string[]; onApply: (v: string[]) => void }) {
  const [draft, setDraft] = useState(value)
  return (
    <FloatingMenu
      align="start"
      estimatedHeight={300}
      onOpenChange={(o) => o && setDraft(value)}
      trigger={({ open, toggle, ref }) => (
        <button ref={ref} type="button" aria-expanded={open} onClick={toggle} className={cn('inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-line-brand px-3 text-sm font-medium hover:bg-control-hover', (open || value.length > 0) && 'bg-control')}>
          <Icon icon={AddCircleIcon} size={18} />
          {filterLabel[k]}
        </button>
      )}
    >
      {({ close }) => (
        <MultiSelectMenu label={filterLabel[k]} options={options} value={draft} onChange={setDraft} footer="apply" footerLayout="fill" width={260} onApply={(v) => (onApply(v), close())} />
      )}
    </FloatingMenu>
  )
}

/**
 * Figma: "Add to existing case" [6] (Detect › Threat detections bulk action) — search [6.1], results with
 * a disabled case [6.2], filters Severity [6.3] / Status / Tags with chips + RESET [6.4], review [6.5],
 * submitting [6.6] → toast "Threats added to case" [6.7]. Threats must belong to the case's organization.
 */
export function AddToExistingCaseModal({ threatIds, org, onClose, onDone }: { threatIds: string[]; org?: string; onClose: () => void; onDone?: (c: CaseRecord) => void }) {
  const toast = useToast()
  const casesQ = useMockQuery(api.cases.list)
  const threatsQ = useMockQuery(api.cases.threats)
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState<Record<FilterKey, string[]>>({ severity: [], status: [], tags: [] })
  const [picked, setPicked] = useState<string | null>(null)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const caseOrg = org ?? threatsQ.data?.find((t) => t.id === threatIds[0])?.org
  const term = q.trim().toLowerCase()
  const results = (casesQ.data ?? []).filter(
    (c) =>
      term &&
      `${c.id} ${c.title}`.toLowerCase().includes(term) &&
      (!filters.severity.length || filters.severity.includes(severityLabel[c.severity])) &&
      (!filters.status.length || filters.status.includes(statusMeta[c.status].label)) &&
      (!filters.tags.length || c.tags.some((t) => filters.tags.includes(t))),
  )
  const disabledReason = (c: CaseRecord) => (c.status === 'closed' ? 'This case is closed — reopen it to add threats' : caseOrg && c.org !== caseOrg ? `Belongs to ${c.org}; threats must be from one organization` : null)
  const chosen = casesQ.data?.find((c) => c.id === picked)
  const activeChips = (Object.keys(filters) as FilterKey[]).flatMap((k) => (filters[k].length ? [{ k, v: filters[k] }] : []))
  const tagOptions = [...new Set((casesQ.data ?? []).flatMap((c) => c.tags))].map((t) => ({ value: t, label: t }))

  const confirm = () => {
    if (!chosen) return
    setBusy(true)
    api.cases
      .addThreats(chosen.id, threatIds)
      .then((u) => {
        toast({ tone: 'success', title: 'Threats added to case', body: `${threatIds.length} threat${threatIds.length > 1 ? 's were' : ' was'} added to ${chosen.id}.` })
        onDone?.(u)
        onClose()
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t add the threats', body: e.message }))
      .finally(() => setBusy(false))
  }

  return (
    <Modal
      title="Add to existing case"
      description={review ? 'Please review the selected case, and then confirm' : 'Select the case you want to add the selected threats to.'}
      width={440}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-col gap-3">
          {review ? (
            <Button size="lg" loading={busy} onClick={confirm}>
              Confirm
            </Button>
          ) : (
            <Button size="lg" disabled={!picked} onClick={() => setReview(true)}>
              Add
            </Button>
          )}
          <Button variant="secondary" size="lg" disabled={busy} onClick={review ? () => setReview(false) : onClose}>
            {review ? 'Back' : 'Cancel'}
          </Button>
        </div>
      }
    >
      {review && chosen ? (
        <div className="flex flex-col gap-3 rounded-xl bg-page p-4 text-sm">
          <div>
            <p className="text-xs text-fg-muted">Case added to:</p>
            <p className="truncate">
              {chosen.id}: {chosen.title}
            </p>
          </div>
          <p className="text-fg-muted">Threats included ({threatIds.length}):</p>
          <ul className="flex flex-col gap-2">
            {threatIds.map((id) => (
              <li key={id} className="truncate font-medium">
                {id}: {threatsQ.data?.find((t) => t.id === id)?.title ?? 'Threat'}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <label htmlFor="case-search" className="text-sm font-medium">
            Search for the case
          </label>
          <div className="relative -mt-2">
            <Icon icon={Search01Icon} size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-muted" />
            <input
              id="case-search"
              data-autofocus
              value={q}
              onChange={(e) => (setQ(e.target.value), setPicked(null))}
              placeholder="Search for the case"
              className="h-12 w-full rounded-[var(--input-radius)] border border-line-control bg-inset pr-3 pl-10 text-base outline-none placeholder:text-fg-muted focus:border-line-focus"
            />
          </div>
          {term && (
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <FilterButton k="severity" value={filters.severity} options={[...severityOrder].map((s) => ({ value: severityLabel[s], label: severityLabel[s] }))} onApply={(v) => setFilters((f) => ({ ...f, severity: v }))} />
              <FilterButton k="status" value={filters.status} options={statusOrder.map((s) => ({ value: statusMeta[s].label, label: statusMeta[s].label }))} onApply={(v) => setFilters((f) => ({ ...f, status: v }))} />
              <FilterButton k="tags" value={filters.tags} options={tagOptions} onApply={(v) => setFilters((f) => ({ ...f, tags: v }))} />
            </div>
          )}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map(({ k, v }) => (
                <span key={k} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line-brand px-2 text-xs">
                  <span className="text-fg-muted">{filterLabel[k]}:</span> <span className="font-medium">{v.join(', ')}</span>
                  <button type="button" aria-label={`Remove ${filterLabel[k]} filter`} onClick={() => setFilters((f) => ({ ...f, [k]: [] }))} className="text-fg-muted hover:text-fg">
                    <Icon icon={Cancel01Icon} size={12} />
                  </button>
                </span>
              ))}
              <button type="button" onClick={() => setFilters({ severity: [], status: [], tags: [] })} className="flex items-center gap-1 text-xs font-medium text-error uppercase">
                <Icon icon={Cancel01Icon} size={12} /> Reset
              </button>
            </div>
          )}
          {term && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm text-fg-muted">Search results</legend>
              {casesQ.status === 'loading' && <span className="skeleton h-20 rounded-md" />}
              {casesQ.status === 'success' && !results.length && <p className="py-4 text-center text-sm text-fg-muted">No cases match “{q}”. Check the case ID or title.</p>}
              {results.slice(0, 8).map((c) => {
                const why = disabledReason(c)
                return (
                  <label key={c.id} className={cn('flex cursor-pointer flex-col gap-0.5', why && 'cursor-not-allowed opacity-60')}>
                    <span className="flex items-center gap-3">
                      <input type="radio" name="case" disabled={!!why} checked={picked === c.id} onChange={() => setPicked(c.id)} className="size-4 accent-[var(--color-primary)]" />
                      <span className={cn('truncate text-sm font-medium', why && 'text-fg-muted')}>
                        {c.id}: {c.title}
                      </span>
                    </span>
                    {why && (
                      <span className="ml-7 flex items-center gap-1 text-xs text-fg-muted">
                        <Icon icon={InformationCircleIcon} size={12} /> {why}
                      </span>
                    )}
                  </label>
                )
              })}
            </fieldset>
          )}
        </div>
      )}
    </Modal>
  )
}
