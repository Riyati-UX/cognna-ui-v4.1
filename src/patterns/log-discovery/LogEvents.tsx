import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy01Icon, MinusSignIcon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { InputField } from '@/components/forms/Fields'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { logRanges, type LogEvent, type LogRange, type SavedQuery } from '@/mocks/investigate/logs'
import { ColumnsMenu, ExportMenu, type ColumnDef } from '@/patterns/hunt-results/TableMenus'

const p = (n: number, l = 2) => String(n).padStart(l, '0')
export const fmtLogTime = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
}

const defs: ColumnDef[] = [
  { key: 'time', label: 'Timestamp', locked: true },
  { key: 'host', label: 'host.name' },
  { key: 'source', label: 'event.source' },
  { key: 'action', label: 'event.action' },
  { key: 'user', label: 'user.name' },
  { key: 'severity', label: 'Severity' },
  { key: 'message', label: 'message', locked: true },
]

/**
 * Log Discovery results table (Table Block): Timestamp, host (→ asset), source, action, user, severity,
 * message; column filters on source / action / severity / host; row → event side panel.
 */
export function LogEventsTable({
  rows,
  total,
  status,
  onRetry,
  onOpen,
  noMatch,
  onClearQuery,
  selectedId,
  invalid,
}: {
  rows?: LogEvent[]
  total?: number
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onOpen: (e: LogEvent) => void
  /** A query is set and matched nothing (vs. no logs at all in the range). */
  noMatch?: boolean
  onClearQuery: () => void
  selectedId?: string
  /** The query has a syntax error and didn't run. */
  invalid?: boolean
}) {
  const toast = useToast()
  const [hidden, setHidden] = useState<string[]>([])
  const columns = useMemo<Column<LogEvent>[]>(() => {
    const all: Column<LogEvent>[] = [
      { key: 'time', header: 'Timestamp', width: '200px', sort: (e) => e['@timestamp'], cell: (e) => <span className="font-mono text-xs whitespace-nowrap text-fg">{fmtLogTime(e['@timestamp'])}</span> },
      {
        key: 'host',
        header: 'host.name',
        cell: (e) => (
          <Link to={withFlags(`/discover/assets/${e['asset.id']}`)} onClick={(x) => x.stopPropagation()} className="whitespace-nowrap text-link hover:underline">
            {e['host.name']}
          </Link>
        ),
        filter: { value: (e) => e['host.name'], search: true },
        searchValue: (e) => `${e['host.name']} ${e.message} ${e['user.name'] ?? ''} ${e['process.name'] ?? ''}`,
      },
      { key: 'source', header: 'event.source', cell: (e) => <span className="whitespace-nowrap">{e['event.source']}</span>, filter: { value: (e) => e['event.source'] } },
      { key: 'action', header: 'event.action', cell: (e) => <span className="whitespace-nowrap">{e['event.action']}</span>, filter: { value: (e) => e['event.action'], search: true } },
      { key: 'user', header: 'user.name', cell: (e) => <span className="whitespace-nowrap">{e['user.name'] ?? '—'}</span>, filter: { value: (e) => e['user.name'] ?? '—' } },
      { key: 'severity', header: 'Severity', cell: (e) => <SeverityBadge level={e.severity} />, filter: { value: (e) => e.severity, options: ['critical', 'high', 'medium', 'low', 'info'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })) } },
      {
        key: 'message',
        header: 'message',
        cell: (e) => (
          <span className="block max-w-[340px] truncate font-mono text-xs text-fg" title={e.message}>
            {e.message}
          </span>
        ),
      },
    ]
    return all.filter((c) => !hidden.includes(c.key))
  }, [hidden])

  return (
    <TableBlock
      title="Results"
      count={total}
      columns={columns}
      rows={rows}
      rowKey={(e) => e.id}
      status={status}
      onRetry={onRetry}
      onRowClick={onOpen}
      rowClassName={(e) => (e.id === selectedId ? 'bg-selected-wash' : undefined)}
      searchPlaceholder="Search within results"
      pageSize={16}
      pageSizes={[16, 32, 64]}
      empty={
        invalid
          ? { title: 'Fix the query to run it', body: 'The query has a syntax error — see the message under the search box.' }
          : noMatch
          ? { title: 'No events match this query', body: 'Check the field names and values, widen the time range or clear the query.', action: <Button variant="secondary" onClick={onClearQuery}>Clear query</Button> }
          : { title: 'No logs in this time range', body: 'No events were collected in the selected range. Pick a longer range.' }
      }
      error={{ title: 'Couldn’t run the query', body: 'The search service didn’t respond. Try again in a moment.' }}
      toolbar={
        <>
          <ExportMenu
            formats={['CSV', 'JSON']}
            disabled={status !== 'success' || !rows?.length}
            onExport={(f) => toast({ tone: 'info', title: `Exporting ${rows?.length ?? 0} events as ${f}…`, body: 'The file will download when it’s ready.' })}
          />
          <ColumnsMenu columns={defs} hidden={hidden} onChange={setHidden} disabled={status !== 'success'} />
        </>
      }
    />
  )
}

