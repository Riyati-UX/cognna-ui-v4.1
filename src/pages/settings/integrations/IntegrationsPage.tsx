/**
 * Settings › Integrations (Figma page 1:15483, section 129:22674). Mounted at settings/integrations/*.
 *
 * Routes
 *   /settings/integrations          Integrations list (tabs: Integrations · Connected apps · Requested apps)
 *   /settings/integrations/emails   Email + in-app notification previews (137:12758–137:13180)
 *
 * URL flags (combine with ?role=client|mssp)
 *   ?tab=catalog|connected|requested   open a tab                      (134:4475 · 134:6135 · 134:8044)
 *   ?cat=Security|Cloud Logs|Others    category chip on the Integrations tab
 *   ?q=Sentinel                        prefilled search → No results    (134:12242)
 *   ?expand=<integration id>           expand a Connected app            (134:7008), e.g. aws-waf-logs
 *   ?filter=Warning                    expanded connections filtered by status (202:39745)
 *   ?state=loading|empty|error         every list (empty: 134:12714 Connected empty · 134:13179 Requested empty)
 *   ?delay=1500                        slower network
 *   ?connect=error  ?save=error  ?revoke=error  ?request=error  ?remove=error   make that write fail
 * Roles: client → Connect opens the activation request modal (Self-Service ones continue to the panel, others
 *   send a request); mssp / super → Connect opens the Connect panel directly (Figma flow labels 136:12984 / 136:12987).
 * Flows: Connect → activation modal (136:12805) → Self-Service: Connect panel (136:11509, validation 136:11865,
 *   submitting 136:12209) → toast "Integration connected" (134:8587). Managed: → toast "Activation request sent" (134:9458).
 *   Edit connection (136:12553) · Revoke (136:12910 → 134:10057) · Remove request (136:12980 → 134:11144).
 */
