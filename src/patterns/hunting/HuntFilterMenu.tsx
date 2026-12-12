import { useCallback, useRef, useState } from 'react'
import { ArrowDown01Icon, FilterHorizontalIcon } from '@hugeicons/core-free-icons'
import { Checkbox } from '@/components/ui/Checkbox'
import { DropListGroupLabel, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'
import { Calendar, startOfDay } from './Calendar'
import { DiscardFilterDialog } from './HuntDialogs'
import { fmtDots } from './meta'

export type FilterKey = 'status' | 'severity' | 'user' | 'org' | 'created' | 'type'
export interface HuntFilters {
  status: string[]
  severity: string[]
  user: string[]
  org: string[]
  type: string[]
  created: { from: string; to: string } | null
}
export const emptyFilters: HuntFilters = { status: [], severity: [], user: [], org: [], type: [], created: null }

export interface FilterOption {
  value: string
  label: string
  description?: string
}

const titles: Record<FilterKey, string> = {
  status: 'Status',
  severity: 'Severity',
  user: 'Created by user',
  org: 'Created by Organization',
  created: 'Created on',
  type: 'Hunt type',
}

let dontAskDiscard = false

/**
 * Figma: "Filter by" Drop list (355:5931 All Hunts · 355:6299 Cognna / My Hunts) with submenus
 * "Filter · Status / Severity / Created by user / Created by Organization / Hunt type" (Drop list / Panel,
 * checkbox items, "n selected" + Clear / Apply) and "Filter · Created on" (Date Picker / Panel, range).
 * Closing a submenu with a selection that wasn't applied opens "Discard filter" (355:8776).
 */
export function HuntFilterMenu({
  keys,
  options,
  value,
  onApply,
}: {
  keys: FilterKey[]
  options: Partial<Record<FilterKey, FilterOption[]>>
  value: HuntFilters
  onApply: (f: HuntFilters) => void
}) {
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState<FilterKey | null>(null)
  const [draft, setDraft] = useState<string[]>([])
  const [range, setRange] = useState<{ from: Date | null; to: Date | null }>({ from: null, to: null })
  const [ask, setAsk] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [refs] = useState(() => [ref])

  const dirty = () => {
    if (!sub) return false
    if (sub === 'created') {
      const cur = value.created
      return !!range.from && (!cur || cur.from !== range.from.toISOString() || cur.to !== (range.to ?? range.from).toISOString())
    }
    const cur = value[sub]
    return draft.length !== cur.length || draft.some((d) => !cur.includes(d))
  }

  const closeAll = () => {
    setOpen(false)
    setSub(null)
  }
  const tryClose = useCallback(() => {
    if (dirty() && !dontAskDiscard) setAsk(true)
    else closeAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, draft, range, value])
  useDismiss(open && !ask, refs, tryClose)

  const openSub = (k: FilterKey) => {
    if (sub && sub !== k && dirty() && !dontAskDiscard) return setAsk(true)
    setSub(k)
    if (k === 'created') {
      setRange(value.created ? { from: new Date(value.created.from), to: new Date(value.created.to) } : { from: null, to: null })
    } else setDraft(value[k])
  }

  const apply = () => {
    if (!sub) return
    if (sub === 'created') {
      onApply({
        ...value,
        created: range.from ? { from: range.from.toISOString(), to: (range.to ?? range.from).toISOString() } : null,
      })
    } else onApply({ ...value, [sub]: draft })
    closeAll()
  }

  const pickDay = (d: Date) =>
    setRange((r) => (!r.from || r.to ? { from: d, to: null } : d < r.from ? { from: d, to: r.from } : { from: r.from, to: d }))

  const days = range.from && range.to ? Math.round((startOfDay(range.to).getTime() - startOfDay(range.from).getTime()) / 864e5) + 1 : range.from ? 1 : 0
  const active = keys.filter((k) => (k === 'created' ? !!value.created : value[k].length > 0)).length

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? tryClose() : setOpen(true))}
        className={cn('flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover', open && 'bg-control')}
      >
        <Icon icon={FilterHorizontalIcon} size={20} />
        Filters
        {active > 0 && <span className="rounded-sm bg-primary px-1.5 text-2xs">{active}</span>}
        <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-1 flex animate-pop items-start gap-2 origin-top-right">
          {sub && (
            <div className="order-first">
              {sub === 'created' ? (
                <DropListPanel width={284} role="dialog" label="Filter · Created on" className="p-4">
                  <Calendar range={range} onSelect={pickDay} initialMonth={range.from ?? undefined} />
                  <p className="mt-3 border-t border-line pt-3 text-xs text-fg-muted">
                    {range.from
                      ? `${fmtDots(range.from).replace(/\./g, '/')} – ${fmtDots(range.to ?? range.from).replace(/\./g, '/')} · ${days} day${days === 1 ? '' : 's'}`
                      : 'Pick a start and an end date'}
                  </p>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setSub(null)} className="h-10 rounded-md border border-primary px-4 text-sm font-medium hover:bg-control-hover">
                      Cancel
                    </button>
                    <button type="button" onClick={apply} disabled={!range.from} className="h-10 rounded-md bg-primary px-4 text-sm font-medium hover:bg-primary-hover disabled:opacity-50">
                      Apply
                    </button>
                  </div>
                </DropListPanel>
              ) : (
                <DropListPanel width={260} role="dialog" label={`Filter · ${titles[sub]}`}>
                  <DropListGroupLabel>{titles[sub]}</DropListGroupLabel>
                  <div className="max-h-[260px] overflow-y-auto">
                    {(options[sub] ?? []).map((o) => {
                      const on = draft.includes(o.value)
                      return (
                        <button
                          key={o.value}
                          type="button"
                          role="menuitemcheckbox"
                          aria-checked={on}
                          onClick={() => setDraft((d) => (on ? d.filter((x) => x !== o.value) : [...d, o.value]))}
                          className="flex min-h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 py-1.5 text-left text-sm hover:bg-control-hover"
                        >
                          <Checkbox checked={on} />
                          <span className="flex min-w-0 flex-col">
                            <span className={cn('truncate', on && 'font-medium')}>{o.label}</span>
                            {o.description && <span className="truncate text-xs text-fg-muted">{o.description}</span>}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex items-center gap-2 border-t border-line px-2 pt-2 pb-1">
                    <span className="flex-1 text-xs text-fg-muted">{draft.length} selected</span>
                    <button type="button" onClick={() => setDraft([])} className="h-10 rounded-md border border-primary px-4 text-sm font-medium hover:bg-control-hover">
                      Clear
                    </button>
                    <button type="button" onClick={apply} className="h-10 rounded-md bg-primary px-4 text-sm font-medium hover:bg-primary-hover">
                      Apply
                    </button>
                  </div>
                </DropListPanel>
              )}
            </div>
          )}
          <DropListPanel width={260} label="Filter by">
            {keys.map((k) => (
              <DropListItem key={k} label={titles[k]} submenu active={sub === k} onSelect={() => openSub(k)} />
            ))}
          </DropListPanel>
        </div>
      )}
      {ask && (
        <DiscardFilterDialog
          onDiscard={(d) => {
            dontAskDiscard = d
            setAsk(false)
            closeAll()
          }}
          onApply={(d) => {
            dontAskDiscard = d
            setAsk(false)
            apply()
          }}
        />
      )}
    </div>
  )
}

/** Chip text for an applied filter group, e.g. "Status: Unpublished". */
export function filterChips(f: HuntFilters, options: Partial<Record<FilterKey, FilterOption[]>>) {
  const label = (k: FilterKey, v: string) => options[k]?.find((o) => o.value === v)?.label ?? v
  const chips: { key: FilterKey; name: string; value: string }[] = []
  ;(['status', 'severity', 'user', 'org', 'type'] as const).forEach((k) => {
    if (f[k].length) chips.push({ key: k, name: k === 'type' ? 'Hunt type' : k === 'user' ? 'Created by' : k === 'org' ? 'Organization' : titles[k], value: f[k].map((v) => label(k, v)).join(', ') })
  })
  if (f.created) chips.splice(1, 0, { key: 'created', name: 'Date', value: `${fmtDots(new Date(f.created.from))} - ${fmtDots(new Date(f.created.to))}` })
  return chips
}
