/**
 * Fake API. Every screen reads data through here, never from mocks/data directly,
 * so swapping to the real backend later only touches this file.
 *
 * Force a UI state from the URL to review every Figma state:
 *   ?state=loading | empty | error      (applies to all requests on the page)
 *   ?delay=1500                          (ms, default 400)
 */
import { auth } from './auth'
import { cases } from './data/cases'
import {
  aiAnswers,
  aiFallback,
  chatHistory,
  clientScore,
  homeKpis,
  insights,
  kpiDetails,
  orgRisk,
  rangeScale,
  riskPreview,
  type DateRange,
  type HomeKpiId,
  type KpiDetail,
} from './data/home'
import { dashboardApi } from './dashboards'
import { apiAccessApi } from './settings/apiAccess'
import { billingApi } from './settings/billing'
import { integrationsApi } from './settings/integrations'
import { marketplaceApi } from './settings/marketplace'
import { myOrgApi } from './settings/myOrganization'
import { orgAdminApi } from './settings/organizations'
import { orgTabsApi } from './settings/orgTabs'
import { sensorsApi } from './settings/sensors'
import { usersApi } from './settings/users'
import { vulnApi } from './settings/vulnerability'
import { assetsApi } from './discover/assets'
import { attackSurfaceApi } from './discover/attackSurface'
import { dataStreamApi } from './discover/dataStream'
import { unmanagedIpsApi } from './discover/unmanagedIps'
import { vmApi } from './discover/vulnerability'
import { detectOverviewApi } from './detect/overview'
import { threatsApi } from './detect/threats'
import { customDetectionsApi } from './detect/customDetections'
import { vulnDetectionsApi } from './detect/vulnDetections'
import { threatIntelApi } from './detect/threatIntel'
import { logsApi } from './investigate/logs'
import { huntResultsApi } from './investigate/huntResults'
import { huntingApi } from './investigate/hunting'
import { huntBuilderApi } from './investigate/huntBuilder'
import { casesApi } from './respond/cases'
import { kpis } from './data/kpis'
import { organizations } from './data/organizations'
import { users } from './data/users'

export type MockState = 'loading' | 'empty' | 'error' | null

function forcedState(): MockState {
  const s = new URLSearchParams(window.location.search).get('state')
  return s === 'loading' || s === 'empty' || s === 'error' ? s : null
}

function delay(): number {
  const d = Number(new URLSearchParams(window.location.search).get('delay'))
  return Number.isFinite(d) && d > 0 ? d : 400
}

function respond<T>(data: T, emptyValue: T): Promise<T> {
  const state = forcedState()
  return new Promise((resolve, reject) => {
    if (state === 'loading') return // never resolves -> stays in loading
    setTimeout(() => {
      if (state === 'error') reject(new Error('Mock error: the service did not respond.'))
      else resolve(state === 'empty' ? emptyValue : structuredClone(data))
    }, delay())
  })
}

function param(name: string) {
  return new URLSearchParams(window.location.search).get(name)
}

const scaleKpi = (v: number, range: DateRange) => (v < 1000 ? Math.round(v * rangeScale[range]) : v * rangeScale[range])

function scaleDetail(d: KpiDetail, range: DateRange): KpiDetail {
  const k = rangeScale[range]
  const n = (v: number) => (v < 1000 ? Math.round(v * k) : v * k)
  if (d.kind === 'table') return { ...d, total: n(d.total) }
  return { ...d, total: n(d.total), segments: d.segments.map((s) => ({ ...s, value: n(s.value) })) }
}

/** Cognna AI: ?ai=error makes every answer fail (Figma [4.3] Error). Thinking takes ~1.6 s. */
function askAi(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (param('ai') === 'error') return reject(new Error('Unable to generate. There was an error while generating a response.'))
      resolve(aiAnswers.find((a) => a.match.test(question))?.answer ?? aiFallback)
    }, 1600)
  })
}

export const api = {
  /** Getting-started flows (sign in, forgot / reset password, activation). See mocks/auth.ts. */
  auth,
  getKpis: () => respond(kpis, []),
  getCases: () => respond(cases, []),
  getUsers: () => respond(users, []),
  getOrganizations: () => respond(organizations, []),

  /* Home / Overview — each block loads and retries on its own. */
  getHomeKpis: (range: DateRange) =>
    respond(
      homeKpis.map((k) => ({ ...k, value: scaleKpi(k.value, range) })),
      homeKpis.map((k) => ({ ...k, value: 0 })),
    ),
  getKpiDetail: (id: HomeKpiId, range: DateRange) => respond(scaleDetail(kpiDetails[id], range), null),
  /** Client: Cognna Score. ?risk=low|medium|high|critical previews the Figma levels. */
  getCognnaScore: (range: DateRange) => {
    const preview = riskPreview[param('risk') ?? '']
    const score = preview ?? Math.min(100, clientScore.score + (range === '7d' ? 0 : Math.round(rangeScale[range])))
    return respond<{ score: number; delta: number } | null>({ score, delta: clientScore.delta }, null)
  },
  /** MSSP: average risk of all organizations. */
  getOrgRisk: (range: DateRange) =>
    respond<typeof orgRisk | null>(
      { ...orgRisk, delta: range === '7d' ? orgRisk.delta : orgRisk.delta / rangeScale[range] },
      null,
    ),
  getInsights: () => respond(insights, []),
  getChatHistory: () => respond(chatHistory, []),
  askAi,

  /* Home › Dashboard + AI Custom Dashboards — see mocks/dashboards.ts for the URL flags. */
  ...dashboardApi,

  /* Settings areas + Marketplace — one namespace per area, each in mocks/settings/<area>.ts (helpers in mocks/respond.ts). */
  orgAdmin: orgAdminApi,
  orgTabs: orgTabsApi,
  sensors: sensorsApi,
  myOrg: myOrgApi,
  users: usersApi,
  integrations: integrationsApi,
  vuln: vulnApi,
  apiAccess: apiAccessApi,
  billing: billingApi,
  marketplace: marketplaceApi,

  /* Discover / Detect / Investigate / Respond — one namespace per area (mocks/<module>/<area>.ts). */
  assets: assetsApi,
  attackSurface: attackSurfaceApi,
  dataStream: dataStreamApi,
  unmanagedIps: unmanagedIpsApi,
  vm: vmApi,
  detectOverview: detectOverviewApi,
  threats: threatsApi,
  customDetections: customDetectionsApi,
  vulnDetections: vulnDetectionsApi,
  threatIntel: threatIntelApi,
  logs: logsApi,
  huntResults: huntResultsApi,
  hunting: huntingApi,
  huntBuilder: huntBuilderApi,
  cases: casesApi,
}
