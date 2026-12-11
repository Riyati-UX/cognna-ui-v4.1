/**
 * Fake API for Home › Dashboard and AI Custom Dashboards. Spread into `api` (mocks/api.ts).
 *
 * URL flags (on top of ?state= and ?delay=):
 *   ?fail=<widgetId>      that one widget card errors (Retry works after the first failure)
 *   ?tenant=new           new tenant: every widget is empty and the page shows the onboarding banner
 *   ?dashboards=full      10 of 10 custom dashboards (limit reached)
 *   ?dashboards=none      no custom dashboards yet
 *   ?save=error           create / rename / duplicate / archive / delete / save fail
 *   ?ai=error             Cognna AI can't build a dashboard
 *
 * Custom dashboards are kept in sessionStorage so edits survive a reload within the tab.
 */
import {
  aiDashboardRecipes,
  allWidgetData,
  dashboardCounters,
  DASHBOARD_LIMIT,
  seedDashboards,
  threats,
  type CustomDashboard,
  type DashboardWidget,
  type WidgetData,
  type WidgetId,
} from './data/dashboard'
import { rangeScale, type DateRange } from './data/home'
import type { Severity } from './types'

const param = (n: string) => new URLSearchParams(window.location.search).get(n)
const forced = () => {
  const s = param('state')
  return s === 'loading' || s === 'empty' || s === 'error' ? s : null
}
const wait = (ms?: number) => {
  const d = Number(param('delay'))
  return new Promise((r) => setTimeout(r, ms ?? (Number.isFinite(d) && d > 0 ? d : 400)))
}
const never = <T,>() => new Promise<T>(() => {})

export const isNewTenant = () => param('tenant') === 'new' || forced() === 'empty'

/* ---------- widgets ---------- */

const failedOnce = new Set<string>()

function scale(d: WidgetData, range: DateRange): WidgetData {
  const k = rangeScale[range]
  if (k === 1) return d
  const n = (v: number) => Math.round(v * k)
  switch (d.kind) {
    case 'severity-stat':
      return { ...d, total: n(d.total), rows: d.rows.map((r) => ({ ...r, value: n(r.value) })) }
    case 'stat':
      return { ...d, value: n(d.value) }
    case 'bar-list':
      return { ...d, rows: d.rows.map((r) => ({ ...r, value: n(r.value) })) }
    case 'line':
      return { ...d, series: d.series.map((v, i) => Math.min(d.max - 2, Math.round(v * (0.85 + ((i * 7) % 5) / 14)))) }
    default:
      return d
  }
}

/** One widget's data. Resolves `null` when there's nothing to show (empty state). */
async function getWidget(id: WidgetId, range: DateRange, key: string = id): Promise<WidgetData | null> {
  const state = forced()
  if (state === 'loading') return never()
  await wait(250 + ((id.length * 53) % 400))
  if (state === 'error') throw new Error('The analytics service did not respond.')
  if (param('fail') === id && !failedOnce.has(key)) {
    failedOnce.add(key)
    throw new Error('The analytics service did not respond.')
  }
  if (isNewTenant()) return null
  return structuredClone(scale(allWidgetData[id], range))
}

async function getDashboardCounters() {
  if (forced() === 'loading') return never<typeof dashboardCounters>()
  await wait()
  if (forced() === 'error') throw new Error('Counters unavailable')
  return isNewTenant() ? { newThreats: 0, newCases: 0 } : { ...dashboardCounters }
}

async function getThreats(severity?: Severity) {
  await wait(500)
  if (param('threats') === 'error') throw new Error('Threats service did not respond.')
  if (param('threats') === 'empty') return []
  return severity ? threats.filter((t) => t.severity === severity) : threats
}

/* ---------- custom dashboards store ---------- */

const mode = () => param('dashboards') ?? 'seed'
const storeKey = () => `cognna.dashboards.${mode()}`

function initial(): CustomDashboard[] {
  if (mode() === 'none') return []
  if (mode() === 'full') {
    const extra = ['Cloud posture', 'Phishing campaign tracker', 'Board report Q4', 'Vulnerability SLA', 'OT network watch', 'Endpoint health', 'Insider risk'].map(
      (name, i): CustomDashboard => ({
        id: `extra-${i}`,
        name,
        description: '',
        owner: 'you',
        widgets: seedDashboards[i % 3].widgets,
        isDefault: false,
        archived: false,
        updated: `Updated ${i + 2} weeks ago`,
      }),
    )
    return [...seedDashboards, ...extra]
  }
  return seedDashboards
}

