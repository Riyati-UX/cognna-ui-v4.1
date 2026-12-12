/**
 * Fake API for Investigate › Log Discovery (`api.logs`).
 *   ?state=loading|empty|error   every read (empty = no logs in the range) · ?delay=ms
 *   ?save=error                  saving / deleting a saved query fails
 * Query language (Lucene-like): `field:value`, `field:"quoted value"`, wildcards `*`, `AND` (default), `OR`,
 * `NOT`, free text (matches the message, host, process, user). Parentheses must balance but don't group.
 */
import { currentUser } from '../session'
import { mutate, respond } from '../respond'
import { logEvents, logFields, savedQueries, type LogEvent, type SavedQuery } from './logsData'

export * from './logsData'

export type LogRange = '15m' | '1h' | '24h' | '7d' | '30d'
export const logRanges: { id: LogRange; label: string; ms: number; buckets: number }[] = [
  { id: '15m', label: 'Last 15 minutes', ms: 15 * 60_000, buckets: 15 },
  { id: '1h', label: 'Last 1 hour', ms: 3_600_000, buckets: 12 },
  { id: '24h', label: 'Last 24 hours', ms: 86_400_000, buckets: 24 },
  { id: '7d', label: 'Last 7 days', ms: 7 * 86_400_000, buckets: 28 },
  { id: '30d', label: 'Last 30 days', ms: 30 * 86_400_000, buckets: 30 },
]
export const isLogRange = (v: string | null): v is LogRange => logRanges.some((r) => r.id === v)

const searchable = new Set<string>([...logFields, 'message', '@timestamp', 'asset.id', 'id'])

interface Term {
  not: boolean
  field?: string
  value: string
}

function tokenize(q: string): string[] {
  const out: string[] = []
  const re = /\s*((?:[\w.@]+:)?"[^"]*"|[^\s()]+|[()])/g
  let m: RegExpExecArray | null
  while ((m = re.exec(q))) out.push(m[1])
  return out
}

/** Returns an error message for an invalid query, or null. */
export function validateQuery(q: string): string | null {
  const s = q.trim()
  if (!s) return null
  if ((s.match(/"/g)?.length ?? 0) % 2) return 'Close the quote: a value starts with " but never ends.'
  let depth = 0
  for (const ch of s) {
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0
    if (depth < 0) return 'A “)” has no matching “(”.'
  }
  if (depth) return 'Close the parenthesis: a “(” has no matching “)”.'
  const toks = tokenize(s).filter((t) => t !== '(' && t !== ')')
  if (/^(AND|OR)$/.test(toks[0] ?? '') || /^(AND|OR|NOT)$/.test(toks[toks.length - 1] ?? '')) return 'A query can’t start with AND / OR or end with an operator.'
  for (const t of toks) {
    const f = t.match(/^([\w.@]+):/)?.[1]
    if (f && !searchable.has(f)) return `Unknown field “${f}”. Pick a field from the Fields list.`
    if (/^[\w.@]+:$/.test(t)) return `Add a value after “${t}”.`
  }
  return null
}

function compile(q: string): (e: LogEvent) => boolean {
  const groups: Term[][] = [[]]
  let not = false
  for (const t of tokenize(q.trim())) {
    if (t === '(' || t === ')' || t === 'AND') continue
    if (t === 'OR') {
      groups.push([])
      continue
    }
    if (t === 'NOT') {
      not = true
      continue
    }
    const m = t.match(/^([\w.@]+):(.*)$/)
    const raw = (m ? m[2] : t).replace(/^"|"$/g, '')
    groups[groups.length - 1].push({ not, field: m?.[1], value: raw.replace(/\\\\/g, '\\') })
    not = false
  }
  const test = (v: string | undefined, pattern: string, contains: boolean) => {
    if (v === undefined) return false
    const lv = v.toLowerCase()
    const lp = pattern.toLowerCase()
    if (lp.includes('*')) return new RegExp(`^${lp.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(lv)
    return contains ? lv.includes(lp) : lv === lp
  }
  const match = (e: LogEvent, t: Term) => {
    const rec = e as unknown as Record<string, string | undefined>
    const ok = t.field
      ? test(rec[t.field], t.value, t.field === 'message')
      : ['message', 'host.name', 'process.name', 'user.name', 'dns.question.name', 'file.path'].some((f) => test(rec[f], t.value.includes('*') ? t.value : `*${t.value}*`, false))
    return t.not ? !ok : ok
  }
  const live = groups.filter((g) => g.length)
  if (!live.length) return () => true
  return (e) => live.some((g) => g.every((t) => match(e, t)))
}

export interface LogSearchResult {
  events: LogEvent[]
  total: number
  buckets: { start: string; end: string; count: number }[]
  /** Top values per field within the result. */
  fields: { field: string; count: number; top: { value: string; count: number }[] }[]
  tookMs: number
}

function search(q: string, range: LogRange): LogSearchResult {
  const r = logRanges.find((x) => x.id === range)!
  const to = Date.now()
  const from = to - r.ms
  const fn = compile(q)
  const hits = logEvents.filter((e) => new Date(e['@timestamp']).getTime() >= from && fn(e))
  const size = r.ms / r.buckets
  const buckets = Array.from({ length: r.buckets }, (_, i) => ({ start: new Date(from + i * size).toISOString(), end: new Date(from + (i + 1) * size).toISOString(), count: 0 }))
  hits.forEach((e) => {
    const i = Math.min(r.buckets - 1, Math.floor((new Date(e['@timestamp']).getTime() - from) / size))
    buckets[i].count++
  })
  const fields = logFields.map((f) => {
    const counts = new Map<string, number>()
    hits.forEach((e) => {
      const v = (e as unknown as Record<string, string | undefined>)[f]
      if (v !== undefined) counts.set(v, (counts.get(v) ?? 0) + 1)
    })
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([value, count]) => ({ value, count }))
    return { field: f as string, count: [...counts.values()].reduce((a, b) => a + b, 0), top }
  })
  return { events: hits.slice(0, 500), total: hits.length, buckets, fields, tookMs: 40 + Math.round(hits.length / 7) }
}

const emptyResult = (range: LogRange): LogSearchResult => ({ ...search('__none__:x', range), events: [], total: 0, fields: logFields.map((f) => ({ field: f, count: 0, top: [] })) })

export const logsApi = {
  search: (q: string, range: LogRange) => respond(search(q, range), emptyResult(range)),
  validate: validateQuery,
  savedQueries: () => respond<SavedQuery[]>(savedQueries, []),
  saveQuery: (input: { name: string; query: string; range: LogRange }) =>
    mutate(() => {
      if (savedQueries.some((s) => s.name.toLowerCase() === input.name.trim().toLowerCase())) throw new Error(`A saved query named “${input.name.trim()}” already exists.`)
      const s: SavedQuery = { id: `sq-${Date.now()}`, name: input.name.trim(), query: input.query, range: input.range, createdBy: currentUser.fullName, createdAt: new Date().toISOString() }
      savedQueries.unshift(s)
      return s
    }),
  deleteQuery: (id: string) =>
    mutate(() => {
      const i = savedQueries.findIndex((s) => s.id === id)
      if (i >= 0) savedQueries.splice(i, 1)
      return id
    }),
}
