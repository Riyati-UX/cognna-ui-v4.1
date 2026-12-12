import { useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircleIcon, Delete02Icon, PlusSignIcon } from '@hugeicons/core-free-icons'
import { InputField, SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import {
  isValidSeed,
  seedTypes,
  workflows,
  type CollectionInput,
  type SeedInput,
  type SeedType,
  type Workflow,
} from '@/mocks/discover/attackSurface'
import { api } from '@/mocks/api'

/** Stacked full-width footer actions (Figma "Modal / Footer" vertical). */
export function StackedActions({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-col gap-3 [&>button]:w-full">{children}</div>
}

interface Row extends SeedInput {
  key: number
}
let k = 0

/**
 * Figma: "Pattern / Attack Surface / Collection form" in "Modal" — New Collection [3]
 * (283:14348), Choose workflow [3.1], Three seeds [3.2], Validation [3.3], Submitting [3.4],
 * toast "Collection added" [3.5]; Edit collection [3.6] (Save changes).
 */
export function CollectionFormModal({
  mode,
  initial,
  collectionId,
  onClose,
  onDone,
}: {
  mode: 'new' | 'edit'
  initial?: CollectionInput
  collectionId?: string
  onClose: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(initial?.name ?? '')
  const [workflow, setWorkflow] = useState<Workflow | ''>(initial?.workflow ?? '')
  const [rows, setRows] = useState<Row[]>(() =>
    (initial?.seeds.length ? initial.seeds : [{ name: '', type: 'Domain' as SeedType }]).map((s) => ({ ...s, key: ++k })),
  )
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const errors = {
    name: !name.trim() ? 'Collection title is required.' : undefined,
    workflow: !workflow ? 'Choose a scan workflow.' : undefined,
    seeds: rows.map((r) =>
      !r.name.trim()
        ? 'Enter a domain, IP address or netblock.'
        : !isValidSeed(r.name)
          ? 'Enter a valid domain, IP address or netblock.'
          : rows.some((x) => x.key !== r.key && x.name.trim() === r.name.trim() && x.key < r.key)
            ? 'This seed is already in the list.'
            : undefined,
    ),
  }
  const invalid = !!errors.name || !!errors.workflow || errors.seeds.some(Boolean)
  const show = (e?: string) => (submitted ? e : undefined)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (invalid) return
    setBusy(true)
    setError(null)
    const input: CollectionInput = { name: name.trim(), workflow: workflow as Workflow, seeds: rows.map(({ name: n, type }) => ({ name: n.trim(), type })) }
    const req = mode === 'new' ? api.attackSurface.createCollection(input) : api.attackSurface.updateCollection(collectionId!, input)
    req
      .then(() => {
        toast(
          mode === 'new'
            ? { tone: 'success', title: 'Collection added', body: `${input.name} is ready. Its first scan starts in a few minutes.` }
            : { tone: 'success', title: 'Collection updated', body: `Changes to ${input.name} were saved.` },
        )
        onDone()
      })
      .catch((err: Error) => {
        setError(err.message)
        setBusy(false)
      })
  }

  const update = (key: number, patch: Partial<SeedInput>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  return (
    <Modal
      title={mode === 'new' ? 'New Collection' : 'Edit Collection'}
      onClose={onClose}
      busy={busy}
      footer={
        <StackedActions>
          <Button type="submit" form="collection-form" loading={busy}>
            {mode === 'new' ? 'Add Collection' : 'Save changes'}
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
        </StackedActions>
      }
    >
      <form id="collection-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <NotificationBanner tone="error" title={mode === 'new' ? 'Couldn’t add the collection' : 'Couldn’t save your changes'}>{error}</NotificationBanner>}
        <InputField
          label="Collection Title"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Corporate perimeter"
          maxLength={60}
          error={show(errors.name)}
          disabled={busy}
          data-autofocus
        />
        <SelectField
          label="Choose Scan Workflow"
          required
          value={workflow}
          onChange={(e) => setWorkflow(e.target.value as Workflow)}
          placeholder="What you would like to achieve"
          options={workflows.map((w) => ({ value: w, label: w }))}
          error={show(errors.workflow)}
          disabled={busy}
        />
        <fieldset className="flex flex-col gap-3" disabled={busy}>
          <legend className="mb-1 flex flex-col gap-1">
            <span className="text-sm font-medium">Add Seeds</span>
            <span className="text-xs text-fg-muted">You have to add at least one seed. ASM will auto-determine the seed type on your behalf.</span>
          </legend>
          {rows.map((r, i) => (
            <div key={r.key} className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
              <InputField
                label="Seed"
                required
                value={r.name}
                onChange={(e) => update(r.key, { name: e.target.value })}
                placeholder="www.example.com"
                error={show(errors.seeds[i])}
              />
              </div>
              <div className="w-[148px] shrink-0">
              <SelectField
                label="Type"
                required
                value={r.type}
                onChange={(e) => update(r.key, { type: e.target.value as SeedType })}
                options={seedTypes.map((t) => ({ value: t, label: t }))}
              />
              </div>
              {rows.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove seed ${r.name || i + 1}`}
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                  className="mt-7 grid size-10 shrink-0 place-items-center rounded-md border border-line-brand text-fg-secondary hover:bg-control-hover hover:text-fg"
                >
                  <Icon icon={Delete02Icon} size={20} />
                </button>
              )}
            </div>
          ))}
          <div>
            <Button
              variant="secondary"
              leftIcon={<Icon icon={PlusSignIcon} size={20} />}
              onClick={() => setRows((rs) => [...rs, { key: ++k, name: '', type: 'Domain' }])}
              disabled={rows.length >= 10}
            >
              New Seed
            </Button>
          </div>
        </fieldset>
        {submitted && invalid && (
          <p className="flex items-center gap-1 text-xs text-error" role="alert">
            <Icon icon={AlertCircleIcon} size={14} /> Fix the highlighted fields to continue.
          </p>
        )}
      </form>
    </Modal>
  )
}

/** Figma: "Add Seed" [4] (283:15642) + Validation [4.1]; toast "Seed added" [4.2]. */
export function AddSeedModal({
  collectionId,
  collectionName,
  existing,
  onClose,
  onDone,
}: {
  collectionId: string
  collectionName: string
  existing: string[]
  onClose: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [type, setType] = useState<SeedType>('Domain')
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const err = !name.trim()
    ? 'Enter a domain, IP address or netblock.'
    : !isValidSeed(name)
      ? 'Enter a valid domain, IP address or netblock.'
      : existing.includes(name.trim())
        ? 'This seed is already in the collection.'
        : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (err) return
    setBusy(true)
    setError(null)
    api.attackSurface
      .addSeed(collectionId, { name: name.trim(), type })
      .then(() => {
        toast({ tone: 'success', title: 'Seed added', body: `${name.trim()} is now monitored in ${collectionName}.` })
        onDone()
      })
      .catch((x: Error) => {
        setError(x.message)
        setBusy(false)
      })
  }

  return (
    <Modal
      title="Add Seed"
      description="Start monitoring a new domain"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="seed-form" loading={busy}>
            Add Seed
          </Button>
        </>
      }
    >
      <form id="seed-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error && <NotificationBanner tone="error" title="Couldn’t add the seed">{error}</NotificationBanner>}
        <InputField
          label="Seed"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="www.example.com"
          error={submitted ? err : undefined}
          disabled={busy}
          data-autofocus
        />
        <SelectField
          label="Type"
          required
          value={type}
          onChange={(e) => setType(e.target.value as SeedType)}
          options={seedTypes.map((t) => ({ value: t, label: t }))}
          disabled={busy}
        />
      </form>
    </Modal>
  )
}
