import { useState } from 'react'
import { InputField, SelectField, TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/mocks/api'
import type { RuleRequest } from '@/mocks/detect/customDetections'
import type { RuleRequestInput } from '@/mocks/detect/customDetections'

const severityOptions = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

type Errors = Partial<Record<'name' | 'description', string>>

export const emptyRuleRequest: RuleRequestInput = { name: '', severity: 'medium', description: '', context: '' }
export const sampleRuleRequest: RuleRequestInput = {
  name: 'MFA bypass on VPN gateway',
  severity: 'medium',
  description: 'Alert when VPN sign-ins skip the MFA challenge for privileged accounts.',
  context: 'Requested after the October phishing wave.',
}

export function validateRuleRequest(v: RuleRequestInput): Errors {
  const e: Errors = {}
  if (!v.name.trim()) e.name = 'Rule name is required.'
  if (!v.description.trim()) e.description = 'Description is required.'
  return e
}

/** Figma: "Pattern / Detect / Rule request form" (333:9057) — name, severity, description, additional context. */
export function RuleRequestForm({
  value,
  onChange,
  errors = {},
  disabled,
}: {
  value: RuleRequestInput
  onChange: (v: RuleRequestInput) => void
  errors?: Errors
  disabled?: boolean
}) {
  const set = <K extends keyof RuleRequestInput>(k: K, v: RuleRequestInput[K]) => onChange({ ...value, [k]: v })
  return (
    <div className="flex flex-col gap-5">
      <InputField
        label="Custom MITRE Name"
        required
        placeholder="Custom Detection Name"
        value={value.name}
        onChange={(e) => set('name', e.target.value)}
        error={errors.name}
        disabled={disabled}
        maxLength={80}
      />
      <SelectField
        label="Severity"
        required
        options={severityOptions}
        value={value.severity}
        onChange={(e) => set('severity', e.target.value as RuleRequestInput['severity'])}
        disabled={disabled}
      />
      <TextAreaField
        label="Description"
        required
        placeholder="Description"
        value={value.description}
        onChange={(e) => set('description', e.target.value)}
        error={errors.description}
        disabled={disabled}
      />
      <TextAreaField
        label="Additional Context"
        placeholder="Optional to add Additional Context/Notes..."
        value={value.context}
        onChange={(e) => set('context', e.target.value)}
        disabled={disabled}
      />
    </div>
  )
}

/**
 * Figma: "[3]. Request custom rule" (333:9058) + Filled (333:9224) · Validation (333:9429) ·
 * Submitting (333:9537) · Toast "Request sent" (333:9597). Modal 400 wide, one full-width primary.
 * Send request emails the Cognna detection team and adds the row as Requested.
 */
export function RequestRuleModal({
  onClose,
  onCreated,
  initial = emptyRuleRequest,
}: {
  onClose: () => void
  onCreated?: (r: RuleRequest) => void
  initial?: RuleRequestInput
}) {
  const toast = useToast()
  const [value, setValue] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  const submit = async () => {
    const e = validateRuleRequest(value)
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    setFailed(null)
    try {
      const row = await api.customDetections.request(value)
      toast({
        tone: 'success',
        title: 'Rule request has been sent successfully',
        body: `${row.name} is now Requested. We’ll email you when its status changes.`,
      })
      onCreated?.(row)
      onClose()
    } catch (err) {
      setFailed((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Requesting for custom detection rule"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Button className="w-full" size="lg" loading={busy} onClick={submit} aria-label={busy ? 'Sending request' : undefined}>
          {busy ? null : 'Send request'}
        </Button>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="flex flex-col gap-5"
      >
        {failed && (
          <NotificationBanner tone="error" title="Couldn’t send the request">
            {failed}
          </NotificationBanner>
        )}
        <RuleRequestForm
          value={value}
          onChange={(v) => {
            setValue(v)
            if (Object.keys(errors).length) setErrors(validateRuleRequest(v))
          }}
          errors={errors}
          disabled={busy}
        />
      </form>
    </Modal>
  )
}
