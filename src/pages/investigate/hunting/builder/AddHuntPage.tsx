import { useCallback, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { HuntDraft } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'
import { BarButton, HuntActionBar } from '@/patterns/hunt-builder/HuntActionBar'
import { HuntInformationForm, validateHuntInfo, type HuntInfoErrors, type HuntInfoValue } from '@/patterns/hunt-builder/HuntInformationForm'
import { RulesTable } from '@/patterns/hunt-builder/RulesTable'
import { UnsavedChangesGuard } from '@/patterns/hunt-builder/UnsavedChangesGuard'
import { useRuleEditor } from '@/patterns/hunt-builder/useRuleEditor'
import { huntCrumbs } from './crumbs'

/**
 * Figma: "Investigate - Hunting - Add new" (1:15513) — [2] custom hunt (358:1022), [2.1] validation,
 * [2.2] rules added, [2.3] submitting; [3]–[3.3] Threat Intelligence (358:5938 …) with ?type=intel;
 * toasts [4] Hunt created / [4.1] Couldn’t create hunt.
 */
export function AddHuntPage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const technique = params.get('technique')
  const load = useCallback(() => api.huntBuilder.draft(from, technique), [from, technique])
  const q = useMockQuery(load)
  // Older links (?from=HNT-101&step=start) meant "start this hunt", not "copy it".
  if (from && params.get('step') === 'start') return <Navigate to={withFlags(`/investigate/hunting/new/start?hunt=${from}`, ['state', 'from', 'step'])} replace />
  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={huntCrumbs({ label: 'Add Hunt' })} />
      {technique && q.status === 'success' && (
        <div className="mx-auto w-[1000px]">
          <NotificationBanner tone="info" title={`Prefilled from MITRE ATT&CK ${technique.toUpperCase()}`}>
            Review the name, severity and rules taken from Threat Intelligence, then save the hunt.
          </NotificationBanner>
        </div>
      )}
      {q.status === 'loading' && (
        <div className="mx-auto flex w-[1000px] flex-col gap-6" aria-busy>
          <div className="skeleton h-[373px] rounded-lg" />
          <div className="skeleton h-[469px] rounded-[20px]" />
        </div>
      )}
      {q.status === 'error' && (
        <StateMessage
          icon={Alert02Icon}
          tone="error"
          title="Couldn’t load the hunt"
          body={q.error.message}
          action={
            <Button variant="secondary" onClick={q.refetch}>
              Try again
            </Button>
          }
        />
      )}
      {q.status === 'success' && <AddHuntForm draft={q.data} intel={params.get('type') === 'intel'} openRule={params.get('modal') === 'rule'} />}
    </div>
  )
}

function AddHuntForm({ draft, intel, openRule }: { draft: HuntDraft; intel: boolean; openRule: boolean }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [info, setInfo] = useState<HuntInfoValue>({ name: draft.name, severity: draft.severity, description: draft.description, intel: draft.intel })
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const ed = useRuleEditor(draft.rules, openRule)

  const errors: HuntInfoErrors = tried ? validateHuntInfo(info, intel) : {}

  const dirty = !done && (info.name !== draft.name || info.severity !== draft.severity || info.description !== draft.description || ed.rules !== draft.rules)

  const save = async () => {
    setTried(true)
    const e = validateHuntInfo(info, intel)
    if (Object.keys(e).length) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (!ed.rules.length) {
      toast({ tone: 'error', title: 'Add at least one rule', body: 'A hunt needs one or more rules to look for.' })
      return
    }
    setSaving(true)
    try {
      const res = await api.huntBuilder.createHunt({ ...info, rules: ed.rules, type: intel ? 'Threat Intelligence' : 'Custom Hunt' })
      setDone(true)
      toast({
        tone: 'success',
        title: 'Hunt created',
        body: `“${info.name.trim()}” is saved in My Hunts with ${res.rules} rule${res.rules === 1 ? '' : 's'}.`,
        action: { label: 'Start hunt', onClick: () => navigate(withFlags(`/investigate/hunting/new/start?hunt=${res.id}`)) },
      })
      setTimeout(() => navigate(withFlags(`/investigate/hunting/${res.id}`)), 0)
    } catch {
      toast({ tone: 'error', title: 'Couldn’t create the hunt', body: 'Something went wrong. Your changes are kept — try again.' })
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mx-auto flex w-[1000px] flex-col gap-6">
        <HuntInformationForm value={info} onChange={setInfo} errors={errors} intel={intel} disabled={saving} />
        <RulesTable rules={ed.rules} onAdd={saving ? undefined : ed.onAdd} onEdit={ed.onEdit} onDelete={ed.onDelete} huntName={info.name} highlight={ed.highlight} />
      </div>
      <HuntActionBar onCancel={() => navigate(withFlags('/investigate/hunting'))}>
        <BarButton onClick={save} loading={saving} variant="primary" aria-label={saving ? 'Saving hunt' : undefined}>
          {saving ? '' : 'Save'}
        </BarButton>
      </HuntActionBar>
      {ed.modals}
      <UnsavedChangesGuard when={dirty && !saving} />
    </>
  )
}
