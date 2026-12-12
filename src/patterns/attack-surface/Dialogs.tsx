import { useState } from 'react'
import { Alert02Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { StackedActions } from './CollectionForm'

/** Figma: "Collection limit reached" [3.7] (283:15405). */
export function LimitModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      icon={Alert02Icon}
      tone="warning"
      title="You’ve reached the maximum limit of collections"
      description="You can add three collections at maximum for your organization, you have to remove an existing one before adding another!"
      onClose={onClose}
      footer={
        <StackedActions>
          <Button onClick={onClose}>Close</Button>
        </StackedActions>
      }
    />
  )
}

/**
 * Figma: "On demand Scan · Start scanning" [3.8] (283:15488) + toast "Scan started" [3.9];
 * also the seed row menu › Start scanning.
 */
export function ScanModal({
  target,
  run,
  onClose,
  onDone,
}: {
  /** "this domain" / collection name for the toast. */
  target: { kind: 'collection' | 'seed'; name: string; collection: string }
  run: () => Promise<unknown>
  onClose: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const start = () => {
    setBusy(true)
    run()
      .then(() => {
        toast({
          tone: 'success',
          title: 'Scan started',
          body: `${target.kind === 'seed' ? target.name : target.collection} is being scanned. Follow progress in History.`,
        })
        onDone()
      })
      .catch((e: Error) => {
        toast({ tone: 'error', title: 'Couldn’t start the scan', body: e.message })
        setBusy(false)
      })
  }
  return (
    <Modal
      icon={Alert02Icon}
      title="Start scanning"
      description={
        target.kind === 'seed'
          ? `Would you like to start scanning ${target.name} right now? It will show on the scans table.`
          : `Would you like to start scanning ${target.collection} right now? It will show on the scans table.`
      }
      onClose={onClose}
      busy={busy}
      footer={
        <StackedActions>
          <Button onClick={start} loading={busy}>
            Start scanning
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </StackedActions>
      }
    />
  )
}

/** Figma: "Delete seed · Confirm" [4.4], "Submitting" [4.5], toast "Seed deleted" [4.6]. */
export function DeleteSeedModal({
  seed,
  collection,
  run,
  onClose,
  onDone,
}: {
  seed: string
  collection: string
  run: () => Promise<unknown>
  onClose: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const del = () => {
    setBusy(true)
    run()
      .then(() => {
        toast({ tone: 'success', title: 'Seed deleted', body: `${seed} and its data were removed from ${collection}.` })
        onDone()
      })
      .catch((e: Error) => {
        toast({ tone: 'error', title: 'Couldn’t delete the seed', body: e.message })
        setBusy(false)
      })
  }
  return (
    <Modal
      icon={Delete02Icon}
      tone="destructive"
      title="Delete seed"
      description={`Are you sure you want to delete ${seed}? This will permanently remove it and its associated data from your dashboard.`}
      onClose={onClose}
      busy={busy}
      footer={
        <StackedActions>
          <Button variant="danger" onClick={del} loading={busy}>
            Delete
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </StackedActions>
      }
    />
  )
}
