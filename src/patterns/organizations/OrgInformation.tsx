import type { ReactNode } from 'react'
import { PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import type { OrgRecord } from '@/mocks/settings/organizations'

/**
 * Figma: "Pattern / Organizations / Org information" — View Organization (58:31435) header cards:
 * "Organization Information" (Type badge + Edit Information link; Name, Subscription Plan, Sector,
 * Headquarters Country, Created date, Agents, Users) and "Organization Owner Information" (Name, Email, Phone No).
 * Loading: same cards with skeleton values.
 */
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

function InfoCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[var(--card-radius)] border border-line bg-card">
      <header className="flex min-h-[88px] items-center gap-6 border-b border-line px-6 py-5">
        <h2 className="flex-1 text-base font-medium">{title}</h2>
        {action}
      </header>
      <dl className="grid grid-cols-3 gap-x-6 gap-y-5 px-6 py-6">{children}</dl>
    </section>
  )
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs font-medium text-fg-muted">{label}</dt>
      <dd className="truncate text-sm">{children}</dd>
    </div>
  )
}

const sk = (w: string) => <span className={`skeleton mt-1 block h-3 rounded-sm ${w}`} />

export function OrgInformation({ org, onEdit }: { org?: OrgRecord; onEdit?: () => void }) {
  const v = (x: ReactNode, w = 'w-28') => (org ? x : sk(w))
  return (
    <div className="flex flex-col gap-6" aria-busy={!org || undefined}>
      <InfoCard
        title="Organization Information"
        action={
          org && (
            <>
              <span className="flex h-7 items-center rounded-md border border-[var(--tone-gray-border)] px-2 text-sm font-medium text-[var(--tone-gray-fg)]">
                {org.type}
              </span>
              {onEdit && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="flex h-10 items-center gap-2 rounded-md px-3 text-base font-medium text-link underline underline-offset-4 hover:bg-control-hover"
                >
                  <Icon icon={PencilEdit02Icon} size={24} /> Edit Information
                </button>
              )}
            </>
          )
        }
      >
        <Item label="Name">{v(org?.name, 'w-40')}</Item>
        <Item label="Subscription Plan">{v(org?.plan)}</Item>
        <Item label="Sector">{v(org?.sectors.join(', '), 'w-36')}</Item>
        <Item label="Headquarters Country">{v(org?.country, 'w-12')}</Item>
        <Item label="Created date">{v(org && fmtDate(org.createdAt), 'w-20')}</Item>
        <Item label="Agents">{v(org?.agents, 'w-8')}</Item>
        <Item label="Users">{v(org?.users, 'w-8')}</Item>
        {org?.type === 'Client' && org.mssp && <Item label="MSSP">{org.mssp.name}</Item>}
      </InfoCard>
      <InfoCard title="Organization Owner Information">
        <Item label="Name">{v(org && `${org.owner.firstName} ${org.owner.lastName}`, 'w-32')}</Item>
        <Item label="Email">{v(org?.owner.email, 'w-40')}</Item>
        <Item label="Phone No">{v(org && `${org.owner.phoneCode} ${org.owner.phone}`, 'w-28')}</Item>
      </InfoCard>
    </div>
  )
}
