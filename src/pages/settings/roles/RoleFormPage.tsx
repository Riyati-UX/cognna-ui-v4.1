import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert02Icon, AlertCircleIcon } from '@hugeicons/core-free-icons'
import { StateMessage } from '@/components/blocks/StateMessage'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { useSettingsCrumbs } from '@/pages/settings/settingsCrumbs'
import { CustomRoleForm, type RoleDraft } from '@/patterns/users/CustomRoleForm'

/**
 * Figma: "Roles & Permissions / Add custom role form" (107:28226) + "unsaved changes" (107:32414).
 * mode new: /settings/roles/new (?clone=<roleId> preselects "Clone from")
 * mode edit: /settings/roles/:id/edit (custom roles only; managed roles redirect to view)
 * mode view: /settings/roles/:id (managed roles, read-only)
 */
export function RoleFormPage({ mode }: { mode: 'new' | 'edit' | 'view' }) {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const loadRole = useCallback(() => (id ? api.users.getRole(id) : Promise.resolve(undefined)), [id])
  const role = useMockQuery(loadRole)
  const groups = useMockQuery(api.users.permissionGroups)
  const roles = useMockQuery(api.users.roleOptions)

  const effective = mode === 'new' ? 'new' : role.data?.type === 'Managed' ? 'view' : 'edit'
  useSettingsCrumbs([{ label: mode === 'new' ? 'Add custom role' : (role.data?.name ?? 'Role') }])

  const [dirty, setDirty] = useState(false)
  const leaving = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const keep = (extra: Record<string, string> = {}) => {
    const p = new URLSearchParams(window.location.search)
    p.delete('clone')
    for (const [k, v] of Object.entries(extra)) p.set(k, v)
    const s = p.toString()
    return s ? `?${s}` : ''
  }
  const back = () => navigate(`/settings/roles${keep()}`)

  const submit = async (d: RoleDraft) => {
    const saved = id && effective === 'edit' ? await api.users.updateRole(id, d) : await api.users.createRole(d)
    leaving.current = true
    toast({
      tone: 'success',
      title: effective === 'edit' ? 'Role updated' : 'Custom role added',
      body: effective === 'edit' ? `Changes to ${saved.name} apply to its users right away.` : `${saved.name} is ready to assign to users.`,
    })
    back()
  }

  const failed = role.status === 'error' || groups.status === 'error'
  const ready = role.status === 'success' && groups.status === 'success' && roles.status === 'success'

  if (failed)
    return (
      <Card>
        <StateMessage
          icon={AlertCircleIcon}
          tone="error"
          title={role.status === 'error' ? 'Couldn’t open this role' : 'Couldn’t load permissions'}
          body={(role.error ?? groups.error)?.message ?? 'Something went wrong.'}
          action={
            <div className="flex gap-3">
              <Button variant="secondary" onClick={back}>
                Back to roles
              </Button>
              <Button
                onClick={() => {
                  role.refetch()
                  groups.refetch()
                }}
              >
                Try again
              </Button>
            </div>
          }
        />
      </Card>
    )

  if (!ready)
    return (
      <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading role">
        <Card className="flex flex-col gap-5">
          <div className="skeleton h-5 w-48 rounded-sm" />
          <div className="grid grid-cols-2 gap-5">
            <div className="skeleton h-10 rounded-md" />
            <div className="skeleton h-10 rounded-md" />
          </div>
          <div className="skeleton h-14 rounded-md" />
        </Card>
        <Card className="flex flex-col gap-3">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="skeleton h-8 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </Card>
      </div>
    )

  return (
    <>
      <CustomRoleForm
        key={`${effective}-${id ?? 'new'}-${params.get('clone') ?? ''}`}
        mode={effective}
        role={role.data}
        groups={groups.data}
        roles={roles.data}
        initialCloneId={params.get('clone') ?? undefined}
        onSubmit={submit}
        onCancel={back}
        onDirtyChange={setDirty}
        onClone={role.data ? () => navigate(`/settings/roles/new${keep({ clone: role.data!.id })}`) : undefined}
      />
      {blocker.state === 'blocked' && (
        <Modal
          title="Discard changes?"
          description="You have unsaved changes. If you leave this page now, they’ll be lost."
          icon={Alert02Icon}
          tone="warning"
          width={440}
          onClose={() => blocker.reset()}
          footer={
            <div className="flex flex-col gap-3">
              <Button size="lg" variant="danger" onClick={() => blocker.proceed()}>
                Discard changes
              </Button>
              <Button size="lg" variant="secondary" onClick={() => blocker.reset()} data-autofocus>
                Keep editing
              </Button>
            </div>
          }
        />
      )}
    </>
  )
}
