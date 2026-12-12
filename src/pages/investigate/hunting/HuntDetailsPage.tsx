import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert02Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { HuntRule } from '@/mocks/investigate/huntingData'
import { AddRuleModal, type AddRuleResult } from '@/patterns/hunting/AddRuleModal'
import { BarButton, HuntActionBar } from '@/patterns/hunt-builder/HuntActionBar'
import { ConfirmDialog, HuntLimitDialog, useAction } from '@/patterns/hunting/HuntDialogs'
import { HuntInformationForm, validateHuntInfo, type HuntInfo, type HuntInfoErrors } from '@/patterns/hunting/HuntInformationForm'
import { HuntSummaryPanel, HuntSummarySkeleton, summaryOfListed } from '@/patterns/hunt-builder/HuntSummaryPanel'
import { RulesTable } from '@/patterns/hunt-builder/RulesTable'

/**
 * Figma: Investigate › Hunting details (page 1:15512) — "[1] Hunting details" (357:124985),
 * "[1.1] Rules empty" (357:126062), "[1.2] Rules loading" (357:126953), Add rule overlays [2]–[2.8],
 * delete overlays [3]–[3.4].
 *
 * Review flags:
 *   ?state=loading|error                whole page
 *   ?rules=loading|empty|error          rules table only ([1.2] / [1.1])
 *   ?modal=add-rule|import-rules        Add rule [2] / Import rules [2.4]
 *   ?modal=delete                       Delete hunt [3.2] (?delete=error fails, ?delay=3000 → [3.3] submitting)
 *   ?rules_save=error                   adding / editing / deleting a rule fails
 *   ?save=error                         saving the hunt information fails (on Start Hunting)
 *   ?limit=reached                      Start Hunting → Can not Start Hunting
 */
