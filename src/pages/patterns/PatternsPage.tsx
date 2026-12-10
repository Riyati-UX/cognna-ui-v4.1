import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { TableHeaderCell } from '@/components/blocks/TableHeaderCell'
import { MultiSelectMenu } from '@/patterns/menus/MultiSelectMenu'
import { RowActionsMenu } from '@/patterns/menus/RowActionsMenu'
import { rowActions, type RowActionsVariant } from '@/patterns/menus/rowActions'
import { OrganizationCard } from '@/patterns/organizations/OrganizationCard'
import {
  OrganizationsFilterMenu,
  type OrgFilters,
} from '@/patterns/organizations/OrganizationsFilterMenu'
import { addedByUsers, organizations, sectors, tags } from '@/mocks/data/organizations'
import { patternStatus } from './patternStatus'

/**
 * Pattern gallery — every implemented Product Pattern with its variants, side by side,
 * to review against the Figma "❖ Product Patterns" page (Dashboard UI v4, 41:2).
 */
function Section({ title, node, children }: { title: string; node: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-6">
      <header className="flex items-baseline justify-between">
        <h2 className="text-lg font-medium">{title}</h2>
        <span className="text-xs text-fg-muted">Figma {node}</span>
      </header>
      {children}
    </section>
  )
}

function Variant({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

const opts = (xs: string[]) => xs.map((x) => ({ value: x, label: x }))
const roleOptions = opts(['Owner', 'Admin', 'Analyst', 'Responder', 'Auditor'])

export function PatternsPage() {
  const [role, setRole] = useState<string[]>(['Responder'])
  const [addedBy, setAddedBy] = useState<string[]>(['Mohammed Rami'])
  const [status, setStatus] = useState<string[]>(['Active'])
  const [org, setOrg] = useState<string[]>(['Aramco Saudi Company'])
  const [orgFilters, setOrgFilters] = useState<OrgFilters>({
    sector: ['Bank', 'Education'],
    addedBy: [],
    tags: ['GPO', 'Intune'],
  })

  const done = patternStatus.filter((p) => p.status === 'done').length
  const link = 'text-link hover:underline'

  return (
    <>
      <PageHeader
        title="Product patterns"
        description={`${done} of ${patternStatus.length} patterns implemented. Variants render live with dummy data.`}
        breadcrumb={[{ label: 'Home', to: '/' }, { label: 'Product patterns' }]}
      />

      <Section title="Pattern / Settings / Page" node="43:6963">
        <p className="text-sm text-fg-secondary">
          Live in the app:{' '}
          <Link className={link} to="/settings/organizations?role=super">
            Super User
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=mssp">
            MSSP
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/users?role=client">
            Client
          </Link>
        </p>
      </Section>

      <Section title="Pattern / Organizations / List" node="46:4707">
        <p className="text-sm text-fg-secondary">
          States:{' '}
          <Link className={link} to="/settings/organizations?role=super">
            Default
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=loading">
            Loading
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=empty">
            Empty
          </Link>{' '}
          ·{' '}
          <Link className={link} to="/settings/organizations?role=super&state=error">
            Error
          </Link>
          . No results, Search results and Filtered: type in the search or use Filter on the Default
          list.
        </p>
      </Section>

      <Section title="Pattern / Organizations / Card" node="45:1666">
        <div className="grid grid-cols-2 gap-6">
          <Variant name="MSSP · client count">
            <OrganizationCard org={organizations[0]} />
          </Variant>
          <Variant name="MSSP · Expired">
            <OrganizationCard org={organizations[1]} />
          </Variant>
          <Variant name="Client">
            <OrganizationCard org={organizations[2]} />
          </Variant>
        </div>
      </Section>

      <Section title="Pattern / Table / Header cell" node="53:30252">
        <table className="w-fit border-separate border-spacing-x-10">
          <thead>
            <tr>
              <TableHeaderCell label="Role" width={180} />
              <TableHeaderCell
                label="Role (hover me)"
                width={180}
                filterMenu={() => (
                  <MultiSelectMenu
                    width={220}
                    options={roleOptions}
                    value={role}
                    onChange={setRole}
                    footer="apply"
                    footerLayout="fill"
                  />
                )}
              />
              <TableHeaderCell
                label="Role · filter applied"
                width={180}
                active
                filterMenu={() => (
                  <MultiSelectMenu
                    width={220}
                    options={roleOptions}
                    value={role}
                    onChange={setRole}
                    footer="apply"
                    footerLayout="fill"
                  />
                )}
              />
            </tr>
          </thead>
        </table>
        <p className="text-xs text-fg-muted">
          Filter=None · Hover (filter button) · Active (filter applied). Click the icon to open the
          column filter.
        </p>
      </Section>

      <Section title="Pattern / Organizations / Filter menu" node="46:6019">
        <div className="flex flex-wrap items-start gap-10">
          <Variant name="Filter by (click a row to open its submenu)">
            <OrganizationsFilterMenu
              value={orgFilters}
              onChange={setOrgFilters}
              options={{
                sector: opts(sectors.slice(0, 6)),
                addedBy: addedByUsers.map((u) => ({
                  value: u.email,
                  label: u.name,
                  description: u.email,
                })),
                tags: opts(tags),
              }}
            />
          </Variant>
          <Variant name="Tags · Create (type “Sales”)">
            <MultiSelectMenu
              width={260}
              options={opts(tags)}
              value={[]}
              onChange={() => {}}
              search="Search ..."
              creatable
              footer="reset"
            />
          </Variant>
          <Variant name="Column · Role">
            <MultiSelectMenu
              width={220}
              options={roleOptions}
              value={role}
              onChange={setRole}
              footer="apply"
              footerLayout="fill"
            />
          </Variant>
          <Variant name="Column · Added by">
            <MultiSelectMenu
              width={260}
              options={opts([
                'Mohammed Rami',
                'Khaled Aymen',
                'Sameer Ahmed',
                'Nahal Ahmed',
                'Saber Ibraheem',
                'Jamal Yasser',
              ])}
              value={addedBy}
              onChange={setAddedBy}
              search="Search by user name"
              footer="apply"
            />
          </Variant>
          <Variant name="Column · Status">
            <MultiSelectMenu
              width={220}
              options={opts(['Active', 'Inactive', 'Invited'])}
              value={status}
              onChange={setStatus}
              footer="apply"
            />
          </Variant>
          <Variant name="Column · Organization">
            <MultiSelectMenu
              width={260}
              options={opts(['Aramco Saudi Company', 'Mamlaka-Corp', 'Futureminds academy'])}
              value={org}
              onChange={setOrg}
              search="Search by organization name"
              footer="apply"
            />
          </Variant>
        </div>
      </Section>

      <Section title="Pattern / Menus / Row actions" node="46:31590">
        <div className="flex flex-wrap items-start gap-6">
          {(Object.keys(rowActions) as RowActionsVariant[]).map((v) => (
            <Variant key={v} name={v}>
              <RowActionsMenu variant={v} />
            </Variant>
          ))}
        </div>
      </Section>

      <Section title="All patterns" node="41:2">
        <ul className="grid grid-cols-3 gap-x-8 gap-y-1 text-sm">
          {patternStatus.map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span
                aria-hidden
                className={p.status === 'done' ? 'text-[var(--tone-green-fg)]' : 'text-fg-disabled'}
              >
                {p.status === 'done' ? '●' : '○'}
              </span>
              <span className={p.status === 'done' ? 'text-fg' : 'text-fg-muted'}>{p.name}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
