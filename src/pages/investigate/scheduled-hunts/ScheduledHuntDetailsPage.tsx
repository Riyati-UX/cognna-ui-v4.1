import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { ScheduledHunt } from '@/mocks/investigate/hunting'
import type { HuntHost, HuntRule } from '@/mocks/investigate/huntingData'
import { AddRuleModal, type AddRuleResult } from '@/patterns/hunting/AddRuleModal'
import { BackIcon, BarButton, HuntActionBar, NextIcon } from '@/patterns/hunt-builder/HuntActionBar'
import { HuntConfiguration } from '@/patterns/hunting/HuntConfiguration'
import { ConfirmDialog, useAction } from '@/patterns/hunting/HuntDialogs'
import { HuntSteps } from '@/patterns/hunt-builder/HuntSteps'
import { HuntSummaryPanel, HuntSummarySkeleton, summaryOfListed } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { AddHostModal, HostsTable } from '@/patterns/hunting/HostsTable'
import { RulesTable } from '@/patterns/hunt-builder/RulesTable'
import { ScheduleHuntModal } from '@/patterns/hunting/ScheduleHuntModal'

type HuntStep = 'rules' | 'hosts' | 'configurations'
type Draft = Pick<ScheduledHunt, 'rules' | 'hosts' | 'config' | 'notifications' | 'repeat'>
let ruleSeq = 9000

/**
 * Figma: View scheduled hunt ("Hunt now") — Rules "[2]" (356:11234), "[2.1] View only" (356:12298),
 * "[2.2] Rules empty" (356:13147), Hosts "[3]" (356:14449) / "[3.1] empty" (356:15193),
 * Configurations "[4]" (356:16943) / "[4.1] No notifications" (356:18151), overlays [6]–[6.7].
 * Steps are URLs: /investigate/scheduled-hunts/:id[/hosts|/configurations].
 *
 * Review flags:
 *   ?access=view                    view-only user ([2.1]): same steps, no add / edit / remove
 *   ?state=loading|error            whole page
 *   ?save=error                     Save changes fails · ?hunt=error  Hunt now fails
 *   id 04 has no rules, hosts or notifications ([2.2] / [3.1] / [4.1])
 */