function read(): CustomDashboard[] {
  try {
    const raw = sessionStorage.getItem(storeKey())
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return structuredClone(initial())
}
function write(list: CustomDashboard[]) {
  sessionStorage.setItem(storeKey(), JSON.stringify(list))
}

/** Active (not archived) dashboards count towards the limit. */
export const usedSlots = (list: CustomDashboard[]) => list.filter((d) => !d.archived && d.owner === 'you').length

async function mutate<T>(fn: (list: CustomDashboard[]) => T, ms = 700): Promise<T> {
  await wait(ms)
  if (param('save') === 'error') throw new Error('Couldn’t save your changes. Check your connection and try again.')
  const list = read()
  const out = fn(list)
  write(list)
  return structuredClone(out)
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).slice(2, 6)

function find(list: CustomDashboard[], id: string) {
  const d = list.find((x) => x.id === id)
  if (!d) throw new Error('This dashboard no longer exists.')
  return d
}

const dashboards = {
  limit: DASHBOARD_LIMIT,
  async list(): Promise<CustomDashboard[]> {
    if (forced() === 'loading') return never()
    await wait()
    if (forced() === 'error') throw new Error('Couldn’t load your dashboards.')
    return read()
  },
  async get(id: string): Promise<CustomDashboard | null> {
    if (forced() === 'loading') return never()
    await wait()
    if (forced() === 'error') throw new Error('Couldn’t load this dashboard.')
    return read().find((d) => d.id === id) ?? null
  },
  create(input: { name: string; description: string; widgets: DashboardWidget[]; isDefault: boolean; createdByAi?: boolean }) {
    return mutate((list) => {
      if (usedSlots(list) >= DASHBOARD_LIMIT) throw new Error('You’ve reached 10 custom dashboards.')
      if (input.isDefault) list.forEach((d) => (d.isDefault = false))
      const d: CustomDashboard = { id: slug(input.name), owner: 'you', archived: false, updated: 'Updated just now', ...input }
      list.unshift(d)
      return d
    }, 1100)
  },
  save(id: string, patch: Partial<Pick<CustomDashboard, 'name' | 'description' | 'widgets' | 'isDefault'>>) {
    return mutate((list) => {
      const d = find(list, id)
      if (patch.isDefault) list.forEach((x) => (x.isDefault = false))
      Object.assign(d, patch, { updated: 'Updated just now' })
      return d
    }, 900)
  },
  rename(id: string, name: string) {
    return dashboards.save(id, { name })
  },
  duplicate(id: string, name: string) {
    return mutate((list) => {
      if (usedSlots(list) >= DASHBOARD_LIMIT) throw new Error('You’ve reached 10 custom dashboards.')
      const src = find(list, id)
      const d: CustomDashboard = {
        ...structuredClone(src),
        id: slug(name),
        name,
        owner: 'you',
        isDefault: false,
        archived: false,
        updated: 'Updated just now',
        widgets: src.widgets.map((w, i) => ({ ...w, uid: `${w.widget}-${Date.now()}-${i}` })),
      }
      list.splice(list.indexOf(src) + 1, 0, d)
      return d
    })
  },
  archive(id: string, archived = true) {
    return mutate((list) => {
      const d = find(list, id)
      d.archived = archived
      if (archived) d.isDefault = false
      return d
    })
  },
  remove(id: string) {
    return mutate((list) => {
      const i = list.findIndex((d) => d.id === id)
      if (i < 0) throw new Error('This dashboard no longer exists.')
      return list.splice(i, 1)[0]
    })
  },
  setDefault(id: string | null) {
    return mutate((list) => {
      list.forEach((d) => (d.isDefault = d.id === id))
      return list.find((d) => d.id === id) ?? null
    }, 500)
  },
  /** Default dashboard the user picked (null = Cognna default). */
  defaultId(): string | null {
    return read().find((d) => d.isDefault && !d.archived)?.id ?? null
  },
}

/* ---------- Cognna AI builder ---------- */

async function generateDashboard(prompt: string): Promise<{ name: string; widgets: WidgetId[] }> {
  await wait(2600)
  if (param('ai') === 'error') throw new Error('Cognna AI couldn’t match the request to your data.')
  const r = aiDashboardRecipes.find((x) => x.match.test(prompt))
  if (!r) throw new Error('Cognna AI couldn’t match the request to your data.')
  return { name: r.name, widgets: r.widgets }
}

/** "Describe a widget" (library) and "Ask Cognna AI to change this widget". */
async function suggestWidget(prompt: string): Promise<WidgetId> {
  await wait(1400)
  if (param('ai') === 'error') throw new Error('Cognna AI couldn’t match the request to your data.')
  const r = aiDashboardRecipes.find((x) => x.match.test(prompt))
  if (!r) throw new Error('Cognna AI couldn’t match the request to your data.')
  return r.widgets[0]
}

export const dashboardApi = { getWidget, getDashboardCounters, getThreats, dashboards, generateDashboard, suggestWidget }
