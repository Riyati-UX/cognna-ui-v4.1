import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

/**
 * Leave-page guard for the hunt builder: blocks in-app navigation to another path while `when` is true
 * (query-only changes such as ?step= pass) and warns on reload / tab close.
 */
export function UnsavedChangesGuard({ when, body = 'Your hunt isn’t saved yet. If you leave now, your changes are lost.' }: { when: boolean; body?: string }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!when) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [when])
  if (blocker.state !== 'blocked') return null
  return (
    <Modal
      title="Leave without saving?"
      icon={Alert02Icon}
      tone="warning"
      description={body}
      onClose={() => blocker.reset()}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={() => blocker.reset()}>
            Keep editing
          </Button>
          <Button variant="danger" size="lg" onClick={() => blocker.proceed()}>
            Leave
          </Button>
        </>
      }
    />
  )
}