export function ScheduledHuntDetailsPage() {
  const { id = '', step: stepParam } = useParams()
  const step: HuntStep = stepParam === 'hosts' || stepParam === 'configurations' ? stepParam : 'rules'
  const mod = moduleById('investigate')
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const readOnly = params.get('access') === 'view'

  const q = useMockQuery(useCallback(() => api.hunting.getScheduled(id), [id]))
  const huntQ = useMockQuery(useCallback(() => api.hunting.getScheduledHunt(id), [id]))
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saved, setSaved] = useState<string>('')
  const [ruleModal, setRuleModal] = useState<{ edit?: HuntRule } | null>(null)
  const [removeRule, setRemoveRule] = useState<HuntRule | null>(null)
  const [addHost, setAddHost] = useState(false)
  const [removeHost, setRemoveHost] = useState<HuntHost | null>(null)
  const [confirmSave, setConfirmSave] = useState(false)
  const [schedule, setSchedule] = useState(false)
  const saveAct = useAction()
  const huntAct = useAction()
  const leaving = useRef(false)

  useEffect(() => {
    if (q.status !== 'success') return
    const { rules, hosts, config, notifications, repeat } = q.data
    const d = { rules, hosts, config, notifications, repeat }
    setDraft(d)
    setSaved(JSON.stringify(d))
  }, [q.status, q.data])

  const dirty = !!draft && JSON.stringify(draft) !== saved
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && !nextLocation.pathname.startsWith(`/investigate/scheduled-hunts/${id}`) && currentLocation.pathname !== nextLocation.pathname)
  const go = (s: HuntStep) => navigate(withFlags(`/investigate/scheduled-hunts/${id}${s === 'rules' ? '' : `/${s}`}`, ['state']), { replace: true })
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d))

  const submitRule = (r: AddRuleResult) => {
    if (!draft) return
    if (r.kind === 'manual' && ruleModal?.edit) {
      const e = ruleModal.edit
      patch({ rules: draft.rules.map((x) => (x.id === e.id ? { ...x, ...r.rule } : x)) })
    } else {
      const added: HuntRule[] =
        r.kind === 'manual'
          ? [{ id: `RL-${ruleSeq++}`, ...r.rule }]
          : Array.from({ length: r.count }, (_, i) => ({ id: `RL-${ruleSeq++}`, type: 'Domain' as const, value: `imported-${ruleSeq}-${i}.example`, severity: 'medium' as const }))
      patch({ rules: [...added, ...draft.rules] })
      toast({ tone: 'success', title: 'Rules added', body: `${added.length} rule${added.length === 1 ? ' was' : 's were'} added. Save to keep them.` })
    }
    setRuleModal(null)
  }

  const save = async () => {
    if (!draft) return
    const ok = await saveAct.run(() => api.hunting.saveScheduled(id, draft))
    if (!ok) return
    setSaved(JSON.stringify(draft))
    setConfirmSave(false)
    toast({ tone: 'success', title: 'Changes saved', body: 'The next scheduled run uses your updated hunt.' })
  }

  const huntNow = async () => {
    if (draft && !draft.hosts.length) {
      toast({ tone: 'error', title: 'Add a host first', body: 'A hunt needs at least one host to run on.' })
      return go('hosts')
    }
    const huntId = await huntAct.run(async () => {
      if (dirty && draft) await api.hunting.saveScheduled(id, draft)
      return api.hunting.huntNow(id)
    })
    if (huntId === undefined) return toast({ tone: 'error', title: 'Couldn’t start the hunt', body: 'Try again in a moment.' })
    leaving.current = true
    toast({ tone: 'success', title: 'Hunt started', body: 'Results will appear in Hunt Results as hosts report back.' })
    navigate(withFlags(`/investigate/hunt-results?hunt=${huntId}`, ['state', 'access']))
  }

  const crumbs = [
    { label: 'Home', to: withFlags('/') },
    { label: mod.label, to: withFlags(mod.to) },
    { label: 'Scheduled Hunting', to: withFlags('/investigate/scheduled-hunts', ['state', 'access']) },
    { label: q.data?.title ?? 'Details' },
  ]
  const back = () => navigate(withFlags('/investigate/scheduled-hunts', ['state', 'access']))

  if (q.status === 'error')
    return (
      <div className="flex flex-col gap-[30px]">
        <PageHeader title="Hunt now" breadcrumb={crumbs} />
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 rounded-[20px] border border-line bg-alpha-50 text-center" role="alert">
          <Icon icon={Alert02Icon} size={40} className="text-fg-muted" />
          <p className="text-base font-medium">We couldn’t load this scheduled hunt</p>
          <p className="text-sm text-fg-muted">{q.error.message}</p>
          <div className="mt-2 flex gap-3">
            <Button variant="secondary" onClick={back}>
              Back to Scheduled Hunting
            </Button>
            <Button onClick={q.refetch}>Try again</Button>
          </div>
        </div>
      </div>
    )

  return (
    <div className="flex flex-col gap-[30px]">
      <PageHeader title="Hunt now" breadcrumb={crumbs} />
      <div className="flex items-start gap-6">
        {huntQ.status === 'success' ? (
          <HuntSummaryPanel key={step} hunt={summaryOfListed(huntQ.data).hunt} rules={draft?.rules ?? summaryOfListed(huntQ.data).rules} open={step === 'rules' ? 'name' : 'description'} />
        ) : (
          <HuntSummarySkeleton />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <HuntSteps current={step === 'configurations' ? 'config' : step} onStep={(s) => go(s === 'config' ? 'configurations' : s)} freeNav />
          {!draft ? (
            <div className="skeleton h-[560px] rounded-[20px]" />
          ) : step === 'rules' ? (
            <RulesTable
              rules={draft.rules}
              huntName={q.data?.title}
              status="success"
              readOnly={readOnly}
              onAdd={() => setRuleModal({})}
              onEdit={(r) => setRuleModal({ edit: r })}
              onDelete={setRemoveRule}
            />
          ) : step === 'hosts' ? (
            <HostsTable hosts={draft.hosts} readOnly={readOnly} onAdd={() => setAddHost(true)} onRemove={setRemoveHost} />
          ) : (
            <HuntConfiguration
              readOnly={readOnly}
              config={draft.config}
              onConfig={(config) => patch({ config })}
              schedule={draft.repeat}
              onEditSchedule={() => setSchedule(true)}
              onRemoveSchedule={() => patch({ repeat: null })}
              notifications={draft.notifications}
              onNotifications={(notifications) => patch({ notifications })}
            />
          )}
        </div>
      </div>

      <HuntActionBar onCancel={back}>
        {step === 'rules' && !readOnly && (
          <BarButton onClick={() => navigate(withFlags(`/investigate/hunting/${q.data?.huntId ?? ''}`, ['state', 'access']))} disabled={!q.data}>
            Edit
          </BarButton>
        )}
        {step !== 'rules' && (
          <BarButton onClick={() => go(step === 'configurations' ? 'hosts' : 'rules')} leftIcon={BackIcon}>
            Back
          </BarButton>
        )}
        {step !== 'configurations' && (
          <BarButton onClick={() => go(step === 'rules' ? 'hosts' : 'configurations')} rightIcon={NextIcon}>
            Next
          </BarButton>
        )}
        {step === 'configurations' && !readOnly && (
          <BarButton disabled={!dirty} onClick={() => (saveAct.reset(), setConfirmSave(true))}>
            Save
          </BarButton>
        )}
        <BarButton variant="primary" onClick={huntNow} loading={huntAct.busy} disabled={!draft}>
          Hunt now
        </BarButton>
      </HuntActionBar>

      {ruleModal && <AddRuleModal initial={ruleModal.edit} onClose={() => setRuleModal(null)} onSubmit={submitRule} />}
      {removeRule && draft && (
        <ConfirmDialog
          title="Remove rule"
          description="Remove this rule from the scheduled hunt? Save to apply the change."
          onClose={() => setRemoveRule(null)}
          onConfirm={() => {
            patch({ rules: draft.rules.filter((r) => r.id !== removeRule.id) })
            setRemoveRule(null)
            toast({ tone: 'success', title: 'Rule removed', body: 'The rule won’t be used the next time this hunt runs.' })
          }}
        />
      )}
      {addHost && draft && (
        <AddHostModal
          exclude={draft.hosts.map((h) => h.id)}
          onClose={() => setAddHost(false)}
          onConfirm={(hosts) => {
            patch({ hosts: [...draft.hosts, ...hosts] })
            setAddHost(false)
            toast({ tone: 'success', title: 'Hosts added', body: `${hosts.length} host${hosts.length === 1 ? ' was' : 's were'} added. Save to keep them.` })
          }}
        />
      )}
      {removeHost && draft && (
        <ConfirmDialog
          title="Remove host"
          description="Remove this host from the scheduled hunt? Save to apply the change."
          onClose={() => setRemoveHost(null)}
          onConfirm={() => {
            patch({ hosts: draft.hosts.filter((h) => h.id !== removeHost.id) })
            setRemoveHost(null)
            toast({ tone: 'success', title: 'Host removed', body: `${removeHost.name} won’t be scanned the next time this hunt runs.` })
          }}
        />
      )}
      {confirmSave && (
        <ConfirmDialog
          title="Save changes"
          description="The next scheduled run will use your updated rules, hosts and settings."
          tone="default"
          busy={saveAct.busy}
          error={saveAct.error}
          onClose={() => setConfirmSave(false)}
          onConfirm={save}
        />
      )}
      {schedule && q.data && draft && (
        <ScheduleHuntModal
          title="Schedule Hunt"
          submitLabel="Save schedule"
          initialStart={new Date(q.data.startAt)}
          initialRepeat={draft.repeat}
          onClose={() => setSchedule(false)}
          onSubmit={(_s, repeat) => {
            patch({ repeat })
            setSchedule(false)
          }}
        />
      )}
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Discard changes?"
          description="You changed this scheduled hunt but didn’t save. Leave without saving?"
          tone="warning"
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </div>
  )
}
