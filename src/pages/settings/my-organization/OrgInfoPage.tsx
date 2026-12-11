import { Link, useLocation } from 'react-router-dom'
import { Edit02Icon } from '@hugeicons/core-free-icons'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Icon } from '@/components/ui/Icon'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { ReactNode } from 'react'

const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-xs font-medium text-fg-secondary">{label}</dt>
      <dd className="text-sm text-fg">{children}</dd>
    </div>
  )
}

function InfoCard({ title, extra, children }: { title: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="animate-enter overflow-hidden rounded-2xl border border-line bg-card" aria-label={title}>
      <header className="flex min-h-[88px] items-center gap-4 border-b border-line px-6">
        <h2 className="flex-1 text-lg font-medium">{title}</h2>
        {extra}
      </header>
      <dl className="grid grid-cols-3 gap-x-10 gap-y-6 px-6 py-6">{children}</dl>
    </section>
  )
}

/** Figma: "Org information" tab (94:2349) — Organization Information + Organization Owner Information cards. */
export function OrgInfoPage() {
  const q = useMockQuery(api.myOrg.getOrg)
  const { search } = useLocation()

  if (q.status === 'loading')
    return (
      <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading organization">
        {[3, 1].map((rows, k) => (
          <div key={k} className="flex flex-col gap-6 rounded-2xl border border-line bg-card p-6">
            <div className="skeleton h-5 w-60 !rounded-sm" />
            <div className="grid grid-cols-3 gap-6">
              {Array.from({ length: rows * 3 }, (_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="skeleton h-3 w-24 !rounded-sm" />
                  <div className="skeleton h-4 w-40 !rounded-sm" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  if (q.status === 'error' || !q.data)
    return (
      <section className="rounded-2xl border border-line bg-card">
        <TableEmptyState type="error" onAction={q.refetch} title="We couldn’t load your organization" body="Check your connection and try again." />
      </section>
    )

  const o = q.data
  return (
    <>
      <InfoCard
        title="Organization Information"
        extra={
          <>
            <span className="rounded-md border border-line-control px-2 py-1 text-sm font-medium text-fg-secondary">{o.kind}</span>
            <Link
              to={`/settings/my-organization/edit${search}`}
              className="ml-6 inline-flex items-center gap-2 px-3 text-base font-medium text-link underline underline-offset-4 hover:text-fg"
            >
              <Icon icon={Edit02Icon} size={22} /> Edit Information
            </Link>
          </>
        }
      >
        <Field label="Organization name">{o.name}</Field>
        <Field label="Subscription Plan">{o.plan}</Field>
        <Field label="Sector">{o.sectors.join(', ') || '—'}</Field>
        <Field label="Headquarters country">{o.country}</Field>
        <Field label="Contact name">{o.contactName}</Field>
        <Field label="Created date">{fmtDate(o.createdAt)}</Field>
        <Field label="Agents">{o.agents}</Field>
        <Field label="Users">{o.users}</Field>
      </InfoCard>
      <InfoCard title="Organization Owner Information">
        <Field label="Owner Name">{o.owner.name}</Field>
        <Field label="Owner Email">{o.owner.email}</Field>
        <Field label="Owner Phone No">{o.owner.phone}</Field>
      </InfoCard>
    </>
  )
}
