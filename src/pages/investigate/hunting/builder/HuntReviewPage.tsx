import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { HuntHost, HuntRecord, HuntSchedule, Repeat } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { currentRole } from '@/mocks/session'
import { BarButton, HuntActionBar } from '@/patterns/hunt-builder/HuntActionBar'
import { ScheduleRow } from '@/patterns/hunt-builder/HuntConfiguration'
import { HuntScheduledModal } from '@/patterns/hunt-builder/HuntResults'
import { HuntSummaryPanel, HuntSummarySkeleton } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { HostsTable, IncludeAll } from '@/patterns/hunt-builder/HostsTable'
import { NotificationsTable } from '@/patterns/hunt-builder/NotificationsTable'
import { RulesTable } from '@/patterns/hunt-builder/RulesTable'
import { emptySchedule, ScheduleHuntModal } from '@/patterns/hunt-builder/ScheduleHuntModal'
import { describeSchedule } from '@/patterns/hunt-builder/schedule'
import { huntCrumbs } from './crumbs'

/**
 * Figma: "Investigate - Hunting - Schedule Hunt" (1:15515) — Hunt now review [1] scheduled (358:20205) /
 * [2] not scheduled yet (358:22066); Schedule Hunt modal [3] Never … [3.5] Custom, [3.6] validation,
 * [3.7] submitting, [3.8] scheduled; schedule row summaries [4]–[4.2] (Daily / Weekly / Monthly, × clears).
 */
export function HuntReviewPage() {
  const [params] = useSearchParams()
  const id = params.get('hunt') ?? 'HNT-101'
  const load = useCallback(() => api.huntBuilder.hunt(id), [id])
  const q = useMockQuery(load)
  const hosts = useMockQuery(api.huntBuilder.hosts)
  return (
    <div className="flex flex-col gap-[30px]">
      <div className="flex flex-col gap-4">
        <Breadcrumb items={huntCrumbs({ label: q.data?.name ?? id, to: withFlags(`/investigate/hunting/${id}`) }, { label: 'Hunt now' })} />
        <h1 className="text-2xl font-medium">Hunt now</h1>
      </div>
      {q.status === 'loading' && (
        <div className="flex gap-6" aria-busy>
          <HuntSummarySkeleton />
          <div className="skeleton h-[658px] flex-1 rounded-[20px]" />
        </div>
      )}
      {q.status === 'error' && <StateMessage icon={Alert02Icon} tone="error" title="Couldn’t load the hunt" body={q.error.message} action={<Button variant="secondary" onClick={q.refetch}>Try again</Button>} />}
      {q.status === 'success' && <Review hunt={q.data} hosts={hosts.data} hostsStatus={hosts.status} onRetryHosts={hosts.refetch} />}
    </div>
  )
}

function Review({ hunt, hosts = [], hostsStatus, onRetryHosts }: { hunt: HuntRecord; hosts?: HuntHost[]; hostsStatus: 'loading' | 'error' | 'success'; onRetryHosts: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [schedule, setSchedule] = useState<HuntSchedule | null>(params.get('scheduled') === '0' ? null : hunt.schedule)
  const repeat = params.get('repeat') as Repeat | null
  const [modal, setModal] = useState(params.get('modal') === 'schedule')
  const [done, setDone] = useState<HuntSchedule | null>(null)
  const [starting, setStarting] = useState(false)
  const active = hosts.filter((h) => h.status === 'Active')
  const inactive = hosts.filter((h) => h.status === 'Inactive')
  const selected = hunt.hostIds
  const edit = () => navigate(withFlags(`/investigate/hunting/new/start?hunt=${hunt.id}&step=config`))

  const save = async (s: HuntSchedule | null) => {
    await api.huntBuilder.scheduleHunt(hunt.id, s, s ? describeSchedule(s) : null)
    setSchedule(s)
  }

  const startNow = async () => {
    setStarting(true)
    try {
      const res = await api.huntBuilder.startHunt(hunt.id, { rules: hunt.rules, hostIds: hunt.hostIds, settings: hunt.settings, schedule: null, notifications: hunt.notifications }, null)
      toast({ tone: 'success', title: 'Hunt started', body: `“${hunt.name}” is running on ${res.hosts} hosts. Follow it in Hunt results.` })
      navigate(withFlags(`/investigate/hunting/new/run?hunt=${res.id}`))
    } catch {
      toast({ tone: 'error', title: 'Couldn’t start the hunt', body: 'Something went wrong. Your settings are kept — try again.' })
      setStarting(false)
      setDone(null)
    }
  }

  return (
    <>
      <div className="flex items-start gap-6">
        <HuntSummaryPanel hunt={hunt} rules={hunt.rules} open="rules" />
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <RulesTable rules={hunt.rules} readOnly huntName={hunt.name} />
          <div className="flex flex-col gap-2">
            <IncludeAll count={active.length} checked={active.length > 0 && active.every((h) => selected.includes(h.id))} onChange={() => {}} disabled />
            <HostsTable title="Active Hosts" hosts={hostsStatus === 'success' ? active : undefined} status={hostsStatus} onRetry={onRetryHosts} selected={selected} onChange={() => {}} readOnly />
          </div>
          <div className="flex items-center gap-4 rounded-lg border border-line bg-card px-6 py-3">
            <span className="flex flex-1 items-center gap-3 text-base font-medium">
              <Checkbox checked={hunt.settings.includeInactive} />
              Include In-active hosts
            </span>
            <span className="text-sm text-fg-muted">
              Keep hunt for <span className="text-fg">{String(hunt.settings.keepHours).padStart(2, '0')}</span> Hour
            </span>
          </div>
          <HostsTable title="In-active Hosts" hosts={hostsStatus === 'success' ? inactive : undefined} status={hostsStatus} onRetry={onRetryHosts} selected={selected} onChange={() => {}} readOnly />
          <ScheduleRow
            schedule={schedule}
            onEdit={() => setModal(true)}
            onClear={async () => {
              const prev = schedule
              setSchedule(null)
              try {
                await save(null)
                toast({ tone: 'success', title: 'Schedule cleared', body: `“${hunt.name}” no longer runs on a schedule.` })
              } catch {
                setSchedule(prev)
                toast({ tone: 'error', title: 'Couldn’t clear the schedule', body: 'Something went wrong. Try again.' })
              }
            }}
          />
          <NotificationsTable rows={hunt.notifications} readOnly />
        </div>
      </div>
      <HuntActionBar onCancel={() => navigate(withFlags(`/investigate/hunting/${hunt.id}`))}>
        {currentRole() !== 'client' && <BarButton onClick={() => navigate(withFlags(`/investigate/hunting/new/publish?hunt=${hunt.id}`, ['state', 'modal', 'repeat', 'scheduled']))}>Publish</BarButton>}
        <BarButton variant="primary" onClick={edit}>
          Edit
        </BarButton>
      </HuntActionBar>
      {modal && (
        <ScheduleHuntModal
          initial={schedule ?? (repeat ? emptySchedule(repeat) : null)}
          onClose={() => setModal(false)}
          onSave={async (s) => {
            await save(s)
            setModal(false)
            setDone(s)
            toast({ tone: 'success', title: 'Hunt scheduled', body: `${describeSchedule(s)}.` })
          }}
        />
      )}
      {done && !starting && <HuntScheduledModal summary={describeSchedule(done)} onClose={() => setDone(null)} onStartNow={startNow} />}
    </>
  )
}
