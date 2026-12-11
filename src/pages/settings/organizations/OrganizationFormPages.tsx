import { useCallback, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Alert02Icon, ArrowLeft01Icon, Building06Icon, Refresh01Icon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type { OrgInput } from '@/mocks/settings/organizations'
import { OrganizationForm } from '@/patterns/organizations/OrganizationForm'
import { useSettingsCrumbs } from '../settingsCrumbs'
import { useOrgNav } from './orgNav'

const formRole = () => (currentRole() === 'mssp' ? 'mssp' : 'super')

/**
 * Figma: "New Organization" (MSSP 53:25763 · validation 53:26350 · filled 53:26959 · submitting 53:27542 ·
 * cancel warning 63:69465 · added 53:28126; Super User 63:66029 · added 63:66571). Full page.
 * Done → Manage Organizations with toast "Organization added". Fails on ?save=error.
 */
export function NewOrganizationPage() {
  useSettingsCrumbs([{ label: 'New organization' }])
  const go = useOrgNav()
  const toast = useToast()
  const [initial] = useState(() => api.orgAdmin.blankInput())
  const submit = async (input: OrgInput) => {
    try {
      const rec = await api.orgAdmin.create(input)
      toast({
        tone: 'success',
        title: 'Organization added',
        body: `${rec.name} was added. We sent the owner an invitation email.`,
      })
      go('')
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t add organization', body: (e as Error).message })
      throw e
    }
  }
  return <OrganizationForm mode="new" role={formRole()} initial={initial} onSubmit={submit} onCancel={() => go('')} />
}

/**
 * Figma: "Edit Organization" (Super User 53:23616 · saved 53:24183 · cancel warning 63:70810;
 * MSSP Admin 53:29340 · cancel warning 63:70108). Done → back where the user came from
 * (View Organization or the list) with toast "Changes saved". Fails on ?save=error.
 */
export function EditOrganizationPage() {
  const { orgId = '' } = useParams()
  const { state } = useLocation() as { state?: { from?: string } }
  const fromView = state?.from === 'view'
  useSettingsCrumbs([{ label: 'Edit organization' }])
  const go = useOrgNav()
  const toast = useToast()
  const fetch = useCallback(() => api.orgAdmin.get(orgId), [orgId])
  const q = useMockQuery(fetch)
  const back = () => go(fromView ? orgId : '')

  if (q.status === 'loading') return <FormSkeleton />
  if (q.status === 'error')
    return (
      <div className="rounded-2xl border border-line bg-card">
        <StateMessage
          tone="error"
          icon={Alert02Icon}
          title="Couldn’t load this organization"
          body="Something went wrong while fetching data. Try again."
          action={
            <Button variant="secondary" size="sm" leftIcon={<Icon icon={Refresh01Icon} size={16} />} onClick={q.refetch}>
              Retry
            </Button>
          }
        />
      </div>
    )
  if (!q.data) return <OrgNotFound onBack={() => go('')} />

  const org = q.data
  const submit = async (input: OrgInput) => {
    try {
      const rec = await api.orgAdmin.update(org.id, input)
      toast({ tone: 'success', title: 'Changes saved', body: `${rec.name} was updated.` })
      back()
    } catch (e) {
      toast({ tone: 'error', title: 'Couldn’t save changes', body: (e as Error).message })
      throw e
    }
  }
  return (
    <OrganizationForm
      key={org.id}
      mode="edit"
      role={formRole()}
      orgId={org.id}
      initial={api.orgAdmin.toInput(org)}
      onSubmit={submit}
      onCancel={back}
    />
  )
}

export function OrgNotFound({ onBack }: { onBack: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-card">
      <StateMessage
        icon={Building06Icon}
        title="Organization not found"
        body="It may have been deleted, or you don’t have access to it."
        action={
          <Button variant="secondary" size="sm" leftIcon={<Icon icon={ArrowLeft01Icon} size={16} />} onClick={onBack}>
            Back to organizations
          </Button>
        }
      />
    </div>
  )
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading organization">
      {[3, 2, 2].map((n, s) => (
        <section key={s} className="rounded-[var(--card-radius)] border border-line bg-card">
          <div className="border-b border-line px-6 py-5">
            <span className="skeleton block h-3 w-44 rounded-sm" />
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 px-6 py-6">
            {Array.from({ length: n }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <span className="skeleton block h-3 w-28 rounded-sm" />
                <span className="skeleton block h-10 rounded-[var(--input-radius)]" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
