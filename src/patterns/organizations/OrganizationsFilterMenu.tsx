import { useState } from 'react'
import {
  DropListFooter,
  DropListFooterButton,
  DropListGroupLabel,
  DropListItem,
  DropListPanel,
} from '@/components/ui/DropList'
import { MultiSelectMenu, type Option } from '@/patterns/menus/MultiSelectMenu'

/**
 * Figma: "Pattern / Organizations / Filter menu" (46:6019) — toolbar "Filter".
 * Menu=Filter by: Sector / Added by / Tags (checkbox = that filter has values, chevron opens submenu to the right) + Reset.
 * Submenus: Sector (search + All), Added by (search + All, name + email), Tags (search, Reset, Create on no match).
 */
export interface OrgFilters {
  sector: string[]
  addedBy: string[]
  tags: string[]
}

type Key = keyof OrgFilters
const labels: Record<Key, string> = { sector: 'Sector', addedBy: 'Added by', tags: 'Tags' }

export function OrganizationsFilterMenu({
  value,
  onChange,
  options,
  onCreateTag,
  keys = ['sector', 'addedBy', 'tags'],
}: {
  value: OrgFilters
  onChange: (v: OrgFilters) => void
  options: Record<Key, Option[]>
  onCreateTag?: (label: string) => void
  /** Filters to offer (MSSP list has no Tags). */
  keys?: Key[]
}) {
  const [open, setOpen] = useState<Key | null>(null)
  const set = (k: Key) => (v: string[]) => onChange({ ...value, [k]: v })

  return (
    <div className="flex items-start gap-1">
      {open && (
        <div className="order-first">
          {open === 'sector' && (
            <MultiSelectMenu
              label="Sector"
              options={options.sector}
              value={value.sector}
              onChange={set('sector')}
              search="Search"
              selectAll
            />
          )}
          {open === 'addedBy' && (
            <MultiSelectMenu
              label="Added by"
              width={260}
              options={options.addedBy}
              value={value.addedBy}
              onChange={set('addedBy')}
              search="Search"
              selectAll
            />
          )}
          {open === 'tags' && (
            <MultiSelectMenu
              label="Tags"
              width={260}
              options={options.tags}
              value={value.tags}
              onChange={set('tags')}
              search="Search ..."
              footer="reset"
              creatable
              onCreate={onCreateTag}
            />
          )}
        </div>
      )}
      <DropListPanel width={232} label="Filter by">
        <DropListGroupLabel>Filter by</DropListGroupLabel>
        {keys.map((k) => (
          <DropListItem
            key={k}
            selection="checkbox"
            label={labels[k]}
            checked={value[k].length > 0}
            submenu
            active={open === k}
            onSelect={() => setOpen(open === k ? null : k)}
          />
        ))}
        <DropListFooter>
          <DropListFooterButton
            variant="reset"
            onClick={() => {
              onChange({ sector: [], addedBy: [], tags: [] })
              setOpen(null)
            }}
          >
            Reset
          </DropListFooterButton>
        </DropListFooter>
      </DropListPanel>
    </div>
  )
}
