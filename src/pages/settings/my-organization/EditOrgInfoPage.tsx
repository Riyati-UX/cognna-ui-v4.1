import { useRef, useState } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router-dom'
import { ArrowDown01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { FieldShell, InputField, SelectField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { countries, sectorOptions, type OrgInfoInput } from '@/mocks/settings/myOrganization'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { DiscardChangesModal } from '@/patterns/organizations/SlaDiscardModal'
import { useSettingsCrumbs } from '../settingsCrumbs'

/** Figma: "Edit Organization Information" (94:3707) + cancel warning (95:6954). */
export function EditOrgInfoPage() {
  useSettingsCrumbs([{ label: 'Edit organization' }])
  const q = useMockQuery(api.myOrg.getOrg)
  const nav = useNavigate()
  const { search } = useLocation()
  const toast = useToast()
  const [f, setF] = useState<OrgInfoInput | null>(null)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const leaving = useRef(false)

  if (q.data && !f) setF({ name: q.data.name, sectors: [...q.data.sectors], country: q.data.country })

  const dirty =
    !!f && !!q.data && (f.name !== q.data.name || f.country !== q.data.country || f.sectors.join('|') !== q.data.sectors.join('|'))
  const blocker = useBlocker(() => dirty && !leaving.current)
  const back = () => {
    leaving.current = true
    nav(`/settings/my-organization${search}`)
  }

  if (q.status === 'error')
    return (
      <section className="rounded-2xl border border-line bg-card">
        <TableEmptyState type="error" onAction={q.refetch} title="We couldn’t load your organization" />
      </section>
    )
  if (!f)
    return (
      <div className="flex flex-col gap-6 rounded-2xl border border-line bg-card p-6" aria-busy="true">
        <div className="skeleton h-5 w-72 !rounded-sm" />
        <div className="grid grid-cols-2 gap-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[72px] !rounded-md" />
          ))}
        </div>
      </div>
    )

  const errors = {
    name: !f.name.trim() ? 'Enter the organization name' : f.name.trim().length < 2 ? 'Use at least 2 characters' : undefined,
    sectors: f.sectors.length === 0 ? 'Select at least one sector' : undefined,
    country: !f.country ? 'Select the headquarters country' : undefined,
  }
  const show = (k: keyof typeof errors) => (touched[k] || touched.submit ? errors[k] : undefined)

  const save = async () => {
    setTouched((t) => ({ ...t, submit: true }))
    if (Object.values(errors).some(Boolean)) return
    setBusy(true)
    setError(null)
    try {
      await api.myOrg.updateOrg({ ...f, name: f.name.trim() })
      toast({ tone: 'success', title: 'Organization information saved' })
      back()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <form
        noValidate
        className="contents"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <section className="animate-enter overflow-hidden rounded-2xl border border-line bg-card" aria-labelledby="edit-org">
          <h2 id="edit-org" className="border-b border-line px-6 py-5 text-lg font-medium">
            Edit Organization Information
          </h2>
          <div className="flex flex-col gap-6 px-6 py-6">
            {error && <NotificationBanner tone="error" title="Couldn’t save your changes">{error}</NotificationBanner>}
            <div className="grid grid-cols-2 gap-x-6 gap-y-6">
              <InputField
                label="Organization Name"
                required
                value={f.name}
                maxLength={80}
                onChange={(e) => setF({ ...f, name: e.target.value })}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                error={show('name')}
                className="[&_input]:h-12"
              />
              <SectorField value={f.sectors} onChange={(sectors) => setF({ ...f, sectors })} onBlur={() => setTouched((t) => ({ ...t, sectors: true }))} error={show('sectors')} />
              <SelectField
                label="Headquarters Country"
                required
                value={f.country}
                placeholder="Select country"
                options={countries.map((c) => ({ value: c, label: c }))}
                onChange={(e) => setF({ ...f, country: e.target.value })}
                error={show('country')}
                className="[&_select]:h-12"
              />
            </div>
          </div>
        </section>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card px-6 py-5">
          <button
            type="button"
            onClick={() => (dirty ? setAskDiscard(true) : back())}
            disabled={busy}
            className="inline-flex items-center gap-2 px-7 text-base font-medium text-link underline underline-offset-4 hover:text-fg disabled:opacity-50"
          >
            <Icon icon={Cancel01Icon} size={20} /> Cancel
          </button>
          <Button type="submit" size="lg" className="ml-auto" loading={busy}>
            {busy ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>

      {askDiscard && (
        <DiscardChangesModal
          onKeep={() => setAskDiscard(false)}
          onDiscard={() => {
            setAskDiscard(false)
            back()
          }}
        />
      )}
      {blocker.state === 'blocked' && <DiscardChangesModal onKeep={() => blocker.reset()} onDiscard={() => blocker.proceed()} />}
    </>
  )
}

/** Sector of work: chips + multi-select drop list. */
function SectorField({ value, onChange, onBlur, error }: { value: string[]; onChange: (v: string[]) => void; onBlur: () => void; error?: string }) {
  return (
    <FieldShell id="org-sectors" label="Sector of work" required error={error}>
      <Popover
        className="w-full"
        trigger={({ open, toggle }) => (
          <div
            className={cn(
              'flex min-h-12 w-full items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-3 py-2',
              error ? 'border-error-solid' : open ? 'border-line-focus' : 'border-line-control hover:border-line-strong',
            )}
          >
            <div className="flex flex-1 flex-wrap gap-1.5">
              {value.length === 0 && <span className="text-sm text-fg-muted">Select sectors</span>}
              {value.map((s) => (
                <span key={s} className="animate-pop inline-flex h-6 items-center gap-1 rounded-sm bg-control px-2 text-xs font-medium text-fg-secondary">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} onClick={() => (onChange(value.filter((x) => x !== s)), onBlur())} className="hover:text-fg">
                    <Icon icon={Cancel01Icon} size={12} />
                  </button>
                </span>
              ))}
            </div>
            {value.length > 0 && (
              <button type="button" aria-label="Clear sectors" onClick={() => (onChange([]), onBlur())} className="text-fg-secondary hover:text-fg">
                <Icon icon={Cancel01Icon} size={18} />
              </button>
            )}
            <button
              id="org-sectors"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-label="Choose sectors"
              onClick={() => {
                if (open) onBlur()
                toggle()
              }}
              className="text-fg-secondary hover:text-fg"
            >
              <Icon icon={ArrowDown01Icon} size={20} className={cn('transition-transform', open && 'rotate-180')} />
            </button>
          </div>
        )}
      >
        {() => (
          <div className="animate-pop origin-top-left">
            <MultiSelectMenu options={sectorOptions.map((s) => ({ value: s, label: s }))} value={value} onChange={onChange} search="Search sectors" width={300} label="Sectors" />
          </div>
        )}
      </Popover>
    </FieldShell>
  )
}