export function HuntDetailsPage() {
  const { id = '' } = useParams()
  const mod = moduleById('investigate')
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()

  const huntQ = useMockQuery(useCallback(() => api.hunting.getHunt(id), [id]))
  const rulesQ = useMockQuery(useCallback(() => api.hunting.getRules(id), [id]))

  const [info, setInfo] = useState<HuntInfo | null>(null)
  const [saved, setSaved] = useState<HuntInfo | null>(null)
  const [errors, setErrors] = useState<HuntInfoErrors>({})
  const [rules, setRules] = useState<HuntRule[] | undefined>()
  const [ruleModal, setRuleModal] = useState<{ edit?: HuntRule; tab?: 'manual' | 'import' } | null>(() => {
    const m = params.get('modal')
    return m === 'add-rule' ? {} : m === 'import-rules' ? { tab: 'import' } : null
  })
  const [deleteRule, setDeleteRule] = useState<HuntRule | null>(null)
  const [deleteHunt, setDeleteHunt] = useState(params.get('modal') === 'delete')
  const [limit, setLimit] = useState(false)
  const [starting, setStarting] = useState(false)
  const ruleAct = useAction()
  const delAct = useAction()
  const leaving = useRef(false)

  useEffect(() => {
    if (huntQ.status !== 'success') return
    const h = huntQ.data
    const v = { name: h.name, description: h.description, category: h.category, observedCountries: h.observedCountries, originCountry: h.originCountry, sector: h.sector }
    setInfo(v)
    setSaved(v)
  }, [huntQ.status, huntQ.data])
  useEffect(() => {
    if (rulesQ.status === 'success') setRules(rulesQ.data)
  }, [rulesQ.status, rulesQ.data])

  const intel = huntQ.data?.huntType === 'Threat Intelligence Hunt'
  const dirty = !!info && !!saved && JSON.stringify(info) !== JSON.stringify(saved)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname)

  const clearModalParam = () =>
    params.get('modal') &&
    setParams(
      (p) => {
        p.delete('modal')
        return p
      },
      { replace: true },
    )

  const leave = (to: string) => {
    leaving.current = true
    navigate(withFlags(to, ['state', 'modal', 'rules']))
  }

  const submitRule = async (r: AddRuleResult) => {
    if (r.kind === 'manual' && ruleModal?.edit) {
      const edit = ruleModal.edit
      const ok = await ruleAct.run(() => api.hunting.updateRule(id, edit.id, r.rule))
      if (!ok) return
      setRules((xs) => xs?.map((x) => (x.id === edit.id ? { ...x, ...r.rule } : x)))
      toast({ tone: 'success', title: 'Rule updated', body: 'The rule was saved to this hunt.' })
    } else {
      const added = await ruleAct.run(() => (r.kind === 'manual' ? api.hunting.addRules(id, [r.rule]) : api.hunting.importRules(id, r.count)))
      if (!added) return
      setRules((xs) => [...added, ...(xs ?? [])])
      toast({ tone: 'success', title: 'Rules added', body: `${added.length} rule${added.length === 1 ? ' was' : 's were'} added to this hunt.` })
    }
    setRuleModal(null)
    clearModalParam()
  }

  const confirmDeleteRule = async () => {
    if (!deleteRule) return
    const ok = await ruleAct.run(() => api.hunting.deleteRule(id, deleteRule.id))
    if (!ok) return
    setRules((xs) => xs?.filter((x) => x.id !== deleteRule.id))
    setDeleteRule(null)
    toast({ tone: 'success', title: 'Rule deleted', body: 'The rule was removed from this hunt.' })
  }

  const confirmDeleteHunt = async () => {
    const ok = await delAct.run(() => api.hunting.deleteHunt(id))
    if (!ok) return
    toast({ tone: 'success', title: 'Hunt deleted', body: `“${huntQ.data?.name ?? 'Hunt'}” was removed from your hunts.` })
    leave('/investigate/hunting')
  }

  const start = async () => {
    if (!info) return
    const e = validateHuntInfo(info, intel)
    setErrors(e)
    if (Object.keys(e).length) {
      toast({ tone: 'error', title: 'Fill in the required fields', body: intel ? 'Hunt title, Origin Country and Sector are required to start hunting.' : 'Hunt title is required to start hunting.' })
      return
    }
    setStarting(true)
    try {
      if (dirty) {
        await api.hunting.updateHunt(id, info)
        setSaved(info)
      }
      const ok = await api.hunting.canStartHunt()
      if (!ok) return setLimit(true)
      leave(`/investigate/hunting/new/start?hunt=${id}`)
    } catch (err) {
      toast({ tone: 'error', title: 'Couldn’t save the hunt', body: (err as Error).message })
    } finally {
      setStarting(false)
    }
  }

  const crumbs = [
    { label: 'Home', to: withFlags('/') },
    { label: mod.label, to: withFlags(mod.to) },
    { label: 'Hunting', to: withFlags('/investigate/hunting') },
    { label: huntQ.data?.name ?? 'Details' },
  ]

  if (huntQ.status === 'error')
    return (
      <div className="flex flex-col gap-[30px]">
        <Breadcrumb items={crumbs} />
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 rounded-[20px] border border-line bg-alpha-50 text-center" role="alert">
          <Icon icon={Alert02Icon} size={40} className="text-fg-muted" />
          <p className="text-base font-medium">We couldn’t load this hunt</p>
          <p className="text-sm text-fg-muted">{huntQ.error.message}</p>
          <div className="mt-2 flex gap-3">
            <Button variant="secondary" onClick={() => navigate(withFlags('/investigate/hunting', ['state']))}>
              Back to Hunting
            </Button>
            <Button onClick={huntQ.refetch}>Try again</Button>
          </div>
        </div>
      </div>
    )

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={crumbs} />
      <div className="flex items-start gap-6">
        {huntQ.status === 'success' ? <HuntSummaryPanel hunt={summaryOfListed(huntQ.data).hunt} rules={rules ?? summaryOfListed(huntQ.data).rules} /> : <HuntSummarySkeleton />}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {info ? (
            <HuntInformationForm
              value={info}
              onChange={(v) => {
                setInfo(v)
                if (Object.keys(errors).length) setErrors(validateHuntInfo(v, intel))
              }}
              errors={errors}
              intel={intel}
              disabled={starting}
            />
          ) : (
            <div className="skeleton h-[465px] rounded-[var(--card-radius)]" />
          )}
          <RulesTable
            rules={rules}
            huntName={huntQ.data?.name}
            status={rulesQ.status === 'success' && rules ? 'success' : rulesQ.status === 'error' ? 'error' : 'loading'}
            onRetry={rulesQ.refetch}
            onAdd={() => (ruleAct.reset(), setRuleModal({}))}
            onEdit={(r) => (ruleAct.reset(), setRuleModal({ edit: r }))}
            onDelete={(r) => (ruleAct.reset(), setDeleteRule(r))}
          />
        </div>
      </div>
      <HuntActionBar onCancel={() => navigate(withFlags('/investigate/hunting', ['state', 'modal', 'rules']))}>
        <BarButton onClick={() => (delAct.reset(), setDeleteHunt(true))} disabled={huntQ.status !== 'success'} leftIcon={<Icon icon={Delete02Icon} size={20} />}>
          Delete
        </BarButton>
        <BarButton variant="primary" onClick={start} loading={starting} disabled={huntQ.status !== 'success'}>
          Start Hunting
        </BarButton>
      </HuntActionBar>

      {ruleModal && (
        <AddRuleModal
          initial={ruleModal.edit}
          initialTab={ruleModal.tab}
          busy={ruleAct.busy}
          error={ruleAct.error}
          onSubmit={submitRule}
          onClose={() => {
            setRuleModal(null)
            clearModalParam()
          }}
        />
      )}
      {deleteRule && (
        <ConfirmDialog
          title="Delete rule"
          description="Are you sure you want to delete the selected rule?"
          busy={ruleAct.busy}
          error={ruleAct.error}
          onConfirm={confirmDeleteRule}
          onClose={() => setDeleteRule(null)}
        />
      )}
      {deleteHunt && (
        <ConfirmDialog
          title="Delete Hunt"
          description="This permanently deletes the hunt and its rules. Its past runs stay in Hunt Results."
          busy={delAct.busy}
          error={delAct.error}
          onConfirm={confirmDeleteHunt}
          onClose={() => {
            setDeleteHunt(false)
            clearModalParam()
          }}
        />
      )}
      {limit && <HuntLimitDialog onClose={() => setLimit(false)} onBilling={() => leave('/settings/billing')} />}
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Discard changes?"
          description="You edited the hunt information but didn’t start hunting. Leave without saving?"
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
