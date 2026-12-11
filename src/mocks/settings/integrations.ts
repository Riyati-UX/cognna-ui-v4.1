/**
 * Fake API for Settings › Integrations — spread into `api.integrations` (mocks/api.ts).
 *
 * Reads honour ?state=loading|empty|error (see respond.ts).
 * Writes wait ~900 ms and fail on their flag:
 *   ?connect=error   Connect side panel submit
 *   ?save=error      Edit connection › Save changes
 *   ?revoke=error    Revoke connection
 *   ?request=error   Send activation request
 *   ?remove=error    Remove activation request
 */
import { mutate, respond } from '../respond'
import {
  catalog,
  seedConnectionList,
  seedRequests,
  type ActivationRequest,
  type Connection,
  type Integration,
} from './integrationsData'

export type {
  ActivationRequest,
  Connection,
  ConnectionStatus,
  Integration,
  IntegrationCategory,
  Vendor,
} from './integrationsData'

let connections: Connection[] = structuredClone(seedConnectionList)
let requests: ActivationRequest[] = structuredClone(seedRequests)

export interface ConnectedApp {
  integration: Integration
  connections: Connection[]
}
export interface RequestedApp {
  integration: Integration
  requestedOn: string
}
export interface ConnectionInput {
  name: string
  description: string
  accountId: string
  credentials: string
  scopes: string[]
}

const byId = (id: string) => catalog.find((c) => c.id === id)!

function connectedApps(): ConnectedApp[] {
  const ids = [...new Set(connections.map((c) => c.integrationId))]
  return ids.map((id) => ({
    integration: byId(id),
    connections: connections.filter((c) => c.integrationId === id),
  }))
}

const now = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const h = d.getHours() % 12 || 12
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}, ${p(h)}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}
const today = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}

export const integrationsApi = {
  /** Integrations tab — full catalog. */
  getCatalog: () => respond(catalog, []),
  /** Connected apps tab — integrations that have at least one connection. */
  getConnected: () => respond(connectedApps(), []),
  /** Requested apps tab — activation requests waiting for Cognna. */
  getRequested: () =>
    respond<RequestedApp[]>(
      requests.map((r) => ({ integration: byId(r.integrationId), requestedOn: r.requestedOn })),
      [],
    ),

  /** Self-Service connect (side panel). */
  connect: (integrationId: string, input: ConnectionInput) =>
    mutate(() => {
      const c: Connection = {
        id: `${integrationId}-${Date.now()}`,
        integrationId,
        name: input.name || byId(integrationId).name,
        description: input.description,
        accountId: input.accountId,
        owner: { name: 'Ahmed Sami', email: 'ahmed.sami@northwind.io' },
        sourceType: 'Cloud API',
        connectedOn: now(),
        lastUpdate: now(),
        status: 'Initializing',
        scopes: input.scopes,
      }
      connections = [...connections, c]
      return c
    }, 'connect'),

  updateConnection: (id: string, input: ConnectionInput) =>
    mutate(() => {
      connections = connections.map((c) =>
        c.id === id
          ? {
              ...c,
              name: input.name || c.name,
              description: input.description,
              accountId: input.accountId,
              scopes: input.scopes,
              lastUpdate: now(),
            }
          : c,
      )
      return connections.find((c) => c.id === id)!
    }, 'save'),

  revokeConnection: (id: string) =>
    mutate(() => {
      connections = connections.filter((c) => c.id !== id)
      return id
    }, 'revoke'),

  /** Managed integrations: ask Cognna to activate. */
  requestActivation: (integrationId: string) =>
    mutate(() => {
      requests = [
        { integrationId, requestedOn: today() },
        ...requests.filter((r) => r.integrationId !== integrationId),
      ]
      return integrationId
    }, 'request'),

  removeRequest: (integrationId: string) =>
    mutate(() => {
      requests = requests.filter((r) => r.integrationId !== integrationId)
      return integrationId
    }, 'remove'),
}
