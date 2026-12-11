import { Alert02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

/** Figma: "Discard changes?" warning (95:6954). Used by the SLA policy and the Edit organization form. */
export function DiscardChangesModal({
  body = 'You have unsaved changes. If you leave this page now, they’ll be lost.',
  onKeep,
  onDiscard,
}: {
  body?: string
  onKeep: () => void
  onDiscard: () => void
}) {
  return (
    <Modal
      title="Discard changes?"
      icon={Alert02Icon}
      tone="warning"
      description={body}
      onClose={onKeep}
      footer={
        <>
          <Button variant="secondary" className="!bg-transparent" onClick={onKeep}>
            Keep editing
          </Button>
          <Button variant="danger" className="whitespace-nowrap" onClick={onDiscard}>
            Discard changes
          </Button>
        </>
      }
    />
  )
}
