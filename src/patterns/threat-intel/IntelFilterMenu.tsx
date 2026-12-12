import { useState } from 'react'
import { ArrowDown01Icon, FilterHorizontalIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import { dateRanges, type DateRange } from '@/mocks/data/home'
import type { Tactic } from '@/mocks/detect/threatIntel'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { DateRangePicker } from './DateRangePicker'

export type IntelDate = { preset: DateRange } | { from: string; to: string }
export interface IntelFilters {
  tactics: string[]
  severities: string[]
  date: IntelDate | null
}
export const noIntelFilters: IntelFilters = { tactics: [], severities: [], date: null }

export const severityOptions = ['critical', 'high', 'medium', 'low', 'info'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))

type Sub = 'technique' | 'severity' | 'date' | 'custom' | null

/** Figma: "[5.3]. Filter · Date range" (341:12985) — Drop list / Menu / Time range + Custom range. */
export function TimeRangePanel({
  value,
  onPick,
  onCustom,
}: {
  value: IntelDate | null
  onPick: (r: DateRange) => void
  onCustom: () => void
}) {
  return (
    <DropListPanel width={220} label="Date range" className="animate-pop">
      {dateRanges.map((r) => {
        const sel = !!value && 'preset' in value && value.preset === r.id
        return (
          <button
            key={r.id}
            type="button"
            role="menuitemradio"
            aria-checked={sel}
            onClick={() => onPick(r.id)}
            className={cn('flex h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-left text-sm hover:bg-control-hover', sel && 'bg-selected font-medium')}
          >
            <span className="flex-1">{r.label}</span>
            {sel && <Icon icon={Tick02Icon} size={16} />}
          </button>
        )
      })}
      <DropListItem label="Custom range…" active={!!value && 'from' in value} onSelect={onCustom} submenu />
    </DropListPanel>
  )
}

/**
 * Figma: "[5]. Filter by" (341:11987) → "[5.1] Technique" · "[5.2] Severity" · "[5.3] Date range" ·
 * "[5.4] Custom date range". Toolbar "Filters ▾"; each submenu opens to the right of the root list.
 * Technique lists the tactics (the matrix columns); applied values show as chips in [1.2].
 */
export function IntelFilterMenu({
  tactics,
  value,
  onChange,
  disabled,
}: {
  tactics: Tactic[]
  value: IntelFilters
  onChange: (f: IntelFilters) => void
  disabled?: boolean
}) {
  const [sub, setSub] = useState<Sub>(null)
  const [draftT, setDraftT] = useState(value.tactics)
  const [draftS, setDraftS] = useState(value.severities)
  const open = (s: Sub) => {
    setDraftT(value.tactics)
    setDraftS(value.severities)
    setSub(s)
  }
  return (
    <Popover
      align="end"
      trigger={({ open: o, toggle }) => (
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={o}
          onClick={() => {
            setSub(null)
            toggle()
          }}
          className={cn('inline-flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium whitespace-nowrap hover:bg-control-hover disabled:opacity-50', o && 'bg-control-hover')}
        >
          <Icon icon={FilterHorizontalIcon} size={20} />
          Filters
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', o && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="relative flex items-start gap-1">
          <DropListPanel width={220} label="Filter by" className="animate-pop origin-top-right">
            <DropListItem label="Technique" submenu active={sub === 'technique'} onSelect={() => open('technique')} />
            <DropListItem label="Severity" submenu active={sub === 'severity'} onSelect={() => open('severity')} />
            <DropListItem label="Date range" submenu active={sub === 'date' || sub === 'custom'} onSelect={() => open('date')} />
          </DropListPanel>
          <div className="absolute top-0 left-full ml-1">
            {sub === 'technique' && (
              <div className="animate-pop origin-top-left">
                <MultiSelectMenu
                  label="Technique"
                  options={tactics.map((t) => ({ value: t.id, label: t.name }))}
                  value={draftT}
                  onChange={setDraftT}
                  footer="apply"
                  footerLayout="fill"
                  search="Search"
                  width={260}
                  onApply={(v) => {
                    onChange({ ...value, tactics: v })
                    close()
                  }}
                />
              </div>
            )}
            {sub === 'severity' && (
              <div className="animate-pop origin-top-left">
                <MultiSelectMenu
                  label="Severity"
                  options={severityOptions}
                  value={draftS}
                  onChange={setDraftS}
                  footer="apply"
                  footerLayout="fill"
                  width={260}
                  onApply={(v) => {
                    onChange({ ...value, severities: v })
                    close()
                  }}
                />
              </div>
            )}
            {sub === 'date' && (
              <TimeRangePanel
                value={value.date}
                onPick={(r) => {
                  onChange({ ...value, date: { preset: r } })
                  close()
                }}
                onCustom={() => setSub('custom')}
              />
            )}
            {sub === 'custom' && (
              <DateRangePicker
                initial={value.date && 'from' in value.date ? value.date : undefined}
                onCancel={() => setSub('date')}
                onApply={(r) => {
                  onChange({ ...value, date: r })
                  close()
                }}
              />
            )}
          </div>
        </div>
      )}
    </Popover>
  )
}
