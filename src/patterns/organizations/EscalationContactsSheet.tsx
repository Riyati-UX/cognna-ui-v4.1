import { useCallback, useMemo, useState } from 'react'
import { Mail01Icon, Search01Icon, UserSearch01Icon } from '@hugeicons/core-free-icons'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { InputField } from '@/components/forms/Fields'
import { SidePanel } from '@/components/layout/SidePanel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { Tabs } from '@/components/ui/Tabs'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { EscalationContact, TierId } from '@/mocks/settings/myOrganization'
import type { ManualContactInput } from '@/mocks/settings/myOrganization'
import { emailOk, escalationTiers, tierLabel } from './EscalationTiers'

const codes = [
  { value: '+966', label: 'SA +966' },
  { value: '+971', label: 'AE +971' },
  { value: '+20', label: 'EG +20' },
  { value: '+974', label: 'QA +974' },
  { value: '+965', label: 'KW +965' },
]

function splitPhone(p: string | null) {
  if (!p) return { code: '+966', num: '' }
  const c = codes.find((x) => p.startsWith(x.value))
  return { code: c?.value ?? '+966', num: (c ? p.slice(c.value.length) : p).replace(/\D/g, '') }
}

/**
 * Figma: "Pattern / Organizations / Add contacts sheet" — Platform users (94:6202), Add manually with
 * validation (94:6470). Side panel 480: tier badge, tabs, searchable user list (one tier per person;
 * "No phone" / "Not available" hints), manual form (name, job title, email, phone). Also edits a manual contact.
 */