/** Event side panel: every field with filter for / filter out, links to the asset and threat, copy JSON. */
export function LogEventPanel({ e, onClose, onFilter }: { e: LogEvent; onClose: () => void; onFilter: (field: string, value: string, exclude: boolean) => void }) {
  const toast = useToast()
  const entries = Object.entries(e).filter(([, v]) => v !== undefined) as [string, string][]
  const copy = () =>
    navigator.clipboard
      ?.writeText(JSON.stringify(e, null, 2))
      .then(() => toast({ tone: 'success', title: 'Event copied', body: 'The event JSON is on your clipboard.' }))
      .catch(() => toast({ tone: 'error', title: 'Couldn’t copy', body: 'Your browser blocked clipboard access.' }))
  return (
    <SidePanel
      title="Event details"
      subtitle={<span className="font-mono text-xs">{fmtLogTime(e['@timestamp'])} · {e.id}</span>}
      width={640}
      onClose={onClose}
      footer={
        <div className="flex w-full justify-end gap-3">
          <Button variant="secondary" onClick={copy} leftIcon={<Icon icon={Copy01Icon} size={16} />}>
            Copy JSON
          </Button>
          <Link to={withFlags(`/discover/assets/${e['asset.id']}`)} className="inline-flex h-10 items-center rounded-md border border-line-overlay bg-control px-4 text-sm font-medium hover:bg-secondary-hover">
            Open asset
          </Link>
          {e['threat.id'] && (
            <Link to={withFlags(`/detect/threats/${e['threat.id']}`)} className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium hover:bg-primary-hover">
              View threat {e['threat.id']}
            </Link>
          )}
        </div>
      }
    >
      <table className="w-full text-sm">
        <tbody>
          {entries.map(([k, v]) => (
            <tr key={k} className="group border-b border-line align-top">
              <th scope="row" className="w-44 py-2.5 pr-3 text-left font-mono text-xs font-normal text-fg-secondary">
                {k}
              </th>
              <td className="py-2.5 font-mono text-xs break-all text-fg">{v}</td>
              <td className="w-16 py-1.5 text-right whitespace-nowrap">
                {k !== 'id' && k !== '@timestamp' && (
                  <>
                    <button type="button" aria-label={`Filter for ${k}`} onClick={() => onFilter(k, v, false)} className="inline-grid size-6 place-items-center rounded text-fg-secondary opacity-50 group-hover:opacity-100 hover:bg-control-hover hover:text-fg">
                      <Icon icon={PlusSignIcon} size={14} />
                    </button>
                    <button type="button" aria-label={`Filter out ${k}`} onClick={() => onFilter(k, v, true)} className="inline-grid size-6 place-items-center rounded text-fg-secondary opacity-50 group-hover:opacity-100 hover:bg-control-hover hover:text-fg">
                      <Icon icon={MinusSignIcon} size={14} />
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SidePanel>
  )
}

/** Save query modal: name (required, unique), shows the query + range; submitting + toast. */
export function SaveQueryModal({ query, range, onClose, onSaved }: { query: string; range: LogRange; onClose: () => void; onSaved: (s: SavedQuery) => void }) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const save = () => {
    if (!name.trim()) return setErr('Enter a name for this query.')
    setBusy(true)
    api.logs
      .saveQuery({ name, query, range })
      .then((s) => {
        toast({ tone: 'success', title: 'Query saved', body: `“${s.name}” is in Saved queries.` })
        onSaved(s)
        onClose()
      })
      .catch((e: Error) => {
        setBusy(false)
        if (e.message.includes('already exists')) setErr(e.message)
        else toast({ tone: 'error', title: 'Couldn’t save the query', body: e.message })
      })
  }
  return (
    <Modal
      title="Save query"
      description="Saved queries are shared with everyone in your organization."
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={save}>
            Save query
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <InputField label="Name" required data-autofocus placeholder="e.g. Failed logons on finance hosts" value={name} maxLength={60} error={err ?? undefined} onChange={(e) => (setName(e.target.value), setErr(null))} onKeyDown={(e) => e.key === 'Enter' && save()} />
        <div className="flex flex-col gap-1">
          <span className="text-xs text-fg-secondary">Query · {logRanges.find((r) => r.id === range)?.label}</span>
          <code className="rounded-md border border-line bg-inset px-3 py-2 font-mono text-xs break-all text-fg">{query}</code>
        </div>
      </div>
    </Modal>
  )
}
