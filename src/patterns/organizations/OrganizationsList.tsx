import { useMemo, useState } from 'react'
import {
  Alert02Icon,
  Building06Icon,
  Cancel01Icon,
  PlusSignIcon,
  Refresh01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { ListToolbar, type FilterChip } from '@/components/blocks/ListToolbar'
import { Pagination } from '@/components/blocks/Pagination'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { addedByUsers, sectors, tags as allTags } from '@/mocks/data/organizations'
import type { OrgRecord } from '@/mocks/settings/organizations'
import { DeleteOrganizationModal } from './DeleteOrganizationModal'
import { OrganizationCard } from './OrganizationCard'
import { OrganizationsFilterMenu, type OrgFilters } from './OrganizationsFilterMenu'

const emptyOrgFilters: OrgFilters = { sector: [], addedBy: [], tags: [] }

/**
 * Figma: "Pattern / Organizations / List" (46:4707) as used by Settings › Manage Organizations (46:13430).
 * States: Default · Loading · Empty · No results · Error · Search results · Filtered · Delete (47:18080 → 47:19835).
 * Toolbar → (Filter bar) → 2-column card grid (24px gap) → Pagination.
 * variant 'mssp' (53:25051): the MSSP's own orgs, card shows Sector / MSSP / Added by / Agents, no Tags filter.
 * Force states with ?state=loading|empty|error; ?delete=error, ?tags=error make the writes fail.
 */
const filterLabels: Record<keyof OrgFilters, string> = {
  sector: 'Sector',
  addedBy: 'Added by',
  tags: 'Tags',
}

export function OrganizationsList({
  variant = 'super',
  onNew,
  onView,
  onEdit,
}: {
  variant?: 'super' | 'mssp'
  onNew?: () => void
  onView?: (org: OrgRecord) => void
  onEdit?: (org: OrgRecord) => void
}) {
  const q = useMockQuery(api.orgAdmin.list)
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<OrgFilters>(emptyOrgFilters)
  const [extraTags, setExtraTags] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  /** Local copy after writes (delete / tags) so the grid updates without a reload. */
  const [local, setLocal] = useState<OrgRecord[] | null>(null)
  const [deleting, setDeleting] = useState<OrgRecord | null>(null)

  const all: OrgRecord[] = useMemo(() => local ?? q.data ?? [], [local, q.data])
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase()
    return all.filter(
      (o) =>
        (!s || o.name.toLowerCase().includes(s)) &&
        (filters.sector.length === 0 || o.sectors.some((x) => filters.sector.includes(x))) &&
        (filters.addedBy.length === 0 || filters.addedBy.includes(o.addedBy.email)) &&
        (filters.tags.length === 0 || o.tags.some((t) => filters.tags.includes(t))),
    )
  }, [all, search, filters])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages)
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize)

  const chips: FilterChip[] = (Object.keys(filters) as (keyof OrgFilters)[]).flatMap((k) =>
    filters[k].map((v) => ({
      key: `${k}:${v}`,
      label: filterLabels[k],
      value: k === 'addedBy' ? (addedByUsers.find((u) => u.email === v)?.name ?? v) : v,
    })),
  )
  const removeChip = (key: string) => {
    const [k, v] = key.split(/:(.*)/s) as [keyof OrgFilters, string]
    setFilters({ ...filters, [k]: filters[k].filter((x) => x !== v) })
  }
  const updateSearch = (v: string) => {
    setSearch(v)
    setPage(1)
  }
  const updateFilters = (v: OrgFilters) => {
    setFilters(v)
    setPage(1)
  }

  const setTags = (org: OrgRecord, tags: string[]) => {
    const before = all
    setLocal(all.map((o) => (o.id === org.id ? { ...o, tags } : o)))
    api.orgAdmin.setTags(org.id, tags).catch(() => {
      setLocal(before)
      toast({ tone: 'error', title: 'Couldn’t update tags', body: `Tags on ${org.name} weren’t changed. Try again.` })
    })
  }

  const hasQuery = search.trim() !== '' || chips.length > 0
  const count = q.status === 'success' ? all.length : undefined
  const addedByOptions = addedByUsers.map((u) => ({ value: u.email, label: u.name, description: u.email }))
  const tagOptions = [...allTags, ...extraTags]

  return (
    <section aria-label="Organizations" className="flex flex-col gap-6">
      <ListToolbar
        title="Organizations"
        count={count}
        search={search}
        onSearch={updateSearch}
        searchPlaceholder="Search by  organization name"
        resultCount={search ? filtered.length : undefined}
        filterActive={chips.length > 0}
        filterMenu={() => (
          <OrganizationsFilterMenu
            value={filters}
            onChange={updateFilters}
            onCreateTag={(t) => setExtraTags((x) => [...x, t])}
            keys={variant === 'mssp' ? ['sector', 'addedBy'] : undefined}
            options={{
              sector: sectors.map((s) => ({ value: s, label: s })),
              addedBy: addedByOptions,
              tags: tagOptions.map((t) => ({ value: t, label: t })),
            }}
          />
        )}
        cta="New Organization"
        onCta={onNew}
        chips={chips}
        onRemoveChip={removeChip}
        onResetChips={() => updateFilters(emptyOrgFilters)}
      />

      {q.status === 'loading' && (
        <>
          <div
            aria-busy="true"
            aria-label="Loading organizations"
            className="grid grid-cols-3 gap-x-12 gap-y-6 rounded-2xl border border-line bg-card p-6"
          >
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <span className="skeleton h-2 w-10 rounded-sm" />
                <span className="skeleton h-2 w-24 rounded-sm" />
              </div>
            ))}
          </div>
          <Pagination page={1} pageSize={pageSize} total={0} onPage={() => {}} loading />
        </>
      )}

      {q.status === 'error' && (
        <div className="rounded-2xl border border-line bg-card">
          <StateMessage
            tone="error"
            icon={Alert02Icon}
            title="Couldn’t load organizations"
            body="Something went wrong while fetching data. Your filters and search are kept."
            action={
              <button
                type="button"
                onClick={q.refetch}
                className="flex h-8 items-center gap-2 rounded-md border border-line-strong px-3 text-xs font-medium hover:bg-control-hover"
              >
                <Icon icon={Refresh01Icon} size={16} /> Retry
              </button>
            }
          />
        </div>
      )}

      {q.status === 'success' && all.length === 0 && (
        <div className="rounded-2xl border border-line bg-card">
          <StateMessage
            icon={Building06Icon}
            title="No organizations yet"
            body="Organizations you add will appear here"
            action={
              <button
                type="button"
                onClick={onNew}
                className="flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-xs font-medium hover:bg-primary-hover"
              >
                <Icon icon={PlusSignIcon} size={16} /> New Organization
              </button>
            }
          />
        </div>
      )}

      {q.status === 'success' && all.length > 0 && filtered.length === 0 && (
        <div className="rounded-2xl border border-line bg-card">
          <StateMessage
            icon={Search01Icon}
            title={
              search
                ? `No organizations match “${search.trim()}”`
                : 'No organizations match these filters'
            }
            body={
              search
                ? 'Check the spelling or search by another organization name'
                : 'Clear or change the filters to see more.'
            }
            action={
              <button
                type="button"
                onClick={() => {
                  updateSearch('')
                  if (!search) updateFilters(emptyOrgFilters)
                }}
                className="flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover"
              >
                <Icon icon={Cancel01Icon} size={16} /> {search ? 'Clear search' : 'Clear filters'}
              </button>
            }
          />
        </div>
      )}

      {q.status === 'success' && filtered.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-6" aria-live={hasQuery ? 'polite' : undefined}>
            {visible.map((o, i) => (
              <div key={o.id} className="animate-enter stagger relative flex has-[[aria-expanded=true]]:z-20" style={{ ['--i' as string]: i }}>
                <div className="flex-1 [&>article]:h-full">
                  <OrganizationCard
                    org={o}
                    variant={variant}
                    onView={() => onView?.(o)}
                    onAction={(id) => (id === 'delete' ? setDeleting(o) : onEdit?.(o))}
                    tagOptions={tagOptions}
                    onTagsChange={(t) => setTags(o, t)}
                    onCreateTag={(t) => setExtraTags((x) => (x.includes(t) ? x : [...x, t]))}
                  />
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={current}
            pageSize={pageSize}
            total={filtered.length}
            onPage={setPage}
            onPageSize={(s) => {
              setPageSize(s)
              setPage(1)
            }}
          />
        </>
      )}

      {deleting && (
        <DeleteOrganizationModal
          org={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(id) => {
            setLocal(all.filter((o) => o.id !== id))
            setDeleting(null)
          }}
        />
      )}
    </section>
  )
}
