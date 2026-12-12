import { useMemo, useState } from 'react'
import { Delete02Icon, PlusSignIcon, Tick02Icon, ViewIcon } from '@hugeicons/core-free-icons'
import {
  DropListDivider,
  DropListGroupLabel,
  DropListItem,
  DropListPanel,
  DropListSearch,
} from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { cn } from '@/lib/cn'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import type { AssetStatus, Criticality } from '@/mocks/discover/assets'
import { criticalities, criticalityLabel } from './parts'

const check = <Icon icon={Tick02Icon} size={16} className="text-[var(--tone-blue-fg)]" />

/**
 * Figma: "[4] Department · Pick a value" / "[4.1] Create new" / "[4.2] Type · Pick a value" (267:13808 · 267:14008 · 267:14303).
 * Single select with search; the selected value is highlighted with a check. When the search has no
 * exact match and `creatable`, a `Create "<query>"` row adds it.
 */
export function ValueMenu({
  options,
  value,
  onSelect,
  creatable,
  label,
  placeholder = 'Search …',
}: {
  options: string[]
  value: string | null
  onSelect: (v: string) => void
  creatable?: boolean
  label: string
  placeholder?: string
}) {
  const [q, setQ] = useState('')
  const t = q.trim()
  const shown = useMemo(() => options.filter((o) => o.toLowerCase().includes(t.toLowerCase())), [options, t])
  const exact = options.some((o) => o.toLowerCase() === t.toLowerCase())
  return (
    <DropListPanel width={260} label={label} role="listbox">
      <DropListSearch value={q} onChange={setQ} placeholder={placeholder} />
      <DropListDivider />
      <div className="max-h-[200px] overflow-y-auto">
        {shown.map((o) => (
          <div key={o} className={cn(o === value && 'rounded-[var(--dropdown-menu-item-radius)] bg-selected')}>
            <DropListItem label={o} onSelect={() => onSelect(o)} trailing={o === value ? check : undefined} />
          </div>
        ))}
        {shown.length === 0 && !creatable && <p className="px-3 py-2 text-xs text-fg-muted">No matches for “{t}”.</p>}
      </div>
      {creatable && t && !exact && (
        <DropListItem icon={PlusSignIcon} label={`Create “${t}”`} onSelect={() => onSelect(t)} />
      )}
    </DropListPanel>
  )
}

/** Figma: "[4.3] Tag · Existing tags" / "[4.4] Tag · Selected" / "[4.5] Tag · Create new" (267:14822 · 267:15089 · 267:15289). */
export function TagMenu({
  options,
  value,
  onApply,
}: {
  options: string[]
  value: string[]
  onApply: (v: string[]) => void
}) {
  const [sel, setSel] = useState(value)
  const [opts, setOpts] = useState(options)
  return (
    <MultiSelectMenu
      options={opts.map((o) => ({ value: o, label: o }))}
      value={sel}
      onChange={setSel}
      onApply={onApply}
      footer="apply"
      search="Search …"
      creatable
      onCreate={(l) => {
        setOpts((o) => [...o, l])
        setSel((s) => [...s, l])
      }}
      width={260}
      label="Tags"
    />
  )
}

/** Figma: "Drop list / Menu / Severity filter" (278:3807) — Asset details [2.1] Change severity. */
export function CriticalityMenu({ value, onSelect }: { value: Criticality; onSelect: (c: Criticality) => void }) {
  return (
    <DropListPanel width={220} label="Change criticality">
      <DropListGroupLabel>Criticality</DropListGroupLabel>
      {criticalities.map((c) => (
        <button
          key={c}
          type="button"
          role="menuitemradio"
          aria-checked={c === value}
          onClick={() => onSelect(c)}
          className={cn(
            'flex min-h-10 w-full items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-[var(--dropdown-menu-item-px)] text-left text-sm hover:bg-control-hover',
            c === value && 'bg-selected font-medium',
          )}
        >
          <SeverityIcon level={c} />
          <span className="flex-1">{criticalityLabel[c]}</span>
          {c === value && check}
        </button>
      ))}
    </DropListPanel>
  )
}

export function StatusMenu({ value, onSelect }: { value: AssetStatus; onSelect: (s: AssetStatus) => void }) {
  return (
    <DropListPanel width={200} label="Change status">
      {(['Active', 'Inactive'] as AssetStatus[]).map((s) => (
        <DropListItem key={s} label={s} onSelect={() => onSelect(s)} trailing={s === value ? check : undefined} />
      ))}
    </DropListPanel>
  )
}

/** Figma: "[6] Asset Actions menu" (269:15791) / Asset details "[2] Actions menu" (278:3669). */
export function AssetActionsMenu({ onAction }: { onAction: (a: 'contain' | 'delete') => void }) {
  return (
    <DropListPanel width={260} label="Asset actions">
      <DropListItem icon={ViewIcon} label="Contain" onSelect={() => onAction('contain')} />
      <DropListItem icon={Delete02Icon} label="Mark as deleted" destructive onSelect={() => onAction('delete')} />
    </DropListPanel>
  )
}

/** Simple single-choice list: "[3.7] Export as" (267:13390), "[3.8] Since last session · Time range" (267:13494). */
export function ChoiceMenu<T extends string>({
  items,
  value,
  onSelect,
  label,
  width = 220,
}: {
  items: { id: T; label: string }[]
  value?: T
  onSelect: (id: T) => void
  label: string
  width?: number
}) {
  return (
    <DropListPanel width={width} label={label}>
      {items.map((i) => (
        <div key={i.id} className={cn(i.id === value && 'rounded-[var(--dropdown-menu-item-radius)] bg-selected')}>
          <DropListItem label={i.label} onSelect={() => onSelect(i.id)} trailing={i.id === value ? check : undefined} />
        </div>
      ))}
    </DropListPanel>
  )
}

/** Figma: "[3.6] Manage table columns" (267:13037) — "6/10", search, checkbox per column. */
export function ManageColumnsMenu({
  columns,
  visible,
  onChange,
}: {
  columns: { key: string; label: string; locked?: boolean }[]
  visible: string[]
  onChange: (v: string[]) => void
}) {
  const [q, setQ] = useState('')
  const shown = columns.filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <DropListPanel width={240} label="Manage table columns">
      <DropListGroupLabel count={undefined}>
        <span className="flex justify-between">
          <span>Manage table columns</span>
          <span className="font-normal">
            {visible.length}/{columns.length}
          </span>
        </span>
      </DropListGroupLabel>
      <DropListSearch value={q} onChange={setQ} placeholder="Search columns" />
      <DropListDivider />
      <div className="max-h-[300px] overflow-y-auto">
        {shown.map((c) => (
          <DropListItem
            key={c.key}
            label={c.label}
            selection="checkbox"
            checked={visible.includes(c.key)}
            disabled={c.locked}
            onSelect={() => onChange(visible.includes(c.key) ? visible.filter((k) => k !== c.key) : [...visible, c.key])}
          />
        ))}
        {shown.length === 0 && <p className="px-3 py-2 text-xs text-fg-muted">No columns match “{q}”.</p>}
      </div>
    </DropListPanel>
  )
}
