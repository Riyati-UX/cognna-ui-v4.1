/**
 * Fake API — Detect › Threat Intelligence (MITRE ATT&CK coverage).
 *   ?state=loading|empty|error   coverage, drawer rules and the rules list
 *   ?rules=loading|error         only the rules (drawer + full list)
 *   ?export=error                Export fails (error toast [6.2])
 */
import { delay, mutate, param, respond } from '../respond'
import { intelKpis, rules, tactics, techniques, type IntelKpi, type IntelRule, type Tactic, type Technique } from './threatIntelData'

export type { Coverage, IntelKpi, IntelRule, Tactic, Technique } from './threatIntelData'
export { coverageOf, techniqueCode } from './threatIntelData'

export interface IntelCoverage {
  kpis: IntelKpi[]
  tactics: Tactic[]
  techniques: Technique[]
}

/** Rules reads also honour ?rules=loading|error (drawer / list states without breaking the matrix). */
function rulesRespond<T>(data: T, empty: T): Promise<T> {
  const r = param('rules')
  if (r === 'loading') return new Promise(() => {})
  if (r === 'error') return new Promise((_, rej) => setTimeout(() => rej(new Error('The rules service did not respond. Try again.')), delay()))
  return respond(data, empty)
}

export const threatIntelApi = {
  coverage: () => respond<IntelCoverage>({ kpis: intelKpis(), tactics, techniques }, { kpis: intelKpis().map((k) => ({ ...k, value: 0 })), tactics, techniques: [] }),
  technique: (id: string) => respond<Technique | null>(techniques.find((t) => t.id === id) ?? null, null),
  techniqueRules: (id: string) => rulesRespond<IntelRule[]>(rules.filter((r) => r.techniqueIds.includes(id)), []),
  rules: () => rulesRespond<IntelRule[]>([...rules].sort((a, b) => Number(a.id) - Number(b.id)), []),
  exportCoverage: (format: 'PDF' | 'CSV') => mutate(() => ({ format }), 'export'),
}
