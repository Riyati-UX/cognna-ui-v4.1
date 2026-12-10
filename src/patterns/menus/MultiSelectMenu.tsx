import { useMemo, useState } from 'react'
import { PlusSignIcon } from '@hugeicons/core-free-icons'
import {
  DropListDivider,
  DropListFooter,
  DropListFooterButton,
  DropListGroupLabel,
  DropListItem,
  DropListPanel,
  DropListSearch,
} from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Multi-select Drop list used by the toolbar filter submenus and the column filters
 * (Figma "Pattern / Organizations / Filter menu" 46:6019 — Sector, Added by, Tags, Tags · Create,
 * Column · Role / Added by / Status / Organization).
 *
 * - search: pinned Drop list / Search (filters as you type)
 * - selectAll: "All" row
 * - footer: 'apply' (Clear + Apply, batch) | 'reset' (red Reset) | 'none' (commits on click)
 * - creatable: no match → "Recent looking for" + "Did not find…? + Create" (Tags · Create)
 */
export interface Option {
  value: string
  label: string
  description?: string
}

interface Props {
  options: Option[]
  value: string[]
  onChange: (v: string[]) => void
  onApply?: (v: string[]) => void
  width?: number
  search?: string | false
  selectAll?: boolean
  footer?: 'apply' | 'reset' | 'none'
  footerLayout?: 'fill' | 'hug'
  creatable?: boolean
  onCreate?: (label: string) => void
  label?: string
}

export function MultiSelectMenu({
  options,
  value,
  onChange,
  onApply,
  width = 232,
  search = false,
  selectAll,
  footer = 'none',
  footerLayout = 'hug',
  creatable,
  onCreate,
  label,
}: Props) {
  const [q, setQ] = useState('')
  const visible = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t
      ? options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(t))
      : options
  }, [options, q])

  const toggle = (v: string) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])
  const allChecked = options.length > 0 && options.every((o) => value.includes(o.value))
  const noMatch = creatable && q.trim() !== '' && visible.length === 0

  return (
    <DropListPanel width={width} label={label}>
      {search !== false && (
        <>
          <DropListSearch value={q} onChange={setQ} placeholder={search} />
          <DropListDivider />
        </>
      )}

      {noMatch ? (
        <>
          <DropListGroupLabel>Recent looking for</DropListGroupLabel>
          <DropListItem selection="checkbox" label={q} checked={false} disabled />
          <DropListDivider />
          <DropListGroupLabel>Did not find what you are looking for?</DropListGroupLabel>
          <button
            type="button"
            onClick={() => onCreate?.(q.trim())}
            className="flex min-h-10 items-center gap-2 rounded-[var(--dropdown-menu-item-radius)] px-2 text-sm text-fg hover:bg-control-hover"
          >
            <Icon icon={PlusSignIcon} size={16} /> Create
          </button>
        </>
      ) : (
        <div className="max-h-[320px] overflow-y-auto">
          {selectAll && !q && (
            <DropListItem
              selection="checkbox"
              label="All"
              checked={allChecked}
              onSelect={() => onChange(allChecked ? [] : options.map((o) => o.value))}
            />
          )}
          {visible.map((o) => (
            <DropListItem
              key={o.value}
              selection="checkbox"
              label={o.label}
              description={o.description}
              checked={value.includes(o.value)}
              onSelect={() => toggle(o.value)}
            />
          ))}
          {visible.length === 0 && <p className="px-2 py-3 text-sm text-fg-muted">No matches</p>}
        </div>
      )}

      {footer === 'reset' && (
        <DropListFooter>
          <DropListFooterButton variant="reset" onClick={() => onChange([])}>
            Reset
          </DropListFooterButton>
        </DropListFooter>
      )}
      {footer === 'apply' && (
        <div
          className={cn(
            'flex items-center gap-2 border-t border-primary px-2 pt-2 pb-1',
            footerLayout === 'hug' && 'justify-start',
          )}
        >
          {footerLayout === 'fill' ? (
            <>
              <DropListFooterButton variant="secondary" onClick={() => onChange([])}>
                Clear
              </DropListFooterButton>
              <DropListFooterButton variant="primary" onClick={() => onApply?.(value)}>
                Apply
              </DropListFooterButton>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onChange([])}
                className="h-10 rounded-md border border-primary px-4 text-sm font-medium text-fg hover:bg-control-hover"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => onApply?.(value)}
                className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-fg hover:bg-primary-hover"
              >
                Apply
              </button>
            </>
          )}
        </div>
      )}
    </DropListPanel>
  )
}
