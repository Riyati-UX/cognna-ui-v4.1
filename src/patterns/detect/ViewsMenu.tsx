import { useCallback, useState } from 'react'
import { Alert02Icon, ArrowDown01Icon, ArrowRight01Icon, GridViewIcon, MoreHorizontalIcon, PlusSignIcon, Search01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { InputField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { defaultColumns, type SavedView } from '@/mocks/detect/threatsData'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { threatColumns, type Filters } from './ThreatsTable'

const listable = threatColumns.filter((c) => c.key !== 'id')

/**
 * Figma: "Saved views (overlays only)" (325:43183) — [6] Default view · Columns, [6.1] Editing,
 * [6.2] Custom views + columns, [6.3] New view, [6.4] Expand column values, [6.5] View actions,
 * [6.6] Rename / [6.7] Validation, [6.8] Toast · View saved, [6.9] Delete confirm, [6.10] Toast · View deleted.
 */
export function ViewsMenu({ columns, onColumns, filters, onFilters }: { columns: string[]; onColumns: (c: string[]) => void; filters: Filters; onFilters: (f: Filters) => void }) {
  const toast = useToast()
  const q = useMockQuery(useCallback(() => api.threats.views(), []))
  const [views, setViews] = useState<SavedView[] | null>(null)
  const list = views ?? q.data ?? []
  const [current, setCurrent] = useState<string>('default')
  const [qv, setQv] = useState('')
  const [qc, setQc] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [rename, setRename] = useState<SavedView | null>(null)
  const [del, setDel] = useState<SavedView | null>(null)
  const view = list.find((v) => v.id === current)
  const name = view?.name ?? 'Default view'

  const pick = (v: SavedView | null) => {
    setCurrent(v?.id ?? 'default')
    onColumns(v?.columns ?? defaultColumns)
    onFilters(v?.filters ?? {})
  }
  const persist = (v: SavedView, msg = true) =>
    api.threats.saveView(v).then(
      (saved) => {
        setViews([...list.filter((x) => x.id !== saved.id), saved])
        if (msg) toast({ tone: 'success', title: 'View saved', body: `“${saved.name}” is now in your saved views.` })
        return saved
      },
      (e: Error) => (toast({ tone: 'error', title: 'Couldn’t save the view', body: e.message }), null),
    )
  const createView = async () => {
    const n = list.length + 1
    const saved = await persist({ id: '', name: `View name ${String(n).padStart(2, '0')}`, columns, filters } as SavedView, false)
    if (saved) setCurrent(saved.id)
  }
  const toggleCol = (k: string) => onColumns(columns.includes(k) ? columns.filter((x) => x !== k) : [...columns, k])
  const dirty = view && (view.columns.join() !== columns.join() || JSON.stringify(view.filters) !== JSON.stringify(filters))

  return (
    <>
      <Popover
        align="end"
        trigger={({ open, toggle }) => (
          <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={toggle} className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover">
            <Icon icon={GridViewIcon} size={20} /> {view ? view.name : 'Default'} <Icon icon={ArrowDown01Icon} size={16} />
          </button>
        )}
      >
        {() => (
          <div className="animate-pop flex origin-top-right items-start gap-1">
            {expanded && (
              <MultiSelectMenu
                label={threatColumns.find((c) => c.key === expanded)?.label}
                width={260}
                options={(() => {
                  const c = threatColumns.find((x) => x.key === expanded)!
                  return c.filter?.options ?? [...new Set((api && []) as string[])].map((v) => ({ value: v, label: v }))
                })()}
                value={filters[expanded] ?? []}
                onChange={(v) => onFilters({ ...filters, [expanded]: v })}
                onApply={() => setExpanded(null)}
                footer="apply"
                footerLayout="fill"
              />
            )}
            <DropListPanel width={260} label="Saved views" role="dialog">
              <label className="m-1 flex h-8 items-center gap-2 rounded-md px-2 text-fg-muted">
                <Icon icon={Search01Icon} size={16} />
                <input value={qv} onChange={(e) => setQv(e.target.value)} placeholder="Search" aria-label="Search views" className="w-full bg-transparent text-xs text-fg outline-none" />
              </label>
              <DropListItem label="Default view" active={current === 'default'} onSelect={() => pick(null)} trailing={current === 'default' ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
              {list
                .filter((v) => v.name.toLowerCase().includes(qv.toLowerCase()))
                .map((v) => (
                  <div key={v.id} className="group flex items-center">
                    <div className="min-w-0 flex-1">
                      <DropListItem label={v.name} active={current === v.id} onSelect={() => pick(v)} trailing={current === v.id ? <Icon icon={Tick02Icon} size={16} className="text-link" /> : undefined} />
                    </div>
                    <Popover align="end" trigger={({ toggle }) => (
                      <button type="button" aria-label={`Actions for ${v.name}`} onClick={toggle} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
                        <Icon icon={MoreHorizontalIcon} size={16} />
                      </button>
                    )}>
                      {({ close }) => (
                        <DropListPanel width={200} className="animate-pop" label="View actions">
                          <DropListItem label="Rename" onSelect={() => (close(), setRename(v))} />
                          <DropListItem label="Duplicate" onSelect={() => (close(), persist({ ...v, id: '', name: `${v.name} (copy)` }))} />
                          <DropListItem label="Delete" destructive onSelect={() => (close(), setDel(v))} />
                        </DropListPanel>
                      )}
                    </Popover>
                  </div>
                ))}
              <DropListItem label="New view" icon={PlusSignIcon} onSelect={createView} />
            </DropListPanel>
            <DropListPanel width={260} label="Columns" role="dialog">
              <div className="flex items-center justify-between px-2 pt-2 pb-1 text-xs">
                <span className="truncate font-medium text-fg-muted">{name}</span>
                <span className="text-fg-muted">
                  {columns.filter((c) => c !== 'id').length}/{listable.length}
                </span>
              </div>
              <label className="m-1 flex h-8 items-center gap-2 rounded-md px-2 text-fg-muted">
                <Icon icon={Search01Icon} size={16} />
                <input value={qc} onChange={(e) => setQc(e.target.value)} placeholder="Search columns" aria-label="Search columns" className="w-full bg-transparent text-xs text-fg outline-none" />
              </label>
              <div className="max-h-[320px] overflow-y-auto">
                {listable
                  .filter((c) => c.label.toLowerCase().includes(qc.toLowerCase()))
                  .map((c) => (
                    <div key={c.key} className="flex items-center">
                      <button type="button" role="menuitemcheckbox" aria-checked={columns.includes(c.key)} onClick={() => toggleCol(c.key)} className="flex h-10 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-control-hover">
                        <Checkbox checked={columns.includes(c.key)} />
                        <span className={cn(columns.includes(c.key) && 'font-medium')}>{c.label}</span>
                        {(filters[c.key]?.length ?? 0) > 0 && <span className="text-2xs text-link">· {filters[c.key].length}</span>}
                      </button>
                      {c.filter?.options && (
                        <button type="button" aria-label={`Filter values of ${c.label}`} aria-expanded={expanded === c.key} onClick={() => setExpanded((e) => (e === c.key ? null : c.key))} className="grid size-8 place-items-center rounded-md text-fg-muted hover:bg-control-hover">
                          <Icon icon={ArrowRight01Icon} size={16} className={cn(expanded === c.key && 'rotate-180')} />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
              {dirty && view && (
                <div className="border-t border-primary p-2">
                  <Button size="sm" className="w-full" onClick={() => persist({ ...view, columns, filters })}>
                    Save view
                  </Button>
                </div>
              )}
            </DropListPanel>
          </div>
        )}
      </Popover>
      {rename && <RenameModal view={rename} onClose={() => setRename(null)} onSave={(n) => persist({ ...rename, name: n }).then((s) => s && setRename(null))} />}
      {del && (
        <Modal
          title="Delete this view?"
          tone="destructive"
          icon={Alert02Icon}
          description={`“${del.name}” will be removed for you. The threats themselves are not affected.`}
          onClose={() => setDel(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDel(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  api.threats.deleteView(del.id).then(
                    () => {
                      setViews(list.filter((v) => v.id !== del.id))
                      if (current === del.id) pick(null)
                      setDel(null)
                      toast({ tone: 'success', title: 'View deleted', body: 'Your threats list is back on Default view.' })
                    },
                    (e: Error) => toast({ tone: 'error', title: 'Couldn’t delete the view', body: e.message }),
                  )
                }
              >
                Delete view
              </Button>
            </>
          }
        />
      )}
    </>
  )
}

function RenameModal({ view, onClose, onSave }: { view: SavedView; onClose: () => void; onSave: (name: string) => Promise<unknown> }) {
  const [name, setName] = useState(view.name)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const save = () => {
    if (!name.trim()) return setError('Give the view a name')
    setBusy(true)
    onSave(name.trim()).finally(() => setBusy(false))
  }
  return (
    <Modal
      title="Rename view"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <InputField label="View name" value={name} onChange={(e) => (setName(e.target.value), setError(''))} error={error} help="Shown to analysts in the tenant switcher" maxLength={60} />
    </Modal>
  )
}
