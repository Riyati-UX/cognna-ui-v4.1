import { useState } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/mocks/api'

/**
 * Figma: "Delete organization?" confirm — Manage Organizations (47:18080 · submitting 47:18988 · done 47:19835)
 * and View Organization (60:57520 · 60:58694 · 60:59872). Modal tone destructive.
 * Submitting: buttons busy, Esc/scrim don't close. Done: toast "Organization deleted", onDeleted().
 * Fails on ?delete=error (error toast, modal stays open).
 */
export function DeleteOrganizationModal({
  org,
  onClose,
  onDeleted,
}: {
  org: { id: string; name: string }
  onClose: () => void
  onDeleted: (id: string) => void
}) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      await api.orgAdmin.remove(org.id)
      toast({ tone: 'success', title: 'Organization deleted', body: `${org.name} was removed from Cognna.` })
      onDeleted(org.id)
    } catch (e) {
      setBusy(false)
      toast({ tone: 'error', title: 'Couldn’t delete organization', body: (e as Error).message })
    }
  }
  return (
    <Modal
      tone="destructive"
      icon={Delete02Icon}
      title="Delete organization?"
      description={`${org.name} and all of its users, assets and settings will be permanently deleted. This can’t be undone.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" className="!flex-none px-5" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" size="lg" className="whitespace-nowrap" onClick={submit} loading={busy}>
            {busy ? 'Deleting…' : 'Delete organization'}
          </Button>
        </>
      }
    />
  )
}
