import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { HuntHost, HuntNotification, HuntRecord, HuntSchedule, HuntSettings } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { BackIcon, BarButton, HuntActionBar, NextIcon } from '@/patterns/hunt-builder/HuntActionBar'
import { HuntConfiguration } from '@/patterns/hunt-builder/HuntConfiguration'
import { HostsTable, IncludeAll } from '@/patterns/hunt-builder/HostsTable'
import { HuntSteps, type HuntStepId } from '@/patterns/hunt-builder/HuntSteps'
import { HuntSummaryPanel, HuntSummarySkeleton } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { NotificationModal } from '@/patterns/hunt-builder/NotificationsTable'
import { RulesTable } from '@/patterns/hunt-builder/RulesTable'
import { ScheduleHuntModal } from '@/patterns/hunt-builder/ScheduleHuntModal'
import { describeSchedule } from '@/patterns/hunt-builder/schedule'
import { UnsavedChangesGuard } from '@/patterns/hunt-builder/UnsavedChangesGuard'
import { useRuleEditor } from '@/patterns/hunt-builder/useRuleEditor'
import { huntCrumbs } from './crumbs'

const steps: HuntStepId[] = ['rules', 'hosts', 'config']

/**
 * Figma: "Investigate - Hunting - Start" (1:15514) — [1] Rules (358:10544), [2] Hosts · no host (358:11364),
 * [3] Hosts · selected (358:13146), [4] Configurations · start time (358:13989), [5] settings (358:15541),
 * [5.1] CPU warning (358:16903); overlays [6] Schedule hunt modal, toasts [6.1] started, [6.2] scheduled,
 * [6.3] couldn’t start.
 */
export function StartHuntPage() {
  const [params] = useSearchParams()
  const id = params.get('hunt') ?? 'HNT-101'
  const loadHunt = useCallback(() => api.huntBuilder.hunt(id), [id])
  const hunt = useMockQuery(loadHunt)
  const hosts = useMockQuery(api.huntBuilder.hosts)
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={huntCrumbs({ label: hunt.data?.name ?? id, to: withFlags(`/investigate/hunting/${id}`) }, { label: 'Start Hunt' })} />
      {hunt.status === 'loading' && (
        <div className="flex gap-6" aria-busy>
          <HuntSummarySkeleton />
          <div className="flex flex-1 flex-col gap-6">
            <div className="skeleton h-[82px] rounded-lg" />
            <div className="skeleton h-[560px] rounded-[20px]" />
          </div>
        </div>
      )}
      {hunt.status === 'error' && (
        <StateMessage icon={Alert02Icon} tone="error" title="Couldn’t load the hunt" body={hunt.error.message} action={<Button variant="secondary" onClick={hunt.refetch}>Try again</Button>} />
      )}
      {hunt.status === 'success' && <Wizard hunt={hunt.data} hosts={hosts} />}
    </div>
  )
}

type HostsQuery = { status: 'loading' | 'error' | 'success'; data?: HuntHost[]; refetch: () => void }

