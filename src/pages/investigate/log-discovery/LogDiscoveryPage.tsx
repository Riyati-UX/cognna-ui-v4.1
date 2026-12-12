import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { isLogRange, type LogEvent, type LogRange, type SavedQuery } from '@/mocks/investigate/logs'
import { FieldsSidebar } from '@/patterns/log-discovery/FieldsSidebar'
import { LogHistogram } from '@/patterns/log-discovery/LogHistogram'
import { LogEventPanel, LogEventsTable, SaveQueryModal } from '@/patterns/log-discovery/LogEvents'
import { QueryBar, SavedQueriesMenu } from '@/patterns/log-discovery/QueryBar'

const quote = (v: string) => (/^[\w.\-@]+$/.test(v) ? v : `"${v.replace(/\\/g, '\\\\').replace(/"/g, '')}"`)

/** Investigate › Log Discovery. Flags: see routes.tsx. */
export function LogDiscoveryPage() {
  const mod = moduleById('investigate')
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const rangeParam = params.get('range')
  const range: LogRange = isLogRange(rangeParam) ? rangeParam : '24h'
  const [draft, setDraft] = useState(q)
  const [draftError, setDraftError] = useState<string | null>(null)
  useEffect(() => setDraft(q), [q])

  const urlError = api.logs.validate(q)
  const runFn = useCallback(() => (urlError ? Promise.reject(new Error(urlError)) : api.logs.search(q, range)), [q, range, urlError])
  const res = useMockQuery(runFn)
  const data = res.status === 'success' ? res.data : undefined

  const saved = useMockQuery(api.logs.savedQueries)
  const [savedList, setSavedList] = useState<SavedQuery[] | undefined>()
  useEffect(() => setSavedList(saved.data), [saved.data])
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const set = (patch: Record<string, string | null>) =>
    setParams((p) => {
      Object.entries(patch).forEach(([k, v]) => (v === null || v === '' ? p.delete(k) : p.set(k, v)))
      return p
    })

  const run = (next = draft, r = range) => {
    const err = api.logs.validate(next)
    setDraftError(err)
    if (err) return
    if (next.trim() === q && r === range) res.refetch()
    else set({ q: next.trim(), range: r, event: null })
  }

  const addFilter = (field: string, value: string, exclude: boolean) => {
    const term = `${exclude ? 'NOT ' : ''}${field}:${quote(value)}`
    const next = q.trim() ? `${q.trim()} AND ${term}` : term
    setDraft(next)
    run(next)
  }

  const eventId = params.get('event')
  const [panel, setPanel] = useState<LogEvent | null>(null)
  useEffect(() => {
    if (eventId && data) setPanel(data.events.find((e) => e.id === eventId) ?? null)
  }, [eventId, data])
  const openEvent = (e: LogEvent) => {
    setPanel(e)
    set({ event: e.id })
  }
  const closeEvent = () => {
    setPanel(null)
    set({ event: null })
  }

  const saving = params.get('modal') === 'save' && !!q.trim()

  const deleteSaved = (s: SavedQuery) => {
    setDeletingId(s.id)
    const before = savedList
    setSavedList((l) => l?.filter((x) => x.id !== s.id))
    api.logs
      .deleteQuery(s.id)
      .then(() => toast({ tone: 'success', title: 'Saved query deleted', body: `“${s.name}” was removed.` }))
      .catch((e: Error) => {
        setSavedList(before)
        toast({ tone: 'error', title: 'Couldn’t delete the query', body: e.message })
      })
      .finally(() => setDeletingId(null))
  }

  const tableStatus = urlError ? 'success' : res.status

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[{ label: 'Home', to: withFlags('/') }, { label: mod.label, to: withFlags(mod.to) }, { label: 'Log Discovery' }]} />
      <QueryBar
        value={draft}
        onChange={(v) => {
          setDraft(v)
          if (draftError) setDraftError(null)
        }}
        onRun={() => run()}
        range={range}
        onRange={(r) => run(draft, r)}
        error={draftError ?? (draft === q ? urlError : null)}
        running={res.status === 'loading' && !urlError}
        onSave={() => {
          const err = api.logs.validate(draft)
          if (err) return setDraftError(err)
          if (draft.trim() !== q) set({ q: draft.trim(), modal: 'save' })
          else set({ modal: 'save' })
        }}
        saved={
          <SavedQueriesMenu
            items={savedList}
            status={saved.status === 'success' && !savedList ? 'loading' : saved.status}
            deletingId={deletingId}
            onDelete={deleteSaved}
            onPick={(s) => {
              setDraft(s.query)
              run(s.query, isLogRange(s.range) ? s.range : range)
              toast({ tone: 'info', title: `Loaded “${s.name}”`, body: 'The saved query is running.' })
            }}
          />
        }
      />
      <div className="flex items-start gap-[30px]">
        <FieldsSidebar fields={data?.fields} total={data?.total ?? 0} loading={res.status === 'loading' && !urlError} onFilter={addFilter} />
        <div className="flex min-w-0 flex-1 flex-col gap-[30px]">
          <LogHistogram data={data?.buckets} total={urlError ? 0 : data?.total} loading={res.status === 'loading' && !urlError} />
          <LogEventsTable
            rows={urlError ? [] : data?.events}
            total={data?.total}
            status={tableStatus}
            onRetry={res.refetch}
            onOpen={openEvent}
            noMatch={!!q.trim()}
            invalid={!!urlError}
            onClearQuery={() => {
              setDraft('')
              set({ q: null })
            }}
            selectedId={panel?.id}
          />
        </div>
      </div>
      {panel && (
        <LogEventPanel
          e={panel}
          onClose={closeEvent}
          onFilter={(f, v, x) => {
            setPanel(null)
            addFilter(f, v, x)
          }}
        />
      )}
      {saving && <SaveQueryModal query={q} range={range} onClose={() => set({ modal: null })} onSaved={(s) => setSavedList((l) => [s, ...(l ?? [])])} />}
    </div>
  )
}
