import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import type { HuntRule } from '@/mocks/investigate/huntBuilder'
import { AddRuleModal, DeleteRuleModal } from './AddRuleModal'

let seq = 0

/** Local rule list + Add / Edit / Delete rule modals, shared by Add new hunt and Start hunt. */
export function useRuleEditor(initial: HuntRule[], initialModal = false) {
  const toast = useToast()
  const [rules, setRules] = useState<HuntRule[]>(initial)
  const [editing, setEditing] = useState<HuntRule | 'new' | null>(initialModal ? 'new' : null)
  const [deleting, setDeleting] = useState<HuntRule | null>(null)
  const [highlight, setHighlight] = useState<string | null>(null)

  const flash = (id: string) => {
    setHighlight(id)
    setTimeout(() => setHighlight((h) => (h === id ? null : h)), 1600)
  }

  const modals = (
    <>
      {editing && (
        <AddRuleModal
          rule={editing === 'new' ? null : editing}
          existing={rules}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            if (editing === 'new') {
              const id = `new-rule-${++seq}`
              setRules((xs) => [{ ...r, id }, ...xs])
              flash(id)
              toast({ tone: 'success', title: 'Rule added', body: `${r.type} rule added to the hunt.` })
            } else {
              setRules((xs) => xs.map((x) => (x.id === editing.id ? { ...x, ...r } : x)))
              flash(editing.id)
              toast({ tone: 'success', title: 'Rule updated' })
            }
            setEditing(null)
          }}
        />
      )}
      {deleting && (
        <DeleteRuleModal
          rule={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            const removed = deleting
            const at = rules.findIndex((x) => x.id === removed.id)
            setRules((xs) => xs.filter((x) => x.id !== removed.id))
            setDeleting(null)
            toast({
              tone: 'success',
              title: 'Rule deleted',
              action: { label: 'Undo', onClick: () => setRules((xs) => [...xs.slice(0, at), removed, ...xs.slice(at)]) },
            })
          }}
        />
      )}
    </>
  )

  return { rules, setRules, highlight, onAdd: () => setEditing('new'), onEdit: (r: HuntRule) => setEditing(r), onDelete: (r: HuntRule) => setDeleting(r), modals }
}