function Wizard({ hunt, hosts }: { hunt: HuntRecord; hosts: HostsQuery }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const step = (steps.includes(params.get('step') as HuntStepId) ? params.get('step') : 'rules') as HuntStepId
  const go = (s: HuntStepId) => {
    const p = new URLSearchParams(params)
    p.set('step', s)
    p.delete('modal')
    setParams(p)
    window.scrollTo({ top: 0 })
  }

  const ed = useRuleEditor(hunt.rules)
  const [selected, setSelected] = useState<string[]>(hunt.hostIds)
  const [settings, setSettings] = useState<HuntSettings>(hunt.settings)
  const [schedule, setSchedule] = useState<HuntSchedule | null>(hunt.schedule)
  const [notifications, setNotifications] = useState<HuntNotification[]>(hunt.notifications)
  const [scheduleOpen, setScheduleOpen] = useState(params.get('modal') === 'schedule')
  const [notif, setNotif] = useState<HuntNotification | 'new' | null>(null)
  const [hostError, setHostError] = useState(false)
  const [cfgErrors, setCfgErrors] = useState<Partial<Record<'startAt' | 'timeout', string>>>({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  // Leaving only asks when something was changed (rules, hosts, settings, schedule or notifications).
  const dirty =
    ed.rules !== hunt.rules ||
    JSON.stringify([selected, settings, schedule, notifications]) !== JSON.stringify([hunt.hostIds, hunt.settings, hunt.schedule, hunt.notifications])
  const all = hosts.data ?? []
  const active = all.filter((h) => h.status === 'Active')
  const inactive = all.filter((h) => h.status === 'Inactive')
  const chosen = selected.filter((id) => settings.includeInactive || active.some((h) => h.id === id))

  const next = () => {
    if (step === 'rules') {
      if (!ed.rules.length) {
        toast({ tone: 'error', title: 'Add at least one rule', body: 'A hunt needs one or more rules to look for.' })
        return
      }
      go('hosts')
    } else if (step === 'hosts') {
      if (!chosen.length) {
        setHostError(true)
        return
      }
      go('config')
    }
  }

  const finish = async () => {
    const e: typeof cfgErrors = {}
    if (settings.startAt === '') e.startAt = 'Pick the date and time to start.'
    if (settings.timeoutHours !== null && (settings.timeoutHours < 1 || settings.timeoutHours > 24)) e.timeout = 'Enter 1 to 24 hours.'
    setCfgErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const text = schedule ? describeSchedule(schedule) : null
    try {
      const res = await api.huntBuilder.startHunt(hunt.id, { rules: ed.rules, hostIds: chosen, settings, schedule, notifications }, text)
      setDone(true)
      if (schedule) {
        toast({
          tone: 'success',
          title: 'Hunt scheduled',
          body: `${text}.`,
          action: { label: 'Scheduled Hunting', onClick: () => navigate(withFlags(`/investigate/scheduled-hunts?date=${schedule.startDate}`, ['state', 'hunt', 'step', 'modal'])) },
        })
        setTimeout(() => navigate(withFlags(`/investigate/hunting/new/review?hunt=${res.id}`)), 0)
      } else {
        toast({
          tone: 'success',
          title: 'Hunt started',
          body: `“${hunt.name}” is running on ${res.hosts} host${res.hosts === 1 ? '' : 's'}. Follow it in Hunt results.`,
          action: { label: 'Hunt results', onClick: () => navigate(withFlags(`/investigate/hunt-results?hunt=${res.id}`)) },
        })
        setTimeout(() => navigate(withFlags(`/investigate/hunting/new/run?hunt=${res.id}`)), 0)
      }
    } catch {
      toast({ tone: 'error', title: 'Couldn’t start the hunt', body: 'Something went wrong. Your settings are kept — try again.' })
      setBusy(false)
    }
  }

  const addHost = () =>
    toast({
      tone: 'info',
      title: 'Hosts come from Assets Management',
      body: 'Install the sensor on a device and it shows up here as a host.',
      action: { label: 'Open Assets', onClick: () => navigate(withFlags('/discover/assets')) },
    })

  return (
    <>
      <div className="flex items-start gap-6">
        <HuntSummaryPanel key={step} hunt={hunt} rules={ed.rules} open={step === 'rules' ? 'name' : 'description'} />
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <HuntSteps current={step} onStep={go} />
          {step === 'rules' && <RulesTable rules={ed.rules} onAdd={ed.onAdd} onEdit={ed.onEdit} onDelete={ed.onDelete} huntName={hunt.name} highlight={ed.highlight} />}
          {step === 'hosts' && (
            <div className="animate-fade flex flex-col gap-6">
              {hostError && !chosen.length && (
                <NotificationBanner tone="error" title="Select at least one host">
                  Pick the hosts this hunt runs on, or turn on Include all.
                </NotificationBanner>
              )}
              {hosts.status === 'success' && all.length === 0 ? (
                <HostsTable title="Selected Hosts" hosts={[]} selected={[]} onChange={() => {}} onAddHost={addHost} />
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <IncludeAll count={active.length} checked={active.length > 0 && active.every((h) => selected.includes(h.id))} onChange={(on) => setSelected(on ? [...new Set([...selected, ...active.map((h) => h.id)])] : selected.filter((id) => !active.some((h) => h.id === id)))} />
                    <HostsTable title="Active Hosts" hosts={hosts.status === 'success' ? active : undefined} status={hosts.status} onRetry={hosts.refetch} selected={selected} onChange={setSelected} />
                  </div>
                  <div className="flex items-center gap-4 rounded-lg border border-line bg-card px-6 py-3">
                    <label className="flex flex-1 cursor-pointer items-center justify-center gap-3 text-base font-medium">
                      <input type="checkbox" className="peer sr-only" checked={settings.includeInactive} onChange={(e) => setSettings({ ...settings, includeInactive: e.target.checked })} />
                      <Checkbox checked={settings.includeInactive} className="peer-focus-visible:outline-2 peer-focus-visible:outline-line-focus" />
                      Include In-active hosts
                    </label>
                    <label className="flex items-center gap-2 text-sm text-fg-muted">
                      Keep hunt for
                      <input
                        type="number"
                        min={1}
                        max={72}
                        disabled={!settings.includeInactive}
                        value={settings.keepHours}
                        onChange={(e) => setSettings({ ...settings, keepHours: Number(e.target.value) })}
                        className="h-8 w-16 rounded-[var(--input-radius)] border border-line-control bg-inset px-2 text-sm text-fg outline-none focus:border-line-focus disabled:opacity-50"
                      />
                      Hour
                    </label>
                  </div>
                  {settings.includeInactive && (
                    <div className="animate-fade flex flex-col gap-2">
                      <IncludeAll count={inactive.length} checked={inactive.length > 0 && inactive.every((h) => selected.includes(h.id))} onChange={(on) => setSelected(on ? [...new Set([...selected, ...inactive.map((h) => h.id)])] : selected.filter((id) => !inactive.some((h) => h.id === id)))} />
                      <HostsTable title="In-active Hosts" hosts={hosts.status === 'success' ? inactive : undefined} status={hosts.status} onRetry={hosts.refetch} selected={selected} onChange={setSelected} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          {step === 'config' && (
            <div className="animate-fade">
              <HuntConfiguration
                settings={settings}
                onSettings={setSettings}
                errors={cfgErrors}
                schedule={schedule}
                onEditSchedule={() => setScheduleOpen(true)}
                onClearSchedule={() => {
                  setSchedule(null)
                  toast({ tone: 'info', title: 'Schedule cleared', body: 'The hunt runs once when you finish.' })
                }}
                notifications={notifications}
                onAddNotification={() => setNotif('new')}
                onEditNotification={(n) => setNotif(n)}
                onDeleteNotification={(n) => {
                  setNotifications((xs) => xs.filter((x) => x.id !== n.id))
                  toast({ tone: 'success', title: 'Notification removed', action: { label: 'Undo', onClick: () => setNotifications((xs) => [...xs, n].sort((a, b) => a.id.localeCompare(b.id))) } })
                }}
              />
            </div>
          )}
        </div>
      </div>
      <HuntActionBar onCancel={() => navigate(withFlags(`/investigate/hunting/${hunt.id}`))}>
        {step === 'rules' ? (
          <BarButton onClick={() => navigate(withFlags(`/investigate/hunting/${hunt.id}`))}>Edit</BarButton>
        ) : (
          <BarButton leftIcon={BackIcon} onClick={() => go(step === 'config' ? 'hosts' : 'rules')} disabled={busy}>
            Back
          </BarButton>
        )}
        {step === 'config' ? (
          <BarButton variant="primary" onClick={finish} loading={busy}>
            {busy ? 'Starting…' : 'Finish'}
          </BarButton>
        ) : (
          <BarButton variant="primary" rightIcon={NextIcon} onClick={next}>
            Next
          </BarButton>
        )}
      </HuntActionBar>
      {ed.modals}
      {scheduleOpen && (
        <ScheduleHuntModal
          initial={schedule}
          onClose={() => setScheduleOpen(false)}
          onSave={async (s) => {
            setSchedule(s)
            setScheduleOpen(false)
          }}
        />
      )}
      {notif && (
        <NotificationModal
          initial={notif === 'new' ? null : notif}
          onClose={() => setNotif(null)}
          onSave={(n) => {
            if (notif === 'new') setNotifications((xs) => [...xs, { ...n, id: String(xs.length + 1).padStart(2, '0') }])
            else setNotifications((xs) => xs.map((x) => (x.id === notif.id ? { ...x, ...n } : x)))
            setNotif(null)
            toast({ tone: 'success', title: notif === 'new' ? 'Notification added' : 'Notification updated' })
          }}
        />
      )}
      <UnsavedChangesGuard when={dirty && !done && !busy} body="The hunt hasn’t started. If you leave now, your rule, host and setting changes are lost." />
    </>
  )
}
