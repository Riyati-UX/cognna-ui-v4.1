import { useState } from 'react'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { DASHBOARD_LIMIT, type CustomDashboard } from '@/mocks/data/dashboard'
import { FormField } from '../DashboardDialogs'

export const dashboardNameError = (name: string, list: CustomDashboard[], self?: string) => {
  const n = name.trim()
  if (!n || n === 'Untitled dashboard') return 'Enter a dashboard name.'
  if (n.length > 60) return 'Use 60 characters or fewer.'
  if (list.some((d) => d.id !== self && !d.archived && d.name.toLowerCase() === n.toLowerCase()))
    return 'You already have a dashboard with this name.'
  return null
}

/**
 * Figma: AI Custom Dashboards › "Save dashboard" modal (232:18890). Name, description (0/1000),
 * "Set as my default dashboard"; footnote "Saved dashboards appear in the Dashboard switcher.
 * N of 10 used." Validates the name, shows Loading on Save and keeps the modal open on failure.
 */
export function SaveDashboardModal({
  initial,
  all,
  used,
  widgetCount,
  onClose,
  onSave,
}: {
  initial: { name: string; description: string; isDefault: boolean }
  all: CustomDashboard[]
  used: number
  widgetCount: number
  onClose: () => void
  onSave: (v: { name: string; description: string; isDefault: boolean }) => Promise<string | null>
}) {
  const [name, setName] = useState(initial.name === 'Untitled dashboard' ? '' : initial.name)
  const [description, setDescription] = useState(initial.description)
  const [isDefault, setIsDefault] = useState(initial.isDefault)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const err = touched ? dashboardNameError(name, all) : null
  const submit = async () => {
    setTouched(true)
    if (dashboardNameError(name, all)) return
    setBusy(true)
    setError(null)
    const e = await onSave({ name: name.trim(), description: description.trim(), isDefault })
    setBusy(false)
    if (e) setError(e)
  }
  return (
    <Modal
      title="Save dashboard"
      description={`${widgetCount} ${widgetCount === 1 ? 'widget' : 'widgets'} will be saved with this dashboard.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Save dashboard
          </Button>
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
        <FormField
          label="Dashboard name"
          required
          autoFocus
          value={name}
          onChange={(v) => (setName(v), setTouched(true))}
          max={80}
          error={err ?? undefined}
          placeholder="e.g. Identity & access risk"
        />
        <FormField
          label="Description"
          optional
          multiline
          max={1000}
          value={description}
          onChange={setDescription}
          placeholder="What is this dashboard for?"
        />
        <CheckboxField
          label="Set as my default dashboard"
          checked={isDefault}
          onChange={setIsDefault}
        />
        <p className="text-xs text-fg-muted">
          Saved dashboards appear in the Dashboard switcher. {used} of {DASHBOARD_LIMIT} used.
        </p>
        {error && (
          <p
            role="alert"
            className="animate-enter rounded-md border border-error-border bg-error-bg px-3 py-2 text-xs text-error"
          >
            {error}
          </p>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
