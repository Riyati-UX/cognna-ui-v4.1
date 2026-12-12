import { useState } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { SelectField, TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ruleTypes, type HuntRule, type RuleSeverity, type RuleType } from '@/mocks/investigate/huntBuilder'

const sevOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
  { value: 'custom', label: 'Custom' },
]

const patterns: Partial<Record<RuleType, { re: RegExp; msg: string }>> = {
  Hash: { re: /^[a-f0-9]{32}$|^[a-f0-9]{40}$|^[a-f0-9]{64}$/i, msg: 'Enter an MD5, SHA-1 or SHA-256 hash.' },
  IP: { re: /^(\d{1,3}\.){3}\d{1,3}$/, msg: 'Enter a valid IPv4 address, e.g. 203.0.113.24.' },
  Domain: { re: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i, msg: 'Enter a domain, e.g. update-check.example.' },
  URL: { re: /^https?:\/\/\S+$/i, msg: 'Enter a full URL starting with http:// or https://.' },
}

/**
 * Figma: "Investigate / Add rule modal" — opens from "Add New Rule" and the rule row's edit action
 * (Hunting details [2]–[2.7] flow, reused by Add new hunt and Start hunt). Rule type, value, severity;
 * value is checked against the type (hash length, IPv4, domain, URL). Saves locally — the hunt is saved
 * with Save / Finish.
 */
export function AddRuleModal({ rule, onClose, onSave, existing = [] }: { rule?: HuntRule | null; onClose: () => void; onSave: (r: Omit<HuntRule, 'id'>) => void; existing?: HuntRule[] }) {
  const [type, setType] = useState<RuleType>(rule?.type ?? 'Hash')
  const [value, setValue] = useState(rule?.value ?? '')
  const [severity, setSeverity] = useState<RuleSeverity | ''>(rule?.severity ?? '')
  const [tried, setTried] = useState(false)

  const v = value.trim()
  const dup = existing.some((r) => r.id !== rule?.id && r.type === type && r.value.toLowerCase() === v.toLowerCase())
  const valueError = !v ? 'Value is required.' : patterns[type] && !patterns[type]!.re.test(v) ? patterns[type]!.msg : dup ? 'This rule is already in the hunt.' : undefined
  const sevError = severity ? undefined : 'Severity is required.'

  const submit = () => {
    setTried(true)
    if (valueError || sevError) return
    onSave({ type, value: v, severity: severity as RuleSeverity })
  }

  return (
    <Modal
      title={rule ? 'Edit Rule' : 'Add New Rule'}
      description={rule ? 'Change the rule type, value or severity.' : 'Rules are the indicators this hunt looks for on the selected hosts.'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>{rule ? 'Save Rule' : 'Add Rule'}</Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <SelectField label="Rule type" required value={type} onChange={(e) => setType(e.target.value as RuleType)} options={ruleTypes.map((t) => ({ value: t, label: t }))} />
        <TextAreaField
          label="Value"
          required
          rows={type === 'Yara' || type === 'Sigma' ? 5 : 2}
          placeholder={type === 'Hash' ? 'e.g. ec89ec41f0e0a7e60fa3f6267d0197c7…' : type === 'Yara' ? 'rule Name { … }' : 'Value'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={tried ? valueError : undefined}
        />
        <SelectField
          label="Severity"
          required
          placeholder="Select from list"
          value={severity}
          onChange={(e) => setSeverity(e.target.value as RuleSeverity)}
          options={sevOptions}
          error={tried ? sevError : undefined}
        />
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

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
