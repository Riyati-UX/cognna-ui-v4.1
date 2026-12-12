import { useCallback, useState } from 'react'
import { useBlocker, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { NewCaseForm } from '@/patterns/cases/NewCaseForm'

/**
 * Figma: "Respond / Create case — DS v4" (370:33191). /respond/cases/new
 *   ?from=THR-1001          started from a threat's AI verdict ([1]: chip, Approval section, crumbs Detect › Threat details)
 *   ?threats=THR-1001,THR-1002   threats picked on Detect › Threat detections (selection mode)
 *   ?role=mssp|super        Select organization first ([4])
 *   ?errors=1               validation shown ([1.3]) · ?generate=error AI description fails
 *   ?create=error           "Couldn’t create the case" ([6.1]) · ?upload=error uploads fail ([3])
 */
export function CreateCasePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const from = params.get('from') ?? undefined
  const threats = params.get('threats')?.split(',').filter(Boolean) ?? (from ? [from] : [])
  const [dirty, setDirty] = useState(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)
  const onDirty = useCallback((d: boolean) => setDirty(d), [])
  const drop = ['state', 'from', 'threats', 'errors']
  const mod = moduleById('respond')
  const detect = moduleById('detect')
  const crumbs = from
    ? [
        { label: detect.label, to: withFlags(detect.to, drop) },
        { label: 'Threat details', to: withFlags(`/detect/threats/${from}`, drop) },
        { label: 'New case' },
      ]
    : [
        { label: 'Home', to: withFlags('/', drop) },
        { label: mod.label, to: withFlags(mod.to, drop) },
        { label: 'Case Management', to: withFlags('/respond/cases', drop) },
        { label: 'New case' },
      ]
  const back = () => navigate(from ? withFlags(`/detect/threats/${from}`, drop) : withFlags('/respond/cases', drop))

  return (
    <div className="flex flex-col gap-[30px]">
      <div className="flex flex-col gap-4">
        <Breadcrumb items={crumbs} />
        <h1 className="text-2xl font-medium">Start new case</h1>
      </div>
      <NewCaseForm
        initialThreats={threats}
        fromThreat={from}
        onDirty={onDirty}
        onCancel={back}
        onCreated={(c) => {
          setDirty(false)
          setTimeout(() => navigate(withFlags(`/respond/cases/${c.id}`, ['state', 'from', 'threats', 'errors'])), 0)
        }}
      />
      {blocker.state === 'blocked' && (
        <Modal
          icon={Alert02Icon}
          tone="warning"
          title="Discard this case?"
          description="You haven’t saved the new case. If you leave now, what you entered is lost."
          onClose={() => blocker.reset()}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => blocker.reset()}>
                Keep editing
              </Button>
              <Button variant="danger" size="lg" onClick={() => blocker.proceed()}>
                Discard
              </Button>
            </>
          }
        />
      )}
    </div>
  )
}
