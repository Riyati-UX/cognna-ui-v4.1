import { useState } from 'react'
import { ArrowDown01Icon, Copy01Icon, PencilEdit02Icon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { SeverityIcon } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { Asset, AssetPatch } from '@/mocks/discover/assets'
import { CriticalityMenu, StatusMenu, TagMenu, ValueMenu } from './menus'
import { Anchored, IconButton, criticalityLabel, statusTone, TagChip } from './parts'

export type UpdateFn = (assets: Asset[], patch: AssetPatch, done: { title: string; body?: string }) => Promise<boolean>

/** Pencil → "[4] Department · Pick a value" / "[4.1] Create new" → toast "[4.6] Department updated". */
export function DepartmentEdit({ asset, update, className }: { asset: Asset; update: UpdateFn; className?: string }) {
  return (
    <Anchored
      trigger={({ open, toggle, ref }) => (
        <IconButton ref={ref} icon={PencilEdit02Icon} label={`Edit department of ${asset.hostname}`} onClick={toggle} expanded={open} className={className} />
      )}
    >
      {({ close }) => (
        <ValueMenu
          label="Department"
          options={api.assets.catalog().departments}
          value={asset.department}
          creatable
          onSelect={(v) => {
            close()
            if (v !== asset.department)
              void update([asset], { department: v }, { title: 'Department updated', body: `${asset.hostname} is now in ${v}.` })
          }}
        />
      )}
    </Anchored>
  )
}

/** Pencil → "[4.2] Type · Pick a value". */
export function TypeEdit({ asset, update, className }: { asset: Asset; update: UpdateFn; className?: string }) {
  return (
    <Anchored
      trigger={({ open, toggle, ref }) => (
        <IconButton ref={ref} icon={PencilEdit02Icon} label={`Edit type of ${asset.hostname}`} onClick={toggle} expanded={open} className={className} />
      )}
    >
      {({ close }) => (
        <ValueMenu
          label="Asset type"
          options={api.assets.catalog().types}
          value={asset.type}
          creatable
          onSelect={(v) => {
            close()
            if (v !== asset.type) void update([asset], { type: v }, { title: 'Asset type updated', body: `${asset.hostname} is now a ${v}.` })
          }}
        />
      )}
    </Anchored>
  )
}

/** "+" → "[4.3] Tag · Existing tags" / "[4.4] Selected" / "[4.5] Create new". */
export function TagsAdd({ asset, update, size = 'md' }: { asset: Asset; update: UpdateFn; size?: 'sm' | 'md' }) {
  return (
    <Anchored
      estimatedHeight={320}
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-label={`Edit tags of ${asset.hostname}`}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
          className={cn('grid shrink-0 place-items-center rounded-md bg-primary text-fg hover:bg-primary-hover', size === 'md' ? 'size-8' : 'size-7')}
        >
          <Icon icon={PlusSignIcon} size={18} />
        </button>
      )}
    >
      {({ close }) => (
        <TagMenu
          options={api.assets.catalog().tags}
          value={asset.tags}
          onApply={(tags) => {
            close()
            void update([asset], { tags }, { title: 'Tags updated', body: `${asset.hostname} has ${tags.length} tag${tags.length === 1 ? '' : 's'}.` })
          }}
        />
      )}
    </Anchored>
  )
}

/** Tag chips with × (remove) + the add button. */
export function TagsEditor({ asset, update }: { asset: Asset; update: UpdateFn }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {asset.tags.map((t) => (
        <TagChip
          key={t}
          label={t}
          onRemove={() =>
            void update([asset], { tags: asset.tags.filter((x) => x !== t) }, { title: 'Tag removed', body: `“${t}” was removed from ${asset.hostname}.` })
          }
        />
      ))}
      {asset.tags.length === 0 && <span className="text-sm text-fg-muted">No tags</span>}
      <TagsAdd asset={asset} update={update} />
    </div>
  )
}

/** Criticality badge as a dropdown trigger (side panel header, asset page Severity) → "[2.1] Change severity". */
export function CriticalityPicker({ asset, update, chevron = true, size = 32 }: { asset: Asset; update: UpdateFn; chevron?: boolean; size?: 28 | 32 }) {
  const c = asset.criticality
  return (
    <Anchored
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Criticality: ${criticalityLabel[c]}. Change`}
          onClick={toggle}
          className={cn('inline-flex items-center gap-1 rounded-md border px-2 text-sm font-medium hover:brightness-125', size === 32 ? 'h-8' : 'h-7 text-xs')}
          style={{ color: `var(--severity-${c}-${c === 'critical' ? 'solid' : 'fg'})`, borderColor: `var(--severity-${c}-border)` }}
        >
          <SeverityIcon level={c} />
          {criticalityLabel[c]}
          {chevron && <Icon icon={ArrowDown01Icon} size={16} />}
        </button>
      )}
    >
      {({ close }) => (
        <CriticalityMenu
          value={c}
          onSelect={(v) => {
            close()
            if (v !== c) void update([asset], { criticality: v }, { title: 'Criticality updated', body: `${asset.hostname} is now ${criticalityLabel[v]}.` })
          }}
        />
      )}
    </Anchored>
  )
}

export function StatusPicker({ asset, update }: { asset: Asset; update: UpdateFn }) {
  const tone = statusTone[asset.status]
  return (
    <Anchored
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Status: ${asset.status}. Change`}
          onClick={toggle}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-sm font-medium hover:brightness-125"
          style={{ color: `var(--tone-${tone}-fg)`, borderColor: `var(--tone-${tone}-border)`, background: `var(--tone-${tone}-bg)` }}
        >
          <span className="size-1.5 rounded-full" style={{ background: `var(--tone-${tone}-solid)` }} aria-hidden />
          {asset.status}
          <Icon icon={ArrowDown01Icon} size={16} />
        </button>
      )}
    >
      {({ close }) => (
        <StatusMenu
          value={asset.status}
          onSelect={(s) => {
            close()
            if (s !== asset.status) void update([asset], { status: s }, { title: 'Status updated', body: `${asset.hostname} is now ${s}.` })
          }}
        />
      )}
    </Anchored>
  )
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const toast = useToast()
  return (
    <IconButton
      icon={Copy01Icon}
      label={`Copy ${label}`}
      onClick={() => {
        void navigator.clipboard?.writeText(value).catch(() => {})
        toast({ tone: 'success', title: `${label} copied`, body: value })
      }}
    />
  )
}

/** Users list, 3 per page with the DS pagination items (Figma "Users (3)" in Section · Identification 408:317671). */
export function UsersPager({ users, align = 'start' }: { users: string[]; align?: 'start' | 'end' }) {
  const [page, setPage] = useState(0)
  const per = 3
  const pages = Math.ceil(users.length / per)
  if (!users.length) return <span className="text-sm text-fg-muted">No users</span>
  const shown = users.slice(page * per, page * per + per)
  return (
    <div className={cn('flex flex-col gap-2', align === 'end' ? 'items-end' : 'items-start')}>
      {shown.map((u) => (
        <span key={u} className="text-sm text-fg">
          {u}
        </span>
      ))}
      {pages > 1 && (
        <div className="flex items-center gap-1" aria-label="Users pages">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-current={i === page ? 'page' : undefined}
              onClick={() => setPage(i)}
              className={cn('grid size-8 place-items-center rounded-md text-sm font-medium', i === page ? 'bg-control text-fg' : 'text-fg-secondary hover:bg-control-hover')}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
