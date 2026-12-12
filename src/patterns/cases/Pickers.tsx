import { useMemo, useState } from 'react'
import { AddCircleIcon, Search01Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
import { DropListPanel, DropListSearch, DropListItem, DropListDivider } from '@/components/ui/DropList'
import { Switch } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { currentRole } from '@/mocks/session'
import { MSSP_ORG, type Analyst, type ThreatRef } from '@/mocks/respond/cases'
import { Avatar } from './caseMeta'

/** Empty search result inside a drop list (Figma [13.2] "No results for …" + Clear search). */
function NoMatch({ q, onClear, hint = 'Check the spelling or search by ID or name.' }: { q: string; onClear: () => void; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-5 text-center">
      <span className="grid size-9 place-items-center rounded-full bg-control text-fg-secondary">
        <Icon icon={Search01Icon} size={18} />
      </span>
      <p className="text-sm font-medium">No results for “{q}”</p>
      <p className="text-xs text-fg-muted">{hint}</p>
      <Button size="sm" variant="secondary" onClick={onClear}>
        Clear search
      </Button>
    </div>
  )
}

/**
 * Figma: "Tags" [13] / [5.1] — search, checkboxes, "Create “x”" when nothing matches [13.1] / [5.2],
 * "No results" when creating isn't allowed [13.2].
 */
export function TagsPanel({
  tags,
  value,
  onToggle,
  onCreate,
  width = 260,
}: {
  tags: string[]
  value: string[]
  onToggle: (tag: string, on: boolean) => void
  onCreate?: (name: string) => void
  width?: number
}) {
  const [q, setQ] = useState('')
  const shown = tags.filter((t) => t.toLowerCase().includes(q.trim().toLowerCase()))
  const exact = tags.some((t) => t.toLowerCase() === q.trim().toLowerCase())
  return (
    <DropListPanel width={width} label="Tags" role="dialog">
      <DropListSearch value={q} onChange={setQ} placeholder="Search …" />
      <DropListDivider />
      <div className="max-h-56 overflow-y-auto">
        {shown.map((t) => (
          <DropListItem key={t} label={t} selection="checkbox" checked={value.includes(t)} onSelect={() => onToggle(t, !value.includes(t))} />
        ))}
        {q.trim() && !exact && onCreate && (
          <DropListItem
            label={`Create “${q.trim()}”`}
            onSelect={() => {
              onCreate(q.trim())
              setQ('')
            }}
          />
        )}
        {q.trim() && !shown.length && !onCreate && <NoMatch q={q} onClear={() => setQ('')} hint="Check the spelling or search by IP, hostname or tag." />}
      </div>
    </DropListPanel>
  )
}

/** Figma: "ADD MORE threats" [5.3] / "Add new threat · Search results" [14.1] — multi-select threats of one organisation. */
export function ThreatsPanel({
  threats,
  value,
  onToggle,
  width = 300,
}: {
  threats: ThreatRef[]
  value: string[]
  onToggle: (id: string, on: boolean) => void
  width?: number
}) {
  const [q, setQ] = useState('')
  const shown = threats.filter((t) => `${t.id} ${t.title}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <DropListPanel width={width} label="Threats" role="dialog">
      <DropListSearch value={q} onChange={setQ} placeholder="Search …" />
      <DropListDivider />
      <div className="max-h-60 overflow-y-auto">
        {shown.map((t) => (
          <DropListItem
            key={t.id}
            label={`${t.id}: ${t.title}`}
            description={t.linkedCase ? `Already linked to ${t.linkedCase}` : undefined}
            disabled={!!t.linkedCase}
            selection="checkbox"
            checked={value.includes(t.id)}
            onSelect={() => onToggle(t.id, !value.includes(t.id))}
          />
        ))}
        {!shown.length && <NoMatch q={q} onClear={() => setQ('')} />}
      </div>
    </DropListPanel>
  )
}

/**
 * Figma: "Assign to" [15] (case header) and "Assign to panel" [5] (create case) — search people;
 * MSSP / Super users get the "Show MSSP Only" switch.
 */
export function AssignPanel({
  people,
  value,
  onPick,
  org,
  width = 284,
  allowUnassign,
}: {
  people: Analyst[]
  value?: string
  onPick: (name: string | undefined) => void
  /** Limit client users to this organisation (+ MSSP analysts). */
  org?: string
  width?: number
  allowUnassign?: boolean
}) {
  const mssp = currentRole() !== 'client'
  const [msspOnly, setMsspOnly] = useState(false)
  const [q, setQ] = useState('')
  const shown = useMemo(
    () =>
      people
        .filter((p) => !org || p.org === org || p.org === MSSP_ORG)
        .filter((p) => !msspOnly || p.org === MSSP_ORG)
        .filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase())),
    [people, org, msspOnly, q],
  )
  return (
    <DropListPanel width={width} label="Assign to" role="dialog" className={cn(mssp && 'gap-2 p-2')}>
      {mssp && (
        <div className="px-2 pt-1">
          <Switch checked={msspOnly} onChange={setMsspOnly} label="Show MSSP Only" />
        </div>
      )}
      <div className="rounded-md border border-line bg-inset/40">
        <DropListSearch value={q} onChange={setQ} placeholder="Search …" />
        <DropListDivider />
        <div className="max-h-64 overflow-y-auto">
          {allowUnassign && <DropListItem label="Unassigned" onSelect={() => onPick(undefined)} active={!value} />}
          {shown.map((p) => (
            <button
              key={p.id}
              type="button"
              role="menuitem"
              onClick={() => onPick(p.name)}
              className={cn(
                'flex w-full items-center gap-3 rounded-[var(--dropdown-menu-item-radius)] px-3 py-2 text-left outline-none hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-line-focus',
                value === p.name && 'bg-selected',
              )}
            >
              <Avatar initials={p.initials} size={32} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm">{p.name}</span>
                <span className="truncate text-xs text-fg-muted">
                  {p.email} · {p.org}
                </span>
              </span>
            </button>
          ))}
          {!shown.length && <NoMatch q={q || 'MSSP'} onClear={() => (setQ(''), setMsspOnly(false))} hint="Try another name or email." />}
        </div>
      </div>
    </DropListPanel>
  )
}

/**
 * Figma: "Watchers popover" (369:37743) [16] — Start / Stop watching, who is watching
 * (Show MSSP Only for MSSP / Super users), add watchers by email.
 */
export function WatchersPanel({
  watchers,
  people,
  watching,
  busy,
  onWatch,
  onAdd,
}: {
  watchers: string[]
  people: Analyst[]
  watching: boolean
  busy?: 'watch' | 'add'
  onWatch: (on: boolean) => void
  onAdd: (email: string) => Promise<unknown>
}) {
  const mssp = currentRole() !== 'client'
  const [msspOnly, setMsspOnly] = useState(false)
  const [q, setQ] = useState('')
  const [email, setEmail] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const rows = watchers
    .map((w) => people.find((p) => p.name === w) ?? { id: w, name: w, email: w.includes('@') ? w : '—', initials: w.slice(0, 2).toUpperCase(), org: '—', title: '' })
    .filter((p) => !msspOnly || p.org === MSSP_ORG)
    .filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div role="dialog" aria-label="Watchers" className="flex w-[320px] flex-col gap-4 rounded-[var(--popover-radius)] border border-line-brand bg-alpha-70 p-4 shadow-overlay backdrop-blur-[calc(var(--blur-2xl)/2)]">
      <Button variant={watching ? 'secondary' : 'primary'} loading={busy === 'watch'} leftIcon={<Icon icon={watching ? ViewOffIcon : ViewIcon} size={18} />} onClick={() => onWatch(!watching)}>
        {watching ? 'Stop watching' : 'Start watching'}
      </Button>
      {mssp && <Switch checked={msspOnly} onChange={setMsspOnly} label="Show MSSP Only" />}
      <div className="rounded-md border border-line bg-inset/40 p-1">
        <DropListSearch value={q} onChange={setQ} placeholder="Search watchers" />
        <DropListDivider />
        <ul className="max-h-56 overflow-y-auto" aria-label={`${watchers.length} watchers`}>
          {rows.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-2 py-2">
              <Avatar initials={p.initials} size={32} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm">{p.name}</span>
                <span className="truncate text-xs text-fg-muted">
                  {p.email} · {p.org}
                </span>
              </span>
            </li>
          ))}
          {!rows.length && <li className="px-2 py-4 text-center text-xs text-fg-muted">No watchers match.</li>}
        </ul>
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.')
          setErr(null)
          onAdd(email).then(() => setEmail(''))
        }}
      >
        <label htmlFor="watcher-email" className="text-sm font-medium">
          Add watchers
        </label>
        <div className="flex gap-2">
          <input
            id="watcher-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.example"
            aria-invalid={!!err || undefined}
            className={cn('h-10 min-w-0 flex-1 rounded-[var(--input-radius)] border bg-inset px-3 text-sm outline-none focus:border-line-focus', err ? 'border-error-solid' : 'border-line-control')}
          />
          <Button type="submit" loading={busy === 'add'} leftIcon={<Icon icon={AddCircleIcon} size={18} />}>
            Add
          </Button>
        </div>
        {err && (
          <p role="alert" className="text-xs text-error">
            {err}
          </p>
        )}
      </form>
    </div>
  )
}
