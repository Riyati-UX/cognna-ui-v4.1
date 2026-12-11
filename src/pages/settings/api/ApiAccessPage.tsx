/**
 * Settings › API Access  (/settings/api, roles mssp + client)
 *   /settings/api            Keys        /settings/api/usage    Usage       /settings/api/activity   Activity
 *   /settings/api/emails     Key expiry email previews (14 / 3 days)
 *
 * URL flags (combine freely; keep ?role=client|mssp):
 *   ?plan=starter|advanced|business|enterprise   Starter = upsell · Business = 3 of 3 limit reached · Enterprise = MCP included
 *   ?downgraded=1          plan changed to Business with 6 active keys (banner + New key locked)
 *   ?keys=over             27 active keys on Advanced (over the key limit)
 *   ?usage=unavailable     per-key usage banner on Keys, "Usage data unavailable" on Usage
 *   ?access=denied         signed-in user is a SOC Analyst (Access denied)
 *   ?state=loading|empty|error   every request · ?delay=ms
 *   ?status=Active,Revoked (Keys filter) · ?action=Revoked (Activity filter) · ?logstatus=4xx (API logs filter)
 *   ?modal=create|create2|secret|rotate|revoke|revoke-previous|delete|edit|details|quickstart   open an overlay
 *   ?create=error ?save=error ?rotate=error ?revoke=error ?delete=error   make that action fail
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Add01Icon, ChartLineData02Icon, Key01Icon, LockPasswordIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { param } from '@/mocks/respond'
import type { ApiKey } from '@/mocks/settings/apiAccessData'
import { ActivityTable } from '@/patterns/api/ActivityTable'
import { ApiAccessHeader } from '@/patterns/api/ApiAccessHeader'
import { ApiStateCard } from '@/patterns/api/ApiStateCard'
import { ApiUpsell } from '@/patterns/api/ApiUpsell'
import { KeyDrawer, QuickStartPanel } from '@/patterns/api/KeyDrawers'
import { CreateKeyModal, DeleteKeyModal, NewKeySecretModal, RevokeKeyModal, RevokePreviousModal, RotateKeyModal } from '@/patterns/api/KeyModals'
import { KeysSummary } from '@/patterns/api/KeysSummary'
import { KeysTable, type KeyAction } from '@/patterns/api/KeysTable'
import { UsageView } from '@/patterns/api/UsageView'
import { ApiEmailsPage } from '@/patterns/api/emails/ExpiryEmail'
import { daysLeft, fmtDate } from '@/patterns/api/parts'
import { currentRole } from '@/mocks/session'
import { useSettingsCrumbs } from '../settingsCrumbs'

type TabId = 'keys' | 'usage' | 'activity'
const listParam = (n: string) => param(n)?.split(',').filter(Boolean)

export function ApiAccessPage() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [quick, setQuick] = useState(param('modal') === 'quickstart')
  const plan = api.apiAccess.currentPlan()
  const denied = param('access') === 'denied'
  const tab: TabId = pathname.endsWith('/usage') ? 'usage' : pathname.endsWith('/activity') ? 'activity' : 'keys'
  const toBilling = () => navigate(`/settings/billing/compare${search}`)

  if (pathname.endsWith('/emails')) return <ApiEmailsPage />

  return (
    <div className="flex flex-col gap-6">
      <ApiAccessHeader onQuickstart={() => setQuick(true)} />
      {plan === 'starter' ? (
        <ApiUpsell onUpgrade={toBilling} onContact={toBilling} />
      ) : denied ? (
        <ApiStateCard icon={LockPasswordIcon} title="Only Administrators can manage API access">
          You’re signed in as a SOC Analyst. Ask an Administrator in your organization to create a key for your integration.
          <br />
          Administrators: Lina Haddad · lina.haddad@northwind-sec.example, Omar Khalil · omar.khalil@northwind-sec.example
        </ApiStateCard>
      ) : (
        <>
          <Tabs<TabId>
            label="API Access"
            items={[
              { id: 'keys', label: 'Keys' },
              { id: 'usage', label: 'Usage' },
              { id: 'activity', label: 'Activity' },
            ]}
            value={tab}
            onChange={(t) => navigate(`/settings/api${t === 'keys' ? '' : `/${t}`}${search}`)}
          />
          <Routes>
            <Route index element={<KeysTab onUpgrade={toBilling} />} />
            <Route path="usage" element={<UsageTab />} />
            <Route path="activity" element={<ActivityTab />} />
            <Route path="*" element={<KeysTab onUpgrade={toBilling} />} />
          </Routes>
        </>
      )}
      {quick && <QuickStartPanel onClose={() => setQuick(false)} />}
    </div>
  )
}

type Overlay =
  | { kind: 'create'; step: 1 | 2 }
  | { kind: 'secret'; key: ApiKey; secret: string }
  | { kind: 'rotate' | 'revoke' | 'revoke-previous' | 'delete' | 'edit' | 'view'; key: ApiKey }
  | null

function KeysTab({ onUpgrade }: { onUpgrade: () => void }) {
  const toast = useToast()
  const q = useMockQuery(api.apiAccess.overview)
  const plan = api.apiAccess.currentPlan()
  const info = api.apiAccess.planInfo(plan)
  const role = currentRole()
  const [keys, setKeys] = useState<ApiKey[] | undefined>()
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [highlight, setHighlight] = useState<string | null>(null)
  useEffect(() => setKeys(q.data?.keys), [q.data])

  // Review overlays from the URL once data is in.
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    if (opened || !keys) return
    setOpened(true)
    const m = param('modal')
    const live = keys.find((k) => k.status === 'active')!
    const pick = (s: ApiKey['status'], prev?: boolean) => keys.find((k) => k.status === s && (prev === undefined || !!k.previousOf === prev))
    if (m === 'create') setOverlay({ kind: 'create', step: 1 })
    if (m === 'create2') setOverlay({ kind: 'create', step: 2 })
    if (m === 'secret') setOverlay({ kind: 'secret', key: live, secret: 'cg_live_7kQm2xR9vT4pLs8NwY3bHc6JdF5gZa2ErUu9KpWq' })
    if (m === 'rotate' || m === 'revoke' || m === 'edit') setOverlay({ kind: m, key: m === 'edit' ? (keys.find((k) => k.id === 'k4') ?? live) : (keys[0] ?? live) })
    if (m === 'revoke-previous') setOverlay({ kind: m, key: pick('expiring', true) ?? live })
    if (m === 'delete') setOverlay({ kind: m, key: pick('expired') ?? live })
    if (m === 'details') setOverlay({ kind: 'view', key: pick('revoked') ?? live })
  }, [keys, opened])

  const reload = useCallback(async (focus?: string) => {
    const d = await api.apiAccess.overview()
    setKeys(d.keys)
    if (focus) {
      setHighlight(focus)
      setTimeout(() => setHighlight(null), 2400)
    }
  }, [])

  const live = useMemo(() => keys?.filter((k) => k.status === 'active' || (k.status === 'expiring' && !k.previousOf)) ?? [], [keys])
  const liveNames = live.map((k) => k.name)
  const activeCount = keys?.filter((k) => k.status === 'active' || k.status === 'expiring').length ?? 0
  const atLimit = activeCount >= info.keyLimit
  const expiring = live.find((k) => k.status === 'expiring')
  const hiddenGroups = role === 'mssp' ? [] : ['organizations']

  const createDisabledReason = q.data?.downgraded
    ? `Business allows ${info.keyLimit} active keys. Revoke ${activeCount - info.keyLimit} to create new ones.`
    : atLimit
      ? `You’ve reached the ${info.keyLimit}-key limit on the ${info.label} plan.`
      : undefined

  const banner = (() => {
    if (q.status !== 'success') return null
    if (q.data.downgraded)
      return (
        <NotificationBanner tone="warning" title={`Your plan changed to Business on 8 Dec 2026. You have ${activeCount} active keys but Business allows ${info.keyLimit}.`}>
          Existing keys keep working. Revoke {activeCount - info.keyLimit} keys to create new ones, or upgrade.
        </NotificationBanner>
      )
    if (activeCount > info.keyLimit)
      return (
        <NotificationBanner
          tone="warning"
          title={`You have ${activeCount} active keys. The ${info.label} plan allows ${info.keyLimit}.`}
          action={
            <Button variant="secondary" onClick={onUpgrade}>
              Upgrade plan
            </Button>
          }
        >
          Existing keys keep working. Revoke {activeCount - info.keyLimit} keys you no longer use to create new ones, or upgrade.
        </NotificationBanner>
      )
    if (atLimit)
      return (
        <NotificationBanner tone="warning" title={`You’ve reached the ${info.keyLimit}-key limit on the ${info.label} plan.`}>
          Revoke a key you no longer use, or upgrade to create more.
        </NotificationBanner>
      )
    if (expiring)
      return (
        <NotificationBanner
          tone="warning"
          title={`“${expiring.name}” expires in ${daysLeft(expiring)} days (${fmtDate(expiring.expiresAt)})`}
          action={
            <button
              type="button"
              onClick={() => setOverlay({ kind: 'rotate', key: expiring })}
              className="h-10 rounded-md bg-[var(--tone-yellow-fg)] px-4 text-sm font-medium text-fg transition-[filter] hover:brightness-110"
            >
              Rotate now
            </button>
          }
        >
          Rotate before it expires so the integration doesn’t break. All Administrators were emailed at 14 days and will be again at 3 days.
        </NotificationBanner>
      )
    return null
  })()

  const onAction = (a: KeyAction, k: ApiKey) => {
    if (a === 'copy') {
      navigator.clipboard?.writeText(k.prefix).catch(() => {})
      toast({ tone: 'success', title: 'Key prefix copied', body: `${k.prefix}… identifies “${k.name}” in logs.` })
      return
    }
    setOverlay({ kind: a, key: k })
  }

  const fail = (title: string) => (e: unknown) => {
    toast({ tone: 'error', title, body: (e as Error).message })
    throw e
  }

  const noKeysAtAll = q.status === 'success' && (keys?.length ?? 0) === 0

  return (
    <div className="flex flex-col gap-5">
      <KeysSummary
        plan={plan}
        loading={q.status === 'loading'}
        quotaUsed={q.data?.quotaUsed ?? 0}
        quotaTotal={info.monthlyQuota}
        rateLimit={info.rateLimit}
        resetsOn={q.data?.resetsOn ?? '1 Mar 2027'}
        activeKeys={activeCount}
        keyLimit={info.keyLimit}
        mcp={info.mcp}
        onUpgrade={onUpgrade}
      />
      {banner}
      {q.status === 'success' && !q.data.usageAvailable && (
        <NotificationBanner tone="info" title="Per-key usage is temporarily unavailable">
          Per-key usage is temporarily unavailable while the gateway sync catches up.
        </NotificationBanner>
      )}
      {q.status === 'error' ? (
        <NotificationBanner
          tone="error"
          title="We couldn’t load your API keys"
          action={
            <Button onClick={q.refetch} size="sm">
              Retry
            </Button>
          }
        >
          The key service didn’t respond. Your existing keys still work — this only affects this page.
        </NotificationBanner>
      ) : noKeysAtAll ? (
        <ApiStateCard
          icon={Key01Icon}
          title="Connect COGNNA to your security stack"
          action={
            <Button variant="secondary" leftIcon={<Icon icon={Add01Icon} size={18} />} onClick={() => setOverlay({ kind: 'create', step: 1 })}>
              Create API key
            </Button>
          }
        >
          Create an API key to pull alerts, cases and AI case summaries into your SIEM, SOAR, ITSM or BI tools — and post comments back to cases. Works with
          Splunk, Microsoft Sentinel, ServiceNow, Jira Service Management and Power BI.
        </ApiStateCard>
      ) : (
        <KeysTable
          keys={keys}
          status={q.status === 'success' && !keys ? 'loading' : q.status}
          onRetry={q.refetch}
          onAction={onAction}
          onCreate={() => setOverlay({ kind: 'create', step: 1 })}
          createDisabledReason={createDisabledReason}
          usageUnavailable={q.status === 'success' && !q.data.usageAvailable}
          initialFilters={listParam('status') ? { status: listParam('status')! } : undefined}
          highlight={highlight}
        />
      )}

      {overlay?.kind === 'create' && (
        <CreateKeyModal
          groups={api.apiAccess.permissionGroups}
          existingNames={liveNames}
          expiresOn={api.apiAccess.expiryPreview()}
          hiddenGroups={hiddenGroups}
          initialStep={overlay.step}
          onClose={() => setOverlay(null)}
          onCreate={async (v) => {
            const r = await api.apiAccess.createKey(v).catch(fail('We couldn’t create the key'))
            await reload(r.key.id)
            setOverlay({ kind: 'secret', key: r.key, secret: r.secret })
            toast({ tone: 'success', title: `“${r.key.name}” created`, body: 'Copy the key now — it’s shown once.' })
          }}
        />
      )}
      {overlay?.kind === 'secret' && <NewKeySecretModal apiKey={overlay.key} secret={overlay.secret} onDone={() => setOverlay(null)} />}
      {overlay?.kind === 'rotate' && (
        <RotateKeyModal
          apiKey={overlay.key}
          newExpiry={api.apiAccess.expiryPreview()}
          overlapUntil={api.apiAccess.overlapPreview()}
          onClose={() => setOverlay(null)}
          onConfirm={async () => {
            const r = await api.apiAccess.rotateKey(overlay.key.id).catch(fail('We couldn’t rotate the key'))
            await reload(r.key.id)
            setOverlay({ kind: 'secret', key: r.key, secret: r.secret })
            toast({ tone: 'success', title: `“${r.key.name}” rotated`, body: `The previous key works until ${api.apiAccess.overlapPreview()}.` })
          }}
        />
      )}
      {overlay?.kind === 'revoke' && (
        <RevokeKeyModal
          apiKey={overlay.key}
          onClose={() => setOverlay(null)}
          onConfirm={async () => {
            await api.apiAccess.revokeKey(overlay.key.id).catch(fail('We couldn’t revoke the key'))
            await reload()
            setOverlay(null)
            toast({ tone: 'success', title: `“${overlay.key.name}” revoked`, body: 'It stops working within 1 minute.' })
          }}
        />
      )}
      {overlay?.kind === 'revoke-previous' && (
        <RevokePreviousModal
          apiKey={overlay.key}
          onClose={() => setOverlay(null)}
          onConfirm={async () => {
            await api.apiAccess.revokeKey(overlay.key.id).catch(fail('We couldn’t revoke the key'))
            await reload()
            setOverlay(null)
            toast({ tone: 'success', title: 'Previous key revoked', body: 'Only the new key works now.' })
          }}
        />
      )}
      {overlay?.kind === 'delete' && (
        <DeleteKeyModal
          apiKey={overlay.key}
          onClose={() => setOverlay(null)}
          onConfirm={async () => {
            await api.apiAccess.deleteKey(overlay.key.id).catch(fail('We couldn’t delete the key'))
            await reload()
            setOverlay(null)
            toast({ tone: 'success', title: `“${overlay.key.name}” deleted`, body: 'It moved to Deleted and stays in the audit log.' })
          }}
        />
      )}
      {(overlay?.kind === 'edit' || overlay?.kind === 'view') && (
        <KeyDrawer
          apiKey={overlay.key}
          groups={api.apiAccess.permissionGroups}
          existingNames={liveNames}
          hiddenGroups={hiddenGroups}
          onClose={() => setOverlay(null)}
          onSave={async (v) => {
            await api.apiAccess.updateKey(overlay.key.id, v).catch(fail('We couldn’t save your changes'))
            await reload(overlay.key.id)
            setOverlay(null)
            toast({ tone: 'success', title: 'Changes saved', body: `“${v.name}” now has ${v.permissions.join(', ')}.` })
          }}
        />
      )}
    </div>
  )
}

function UsageTab() {
  useSettingsCrumbs([{ label: 'Usage' }])
  const usage = useMockQuery(api.apiAccess.usage)
  const logs = useMockQuery(api.apiAccess.logs)
  if (usage.status === 'loading')
    return (
      <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading usage">
        <div className="grid grid-cols-5 gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex h-32 flex-col gap-3 rounded-xl border border-line bg-alpha-50 p-4">
              <span className="skeleton h-3 w-20 rounded-sm" />
              <span className="skeleton h-6 w-24 rounded-sm" />
              <span className="skeleton h-3 w-32 rounded-sm" />
            </div>
          ))}
        </div>
        <div className="skeleton h-[380px] rounded-2xl" />
      </div>
    )
  if (usage.status === 'error')
    return (
      <ApiStateCard
        icon={ChartLineData02Icon}
        title="Usage data is temporarily unavailable"
        action={
          <Button variant="secondary" onClick={usage.refetch}>
            Try again
          </Button>
        }
      >
        The gateway sync is delayed. Existing keys and API requests continue to work normally.
      </ApiStateCard>
    )
  return (
    <UsageView
      usage={usage.data}
      keys={usage.data.keys}
      logs={logs.data}
      logsStatus={logs.status}
      onRetryLogs={logs.refetch}
      logFilters={listParam('logstatus') ? { status: listParam('logstatus')! } : undefined}
    />
  )
}

function ActivityTab() {
  useSettingsCrumbs([{ label: 'Activity' }])
  const q = useMockQuery(api.apiAccess.activity)
  return <ActivityTable rows={q.data} status={q.status} onRetry={q.refetch} initialFilters={listParam('action') ? { action: listParam('action')! } : undefined} />
}
