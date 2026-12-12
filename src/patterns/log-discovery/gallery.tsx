import { useState, type ReactNode } from 'react'
import { logEvents, type LogRange } from '@/mocks/investigate/logs'
import { FieldsSidebar } from './FieldsSidebar'
import { LogHistogram } from './LogHistogram'
import { LogEventsTable } from './LogEvents'
import { QueryBar, SavedQueriesMenu } from './QueryBar'

/** Pattern gallery for /patterns — Investigate › Log Discovery building blocks (no Figma frames yet). */
const noop = () => {}

function S({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      {children}
    </section>
  )
}

const buckets = Array.from({ length: 24 }, (_, i) => ({ start: new Date(Date.now() - (24 - i) * 3_600_000).toISOString(), end: new Date(Date.now() - (23 - i) * 3_600_000).toISOString(), count: 4 + ((i * 7) % 13) }))
const fields = [
  { field: 'event.source', count: 120, top: [{ value: 'Windows Security', count: 50 }, { value: 'DNS', count: 40 }, { value: 'Firewall', count: 30 }] },
  { field: 'host.name', count: 120, top: [{ value: 'WIN-FIN-023', count: 30 }] },
  { field: 'file.path', count: 0, top: [] },
]

export function LogDiscoveryGallery() {
  const [q, setQ] = useState('event.code:4625')
  const [range, setRange] = useState<LogRange>('24h')
  return (
    <div className="flex flex-col gap-6">
      <S title="Log Discovery / Query bar (default · invalid)">
        <QueryBar value={q} onChange={setQ} onRun={noop} range={range} onRange={setRange} onSave={noop} saved={<SavedQueriesMenu items={[]} status="success" onPick={noop} onDelete={noop} />} />
        <QueryBar value='host.name:"WIN' onChange={noop} onRun={noop} range={range} onRange={setRange} onSave={noop} error="Close the quote: a value starts with &quot; but never ends." saved={null} />
      </S>
      <S title="Log Discovery / Event timeline (data · loading)">
        <LogHistogram data={buckets} total={buckets.reduce((a, b) => a + b.count, 0)} />
        <LogHistogram loading />
      </S>
      <S title="Log Discovery / Fields sidebar (data · loading)">
        <div className="flex gap-6">
          <FieldsSidebar fields={fields} total={120} onFilter={noop} />
          <FieldsSidebar total={0} loading onFilter={noop} />
        </div>
      </S>
      <S title="Log Discovery / Results table (data · no match · error)">
        <LogEventsTable rows={logEvents.slice(0, 16)} total={16} status="success" onRetry={noop} onOpen={noop} onClearQuery={noop} />
        <LogEventsTable rows={[]} total={0} status="success" onRetry={noop} onOpen={noop} noMatch onClearQuery={noop} />
        <LogEventsTable rows={undefined} status="error" onRetry={noop} onOpen={noop} onClearQuery={noop} />
      </S>
    </div>
  )
}
