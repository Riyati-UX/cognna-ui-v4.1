import { useEffect, useState } from 'react'
import { PlusSignIcon } from '@hugeicons/core-free-icons'
import { DropListGroupLabel, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'

/**
 * Figma: "Table Cell/Tags" (258:42029). One visible tag, "+N" for the hidden ones (popover with the
 * full list), then the add (+) button (Badge / Icon only, primary) that opens a creatable multi select.
 */
export function TagsCell({
  tags,
  pool,
  onChange,
  label = 'tag',
  readOnly,
}: {
  tags: string[]
  pool: string[]
  onChange?: (tags: string[]) => void | Promise<unknown>
  label?: string
  readOnly?: boolean
}) {
  // optimistic: show the new tags at once, revert if the save rejects
  const [cur, setCur] = useState(tags)
  useEffect(() => setCur(tags), [tags])
  const change = (next: string[]) => {
    const prev = cur
    setCur(next)
    const r = onChange?.(next)
    if (r instanceof Promise) r.catch(() => setCur(prev))
  }
  const [first, ...rest] = cur
  return (
    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {first && (
        <span className="inline-flex h-8 max-w-[120px] items-center truncate rounded-md bg-[var(--tone-gray-bg)] px-2 text-sm font-medium text-fg" title={first}>
          {first}
        </span>
      )}
      {rest.length > 0 && (
        <Popover
          trigger={({ open, toggle }) => (
            <button
              type="button"
              aria-expanded={open}
              aria-label={`Show ${rest.length} more ${label}s`}
              onClick={toggle}
              className="inline-flex h-8 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-sm font-medium text-fg hover:bg-control-hover"
            >
              +{rest.length}
            </button>
          )}
        >
          {() => (
            <DropListPanel width={220} label={`All ${label}s`} role="dialog" className="animate-pop origin-top-left">
              <DropListGroupLabel count={cur.length}>{label[0].toUpperCase() + label.slice(1)}s</DropListGroupLabel>
              <div className="flex flex-wrap gap-1.5 p-2">
                {cur.map((t) => (
                  <span key={t} className="inline-flex h-7 items-center rounded-md bg-[var(--tone-gray-bg)] px-2 text-xs font-medium">
                    {t}
                  </span>
                ))}
              </div>
            </DropListPanel>
          )}
        </Popover>
      )}
      {!readOnly && onChange && <AddTag tags={cur} pool={pool} onChange={change} label={label} />}
    </div>
  )
}

function AddTag({
  tags,
  pool,
  onChange,
  label,
}: {
  tags: string[]
  pool: string[]
  onChange: (tags: string[]) => void | Promise<unknown>
  label: string
}) {
  const [value, setValue] = useState(tags)
  const [extra, setExtra] = useState<string[]>([])
  const options = [...new Set([...pool, ...tags, ...extra])].map((t) => ({ value: t, label: t }))
  return (
    <Popover
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-label={`Add ${label}`}
          aria-expanded={open}
          onClick={() => {
            setValue(tags)
            toggle()
          }}
          className="grid size-8 place-items-center rounded-md bg-primary text-fg transition-colors hover:bg-primary-hover"
        >
          <Icon icon={PlusSignIcon} size={16} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="animate-pop origin-top-left">
          <MultiSelectMenu
            options={options}
            value={value}
            onChange={setValue}
            onApply={(v) => {
              onChange(v)
              close()
            }}
            footer="apply"
            footerLayout="fill"
            search="Search or create"
            creatable
            onCreate={(t) => {
              setExtra((x) => [...x, t])
              setValue((v) => [...v, t])
            }}
            label={`Edit ${label}s`}
            width={260}
          />
        </div>
      )}
    </Popover>
  )
}