export function EscalationContactsSheet({
  orgId,
  tier,
  editing,
  onClose,
  onDone,
}: {
  orgId: string
  tier: TierId
  /** Edit an existing manual contact. */
  editing?: EscalationContact
  onClose: () => void
  /** Called after a successful save with a toast-ready message. */
  onDone: (message: string) => void
}) {
  const t = escalationTiers[tier - 1]
  const [tab, setTab] = useState<'platform' | 'manual'>(editing ? 'manual' : 'platform')
  const load = useCallback(() => api.myOrg.getPlatformUsers(orgId), [orgId])
  const users = useMockQuery(load)
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string[]>([])

  const ph = splitPhone(editing?.phone ?? null)
  const [m, setM] = useState({ name: editing?.name ?? '', jobTitle: editing?.jobTitle ?? '', email: editing?.email ?? '', code: ph.code, phone: ph.num })
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const available = users.data?.filter((u) => u.tier === null).length ?? 0
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (users.data ?? [])
      .filter((u) => !s || [u.name, u.email, u.jobTitle].some((x) => x.toLowerCase().includes(s)))
      .sort((a, b) => Number(a.tier !== null) - Number(b.tier !== null))
  }, [users.data, q])

  const mErr = {
    name: !m.name.trim() ? 'Enter the full name' : undefined,
    jobTitle: !m.jobTitle.trim() ? 'Enter the job title' : undefined,
    email: !m.email.trim() ? 'Enter the email' : !emailOk(m.email) ? 'Enter a valid email' : undefined,
    phone: !m.phone.trim() ? 'Enter the phone number' : !/^\d{7,12}$/.test(m.phone.trim()) ? 'Enter 7–12 digits' : undefined,
  }
  const show = (k: keyof typeof mErr) => (touched[k] || touched.submit ? mErr[k] : undefined)
  const manualValid = !Object.values(mErr).some(Boolean)

  const submit = async () => {
    setError(null)
    if (tab === 'manual') {
      setTouched((x) => ({ ...x, submit: true }))
      if (!manualValid) return
    } else if (!picked.length) return
    setBusy(true)
    try {
      if (tab === 'platform') {
        await api.myOrg.addPlatformContacts(orgId, tier, picked)
        onDone(`${picked.length} contact${picked.length > 1 ? 's' : ''} added to ${tierLabel(tier)}`)
      } else {
        const input: ManualContactInput = { name: m.name.trim(), jobTitle: m.jobTitle.trim(), email: m.email.trim(), phone: `${m.code} ${m.phone.trim()}` }
        if (editing) await api.myOrg.updateManualContact(orgId, editing.id, input)
        else await api.myOrg.addManualContact(orgId, tier, input)
        onDone(editing ? `${input.name} updated` : `${input.name} added to ${tierLabel(tier)}`)
      }
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const primary =
    tab === 'platform'
      ? picked.length
        ? `Add ${picked.length} contact${picked.length > 1 ? 's' : ''}`
        : 'Add contacts'
      : editing
        ? 'Save changes'
        : 'Add contact'

  return (
    <SidePanel
      title={editing ? 'Edit contact' : 'Add contact'}
      width={480}
      busy={busy}
      onClose={onClose}
      subtitle={
        <span className="flex items-center gap-2 text-sm font-normal text-fg-secondary">
          <Badge tone={t.tone}>{tierLabel(tier)}</Badge>
          {t.focus}
        </span>
      }
      footer={
        <div className="flex w-full items-center gap-3">
          {tab === 'platform' && <span className="mr-auto text-sm text-fg-muted">{picked.length} selected</span>}
          <Button variant="secondary" size="lg" className={cn('!bg-transparent', tab === 'manual' && 'ml-auto')} onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button size="lg" onClick={submit} loading={busy} disabled={tab === 'platform' ? !picked.length : touched.submit && !manualValid}>
            {busy ? 'Saving…' : primary}
          </Button>
        </div>
      }
    >
      <div className="-mx-5 flex flex-col gap-4">
        {!editing && (
          <Tabs
            variant="line"
            label="Contact source"
            className="[&>button]:flex-1 [&>button]:justify-center"
            items={[
              { id: 'platform', label: 'Platform users' },
              { id: 'manual', label: 'Add manually' },
            ]}
            value={tab}
            onChange={setTab}
          />
        )}
        <div className="flex flex-col gap-4 px-5">
          {error && <NotificationBanner tone="error" title="Couldn’t save the contact">{error}</NotificationBanner>}

          {tab === 'platform' ? (
            <>
              <label className="flex h-10 items-center gap-2 px-2 text-fg-muted">
                <Icon icon={Search01Icon} size={20} />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search users by name, email or job title"
                  aria-label="Search users"
                  className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
                />
              </label>
              {users.status === 'success' && (
                <p className="text-xs text-fg-muted">
                  {available} of {users.data.length} users available · each person can be in one tier only
                </p>
              )}
              {users.status === 'loading' &&
                Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-14 !rounded-md" style={{ animationDelay: `${i * 80}ms` }} />)}
              {users.status === 'error' && <TableEmptyState type="error" onAction={users.refetch} title="We couldn’t load users" />}
              {users.status === 'success' && users.data.length === 0 && (
                <TableEmptyState type="no-records" icon={UserSearch01Icon} title="No platform users yet" body="Invite users first, or add this person manually." />
              )}
              {users.status === 'success' && users.data.length > 0 && list.length === 0 && (
                <TableEmptyState type="no-search-results" title={`No users match “${q}”`} body="Check the spelling, or add them manually." onAction={() => setQ('')} actionLabel="Clear search" />
              )}
              <ul className="flex flex-col" role="group" aria-label="Platform users">
                {list.map((u) => {
                  const taken = u.tier !== null
                  const on = picked.includes(u.id)
                  return (
                    <li key={u.id} className="border-b border-line last:border-b-0">
                      <label className={cn('flex items-center gap-4 py-3', taken ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={on}
                          disabled={taken}
                          onChange={() => setPicked((p) => (on ? p.filter((x) => x !== u.id) : [...p, u.id]))}
                        />
                        <Checkbox checked={on} className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm">{u.name}</span>
                          <span className="truncate text-xs text-fg-muted">
                            {u.jobTitle} · {u.email}
                          </span>
                        </span>
                        {taken ? (
                          <span title={`Already in Tier ${u.tier}`}>
                            <Badge tone="gray">In Tier {u.tier}</Badge>
                          </span>
                        ) : (
                          !u.phone && <Badge tone="gray">No phone</Badge>
                        )}
                      </label>
                    </li>
                  )
                })}
              </ul>
              {users.status === 'success' && (
                <button type="button" onClick={() => setTab('manual')} className="mx-auto py-4 text-base font-medium text-link underline underline-offset-4 hover:text-fg">
                  Can’t find someone? Add them manually.
                </button>
              )}
            </>
          ) : (
            <form
              noValidate
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              {editing ? (
                <p className="text-sm text-fg-muted">Manual contacts don’t sync with any profile. Keep their details up to date here.</p>
              ) : (
                <p className="text-sm text-fg-muted">Use this for people without a COGNNA account, such as vendors or board members.</p>
              )}
              <InputField label="Full name" required value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} onBlur={() => setTouched((x) => ({ ...x, name: true }))} error={show('name')} autoComplete="name" />
              <InputField label="Job title" required value={m.jobTitle} onChange={(e) => setM({ ...m, jobTitle: e.target.value })} onBlur={() => setTouched((x) => ({ ...x, jobTitle: true }))} error={show('jobTitle')} />
              <InputField
                label="Email"
                required
                type="email"
                prefix={<Icon icon={Mail01Icon} size={18} />}
                value={m.email}
                placeholder="name@company.com"
                onChange={(e) => setM({ ...m, email: e.target.value })}
                onBlur={() => setTouched((x) => ({ ...x, email: true }))}
                error={show('email')}
                autoComplete="email"
              />
              <div className="flex flex-col gap-2">
                <label htmlFor="esc-phone" className="flex gap-1 text-sm font-medium">
                  Phone No <span className="text-required" aria-hidden>*</span>
                </label>
                <div className={cn('flex h-10 items-center rounded-[var(--input-radius)] border bg-inset focus-within:border-line-focus', show('phone') ? 'border-error-solid' : 'border-line-control')}>
                  <select
                    aria-label="Country code"
                    value={m.code}
                    onChange={(e) => setM({ ...m, code: e.target.value })}
                    className="h-full appearance-none border-r border-line-control bg-transparent px-3 text-sm text-fg-secondary outline-none"
                  >
                    {codes.map((c) => (
                      <option key={c.value} value={c.value} className="bg-raised">
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id="esc-phone"
                    inputMode="tel"
                    value={m.phone}
                    placeholder="5XXXXXXXX"
                    aria-invalid={!!show('phone') || undefined}
                    onChange={(e) => setM({ ...m, phone: e.target.value.replace(/[^\d]/g, '') })}
                    onBlur={() => setTouched((x) => ({ ...x, phone: true }))}
                    className="h-full flex-1 bg-transparent px-3 text-sm text-fg outline-none placeholder:text-fg-muted"
                  />
                </div>
                {show('phone') ? (
                  <p role="alert" className="text-xs text-error">
                    {show('phone')}
                  </p>
                ) : (
                  !editing && <p className="text-xs text-fg-muted">Manual contacts don’t sync with any profile. Keep their details up to date here.</p>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </SidePanel>
  )
}