import { useCallback, useMemo, useState } from 'react'
import { Route, Routes, useSearchParams } from 'react-router-dom'
import {
  Alert02Icon,
  Cancel01Icon,
  InboxIcon,
  PlugSocketIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import { Pagination } from '@/components/blocks/Pagination'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type {
  Connection,
  ConnectedApp,
  ConnectionInput,
  Integration,
  IntegrationCategory,
  RequestedApp,
} from '@/mocks/settings/integrations'
import { ConnectionsTable } from '@/patterns/integrations/ConnectionsTable'
import { ConnectPanel } from '@/patterns/integrations/ConnectPanel'
import {
  ActivationRequestModal,
  RemoveRequestModal,
  RevokeConnectionModal,
} from '@/patterns/integrations/IntegrationDialogs'
import { IntegrationItem, IntegrationItemSkeleton } from '@/patterns/integrations/IntegrationItem'
import { IntegrationEmails } from '@/patterns/integrations/emails'
import { useSettingsCrumbs } from '../settingsCrumbs'

export function IntegrationsPage() {
  return (
    <Routes>
      <Route index element={<IntegrationsList />} />
      <Route path="emails" element={<EmailsRoute />} />
      <Route path="*" element={<IntegrationsList />} />
    </Routes>
  )
}

function EmailsRoute() {
  useSettingsCrumbs([{ label: 'Emails' }])
  return <IntegrationEmails />
}

type TabId = 'catalog' | 'connected' | 'requested'
const categories: ('All' | IntegrationCategory)[] = ['All', 'Security', 'Cloud Logs', 'Others']

const getCatalog = () => api.integrations.getCatalog()
const getConnected = () => api.integrations.getConnected()
const getRequested = () => api.integrations.getRequested()

type Dialog =
  | { kind: 'activate'; integration: Integration }
  | { kind: 'connect'; integration: Integration }
  | { kind: 'edit'; integration: Integration; connection: Connection }
  | { kind: 'revoke'; integration: Integration; connection: Connection; fromEdit?: boolean }
  | { kind: 'remove'; integration: Integration }
  | null

function IntegrationsList() {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  /** Client requests integrations (activation modal); MSSP / Super User connect them directly. */
  const role = currentRole()
  const tabParam = params.get('tab')
  const tab: TabId = tabParam === 'connected' || tabParam === 'requested' ? tabParam : 'catalog'
  const catParam = params.get('cat') as IntegrationCategory | null
  const [cat, setCatRaw] = useState<'All' | IntegrationCategory>(
    catParam && categories.includes(catParam) ? catParam : 'All',
  )
  const [query, setQueryRaw] = useState(params.get('q') ?? '')
  const [page, setPage] = useState(1)
  const setQuery = (v: string) => {
    setQueryRaw(v)
    setPage(1)
  }
  const setCat = (v: 'All' | IntegrationCategory) => {
    setCatRaw(v)
    setPage(1)
  }
  const [pageSize, setPageSize] = useState(8)
  const [expanded, setExpanded] = useState<string | null>(params.get('expand'))
  const [highlight, setHighlight] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)

  const catalogQ = useMockQuery(getCatalog)
  const connectedQ = useMockQuery(getConnected)
  const requestedQ = useMockQuery(getRequested)
  // Fresh copies after a write (no skeleton flash).
  const [connectedLive, setConnectedLive] = useState<ConnectedApp[] | null>(null)
  const [requestedLive, setRequestedLive] = useState<RequestedApp[] | null>(null)
  const connected = connectedLive ?? connectedQ.data
  const requested = requestedLive ?? requestedQ.data
  const reloadConnected = () => api.integrations.getConnected().then(setConnectedLive, () => {})
  const reloadRequested = () => api.integrations.getRequested().then(setRequestedLive, () => {})

  const setTab = (t: TabId) => {
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (t === 'catalog') n.delete('tab')
        else n.set('tab', t)
        return n
      },
      { replace: true },
    )
    setPage(1)
  }

  const q = query.trim().toLowerCase()
  const match = useCallback(
    (it: Integration) =>
      !q || `${it.name} ${it.vendor.name} ${it.description}`.toLowerCase().includes(q),
    [q],
  )

  const current = tab === 'catalog' ? catalogQ : tab === 'connected' ? connectedQ : requestedQ
  const allRows = useMemo(() => {
    if (tab === 'catalog')
      return (catalogQ.data ?? []).filter((it) => cat === 'All' || it.category === cat)
    if (tab === 'connected') return connected ?? []
    return requested ?? []
  }, [tab, catalogQ.data, connected, requested, cat])
  const rows = useMemo(
    () => allRows.filter((r) => match('integration' in r ? r.integration : r)),
    [allRows, match],
  ) as (Integration | ConnectedApp | RequestedApp)[]

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const pageNow = Math.min(page, pages)
  const visible = rows.slice((pageNow - 1) * pageSize, pageNow * pageSize)
  const loaded = current.status === 'success'
  const noResults = loaded && q !== '' && allRows.length > 0 && rows.length === 0

  /* ---- actions ---- */
  const onConnect = async (integration: Integration, input: ConnectionInput) => {
    const c = await api.integrations.connect(integration.id, input)
    setDialog(null)
    await reloadConnected()
    setTab('connected')
    setQuery('')
    setExpanded(integration.id)
    setHighlight(c.id)
    toast({
      tone: 'success',
      title: 'Integration connected',
      body: `${integration.name} is connected. Data will appear within a few minutes.`,
    })
  }
  const onSave = async (connection: Connection, input: ConnectionInput) => {
    await api.integrations.updateConnection(connection.id, input)
    setDialog(null)
    await reloadConnected()
    setHighlight(connection.id)
    toast({
      tone: 'success',
      title: 'Changes saved',
      body: `${input.name || connection.name} is updated.`,
    })
  }
  const onRevoke = async (integration: Integration, connection: Connection) => {
    await api.integrations.revokeConnection(connection.id)
    setDialog(null)
    await reloadConnected()
    toast({
      tone: 'success',
      title: 'Connection revoked',
      body: `${connection.name} no longer sends data from ${integration.name}.`,
    })
  }
  const onActivate = async (integration: Integration) => {
    if (integration.selfService) {
      setDialog({ kind: 'connect', integration })
      return
    }
    await api.integrations.requestActivation(integration.id)
    setDialog(null)
    await reloadRequested()
    setTab('requested')
    setQuery('')
    toast({
      tone: 'success',
      title: 'Activation request sent',
      body: 'Our team will review your request and get back to you shortly.',
    })
  }
  const onRemove = async (integration: Integration) => {
    await api.integrations.removeRequest(integration.id)
    setDialog(null)
    await reloadRequested()
    toast({
      tone: 'success',
      title: 'Request removed',
      body: `The activation request for ${integration.name} was removed.`,
    })
  }

  const tabs = [
    {
      id: 'catalog' as const,
      label: `Integrations${catalogQ.data ? ` (${catalogQ.data.length})` : ''}`,
    },
    {
      id: 'connected' as const,
      label: `Connected apps${connected?.length ? ` (${connected.length})` : ''}`,
    },
    {
      id: 'requested' as const,
      label: `Requested apps${requested?.length ? ` (${requested.length})` : ''}`,
    },
  ]

  return (
    <section
      aria-labelledby="int-title"
      className="animate-enter overflow-hidden rounded-[20px] border border-line-brand bg-alpha-50"
    >
      <header className="flex items-start gap-6 px-6 pt-6 pb-2">
        <div className="flex flex-1 flex-col gap-2">
          <h1 id="int-title" className="text-xl font-medium">
            Integrations list
          </h1>
          <p className="text-sm text-fg-secondary">
            Connect your security tools and cloud logs to Cognna, and track the apps you’ve
            requested.
          </p>
        </div>
        <SearchBox
          value={query}
          onChange={setQuery}
          results={loaded && q ? rows.length : null}
          disabled={!loaded}
        />
      </header>

      <Tabs
        items={tabs}
        value={tab}
        onChange={setTab}
        variant="line"
        label="Integrations"
        className="mt-4 px-2 [&>button]:h-14 [&>button]:px-6"
      />

      {tab === 'catalog' && (
        <div role="group" aria-label="Category" className="flex gap-2 px-6 pt-4 pb-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              disabled={!loaded}
              className={cn(
                'h-10 rounded-md border px-4 text-xs font-medium transition-colors disabled:opacity-50',
                cat === c
                  ? 'border-primary bg-primary text-fg'
                  : 'border-line-brand bg-alpha-50 text-fg hover:bg-control-hover',
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {current.status === 'loading' && (
        <ul aria-busy="true" aria-label="Loading integrations">
          {Array.from({ length: 6 }, (_, i) => (
            <IntegrationItemSkeleton key={i} i={i} />
          ))}
        </ul>
      )}

      {current.status === 'error' && (
        <StateMessage
          icon={Alert02Icon}
          tone="error"
          title="We couldn’t load integrations"
          body={current.error.message}
          action={
            <Button variant="secondary" onClick={current.refetch}>
              Try again
            </Button>
          }
        />
      )}

      {loaded && allRows.length === 0 && (
        <EmptyTab tab={tab} cat={cat} onBrowse={() => setTab('catalog')} />
      )}

      {noResults && (
        <StateMessage
          icon={Search01Icon}
          title={`No integrations match “${query.trim()}”`}
          body="Check the spelling or try another name."
          action={
            <Button
              variant="secondary"
              leftIcon={<Icon icon={Cancel01Icon} size={16} />}
              onClick={() => setQuery('')}
            >
              Clear search
            </Button>
          }
        />
      )}

      {loaded && visible.length > 0 && (
        <ul className="mt-2 border-t border-[var(--table-border)]">
          {visible.map((r, i) => {
            if (tab === 'catalog') {
              const it = r as Integration
              return (
                <IntegrationItem
                  key={it.id}
                  index={i}
                  variant="catalog"
                  integration={it}
                  onConnect={() =>
                    setDialog({ kind: role === 'client' ? 'activate' : 'connect', integration: it })
                  }
                />
              )
            }
            if (tab === 'connected') {
              const app = r as ConnectedApp
              const it = app.integration
              return (
                <IntegrationItem
                  key={it.id}
                  index={i}
                  variant="connected"
                  integration={it}
                  count={app.connections.length}
                  expanded={expanded === it.id}
                  onToggle={() => setExpanded((e) => (e === it.id ? null : it.id))}
                  onNewConnection={() => setDialog({ kind: 'connect', integration: it })}
                >
                  <ConnectionsTable
                    rows={app.connections}
                    highlight={highlight}
                    initialFilters={
                      params.get('filter') ? { status: [params.get('filter')!] } : undefined
                    }
                    onEdit={(connection) =>
                      setDialog({ kind: 'edit', integration: it, connection })
                    }
                    onRevoke={(connection) =>
                      setDialog({ kind: 'revoke', integration: it, connection })
                    }
                  />
                </IntegrationItem>
              )
            }
            const req = r as RequestedApp
            return (
              <IntegrationItem
                key={req.integration.id}
                index={i}
                variant="requested"
                integration={req.integration}
                requestedOn={req.requestedOn}
                onRemove={() => setDialog({ kind: 'remove', integration: req.integration })}
              />
            )
          })}
        </ul>
      )}

      {loaded && rows.length > 0 && (
        <Pagination
          bare
          page={pageNow}
          pageSize={pageSize}
          total={rows.length}
          onPage={setPage}
          onPageSize={(s) => {
            setPageSize(s)
            setPage(1)
          }}
        />
      )}

      {dialog?.kind === 'activate' && (
        <ActivationRequestModal
          integration={dialog.integration}
          onClose={() => setDialog(null)}
          onConfirm={() => onActivate(dialog.integration)}
        />
      )}
      {dialog?.kind === 'connect' && (
        <ConnectPanel
          integration={dialog.integration}
          onClose={() => setDialog(null)}
          onSubmit={(input) => onConnect(dialog.integration, input)}
        />
      )}
      {dialog?.kind === 'edit' && (
        <ConnectPanel
          key={dialog.connection.id}
          integration={dialog.integration}
          connection={dialog.connection}
          onClose={() => setDialog(null)}
          onSubmit={(input) => onSave(dialog.connection, input)}
          onRevoke={() =>
            setDialog({
              kind: 'revoke',
              integration: dialog.integration,
              connection: dialog.connection,
              fromEdit: true,
            })
          }
        />
      )}
      {dialog?.kind === 'revoke' && (
        <RevokeConnectionModal
          name={dialog.connection.name}
          onClose={() =>
            setDialog(
              dialog.fromEdit
                ? { kind: 'edit', integration: dialog.integration, connection: dialog.connection }
                : null,
            )
          }
          onConfirm={() => onRevoke(dialog.integration, dialog.connection)}
        />
      )}
      {dialog?.kind === 'remove' && (
        <RemoveRequestModal
          name={dialog.integration.name}
          onClose={() => setDialog(null)}
          onConfirm={() => onRemove(dialog.integration)}
        />
      )}
    </section>
  )
}

/** Header search: shows the result count, turns red with "0 results". */
function SearchBox({
  value,
  onChange,
  results,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  results: number | null
  disabled?: boolean
}) {
  const none = results === 0
  return (
    <label
      className={cn(
        'flex h-10 w-80 shrink-0 items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-3 text-fg-muted transition-colors focus-within:border-line-focus',
        none ? 'border-error-solid' : 'border-line-control',
      )}
    >
      <Icon icon={Search01Icon} size={18} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search integrations…"
        aria-label="Search integrations"
        disabled={disabled}
        className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
      />
      {results !== null && (
        <span
          className={cn('text-xs whitespace-nowrap', none ? 'text-error' : 'text-fg-muted')}
          aria-live="polite"
        >
          {results} result{results === 1 ? '' : 's'}
        </span>
      )}
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="text-fg-muted hover:text-fg"
        >
          <Icon icon={Cancel01Icon} size={16} />
        </button>
      )}
    </label>
  )
}

function EmptyTab({ tab, cat, onBrowse }: { tab: TabId; cat: string; onBrowse: () => void }) {
  if (tab === 'catalog')
    return (
      <StateMessage
        icon={InboxIcon}
        title={cat === 'All' ? 'No integrations available' : `No ${cat} integrations yet`}
        body="New integrations are added regularly. Contact your account manager if you need a specific source."
      />
    )
  return (
    <StateMessage
      icon={PlugSocketIcon}
      title={tab === 'connected' ? 'No connected apps yet' : 'No requested apps'}
      body={
        tab === 'connected'
          ? 'Connect an integration to start receiving its logs and alerts.'
          : 'Integrations you ask Cognna to activate show up here until they’re connected.'
      }
      action={<Button onClick={onBrowse}>Browse integrations</Button>}
    />
  )
}
