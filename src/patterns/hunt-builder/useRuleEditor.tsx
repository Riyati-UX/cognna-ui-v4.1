import { useState } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import type { HuntRule, RuleType } from '@/mocks/investigate/huntBuilder'
import { AddRuleModal, type AddRuleResult } from '@/patterns/hunting/AddRuleModal'

let seq = 0

/** Rules a file / URL import yields (dummy: alternating domains and hashes). */
function importedRules(count: number): HuntRule[] {
  return Array.from({ length: count }, (_, i) => {
    const type: RuleType = i % 2 ? 'Domain' : 'Hash'
    const n = ++seq
    return { id: `new-rule-${n}`, type, value: type === 'Domain' ? `imported-${n}.example` : n.toString(16).padStart(8, '0').repeat(8), severity: 'medium' }
  })
}

/** Figma: delete confirm from the Rules table row action (destructive modal). */
export function DeleteRuleModal({ rule, onClose, onConfirm }: { rule: HuntRule; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal
      title="Delete Rule"
      icon={Delete02Icon}
      tone="destructive"
      description={
        <>
          Remove the {rule.type.toLowerCase()} rule <span className="break-all text-fg">{rule.value.length > 40 ? `${rule.value.slice(0, 40)}…` : rule.value}</span> from this hunt?
        </>
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            No, Keep it
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Yes, Delete
          </Button>
        </>
      }
    />
  )
}

/**
 * Local rule list + Add rule (the shared "Add rule modal": Add manually / Import rules) / Edit / Delete,
 * used by Add new hunt and Start hunt. Changes are kept locally until Save / Finish.
 */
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

  const submit = (r: AddRuleResult) => {
    if (r.kind === 'import') {
      const added = importedRules(r.count)
      setRules((xs) => [...added, ...xs])
      flash(added[0].id)
      toast({ tone: 'success', title: 'Rules imported', body: `${added.length} rule${added.length === 1 ? ' was' : 's were'} added to the hunt.` })
    } else if (editing === 'new') {
      const id = `new-rule-${++seq}`
      setRules((xs) => [{ ...r.rule, id }, ...xs])
      flash(id)
      toast({ tone: 'success', title: 'Rule added', body: `${r.rule.type} rule added to the hunt.` })
    } else if (editing) {
      const id = editing.id
      setRules((xs) => xs.map((x) => (x.id === id ? { ...x, ...r.rule } : x)))
      flash(id)
      toast({ tone: 'success', title: 'Rule updated' })
    }
    setEditing(null)
  }

  const modals = (
    <>
      {editing && <AddRuleModal initial={editing === 'new' ? undefined : editing} existing={rules} onClose={() => setEditing(null)} onSubmit={submit} />}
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
