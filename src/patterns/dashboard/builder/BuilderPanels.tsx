import { useState, type ReactNode } from 'react'
import {
  Alert02Icon,
  Archive02Icon,
  Copy01Icon,
  DashboardSquare01Icon,
  Delete02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  SparklesIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { Button } from '@/components/ui/Button'
import { DropListDivider, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { cn } from '@/lib/cn'
import {
  DASHBOARD_LIMIT,
  widgetCatalog,
  type CustomDashboard,
  type DashboardWidget,
  type Viz,
} from '@/mocks/data/dashboard'
import { dateRanges, type DateRange } from '@/mocks/data/home'
import type { DialogKind } from '../DashboardDialogs'
import { FormField } from '../DashboardDialogs'

/** Right-hand builder panel shell (300 wide, alpha card like the widget library). */
export function BuilderPanel({
  title,
  badge,
  children,
  label,
}: {
  title: string
  badge?: ReactNode
  children: ReactNode
  label?: string
}) {
  return (
    <aside
      aria-label={label ?? title}
      className="animate-fade flex w-[340px] shrink-0 flex-col gap-4 self-start rounded-2xl border border-line-brand bg-alpha-50 p-4 backdrop-blur-[6px]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium">{title}</h2>
        {badge}
      </div>
      {children}
    </aside>
  )
}

/* ---------------- My dashboards ---------------- */

/**
 * Figma: AI Custom Dashboards › "My dashboards" (232:16290). "3 of 10" badge, list with
 * "Updated … · Default", a "…" menu per item and Create new dashboard. At 10 of 10 the badge
 * turns red, a warning explains the limit and Create is disabled. Loading / error / empty too.
 */
export function MyDashboardsPanel({
  status,
  list,
  used,
  currentId,
  onRetry,
  onOpen,
  onEdit,
  onAction,
  onCreate,
}: {
  status: 'loading' | 'error' | 'success'
  list: CustomDashboard[]
  used: number
  currentId?: string
  onRetry: () => void
  onOpen: (d: CustomDashboard) => void
  onEdit: (d: CustomDashboard) => void
  onAction: (kind: DialogKind, d: CustomDashboard) => void
  onCreate: () => void
}) {
  const full = used >= DASHBOARD_LIMIT
  const mine = list.filter((d) => d.owner === 'you' && !d.archived)
  return (
    <BuilderPanel
      title="My dashboards"
      badge={
        status === 'success' && (
          <span
            className={cn(
              'rounded-md border px-2 py-0.5 text-xs font-medium',
              full
                ? 'border-error-border bg-error-bg text-error'
                : 'border-line-overlay bg-control text-fg-secondary',
            )}
          >
            {used} of {DASHBOARD_LIMIT}
          </span>
        )
      }
    >
      {status === 'loading' && (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading your dashboards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 py-2">
              <span className="skeleton size-8 rounded-md" />
              <span className="flex flex-1 flex-col gap-2">
                <span className="skeleton h-3 w-3/4" />
                <span className="skeleton h-2.5 w-1/2" />
              </span>
            </div>
          ))}
        </div>
      )}
      {status === 'error' && (
        <div role="alert" className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="text-sm font-medium">Couldn’t load your dashboards</p>
          <p className="text-xs text-fg-muted">Check your connection and try again.</p>
          <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
            Try again
          </Button>
        </div>
      )}
      {status === 'success' && (
        <>
          {full && (
            <div
              role="alert"
              className="flex gap-3 rounded-md border border-[var(--tone-yellow-border)] bg-[var(--tone-yellow-bg)] p-3 text-sm"
            >
              <Icon
                icon={Alert02Icon}
                size={20}
                className="shrink-0 text-[var(--tone-yellow-fg)]"
              />
              <div className="flex flex-col gap-1">
                <p className="font-bold">You’ve reached {DASHBOARD_LIMIT} custom dashboards</p>
                <p className="text-fg-secondary">
                  Delete or archive a dashboard to create a new one.
                </p>
              </div>
            </div>
          )}
          {mine.length === 0 ? (
            <div className="flex flex-col items-center gap-1 py-6 text-center">
              <p className="text-sm font-medium">No custom dashboards yet</p>
              <p className="text-xs text-fg-muted">
                Dashboards you save appear here and in the Dashboard switcher.
              </p>
            </div>
          ) : (
            <ul className="flex max-h-[520px] flex-col overflow-y-auto">
              {mine.map((d, i) => (
                <li
                  key={d.id}
                  className={cn(
                    'animate-enter stagger group flex items-center gap-3 border-b border-line-subtle py-3 last:border-0',
                    d.id === currentId && 'rounded-md bg-selected px-2',
                  )}
                  style={{ ['--i' as string]: i }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-error-bg text-error">
                    <Icon icon={DashboardSquare01Icon} size={16} />
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpen(d)}
                    className="flex min-w-0 flex-1 flex-col text-left"
                  >
                    <span className="truncate text-sm font-medium group-hover:underline">
                      {d.name}
                    </span>
                    <span className="truncate text-xs text-fg-muted">
                      {d.updated}
                      {d.isDefault && ' · Default'}
                      {d.id === currentId && ' · Editing'}
                    </span>
                  </button>
                  <Popover
                    align="end"
                    trigger={({ open, toggle }) => (
                      <button
                        type="button"
                        aria-label={`Actions for ${d.name}`}
                        aria-haspopup="menu"
                        aria-expanded={open}
                        onClick={toggle}
                        className={cn(
                          'grid size-8 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover',
                          open && 'bg-control-hover',
                        )}
                      >
                        <Icon icon={MoreHorizontalIcon} size={18} />
                      </button>
                    )}
                  >
                    {({ close }) => (
                      <DropListPanel
                        width={200}
                        label={`${d.name} actions`}
                        className="animate-pop origin-top-right !bg-raised"
                      >
                        <DropListItem
                          label="Open"
                          icon={ViewIcon}
                          onSelect={() => (close(), onOpen(d))}
                        />
                        {d.id !== currentId && (
                          <DropListItem
                            label="Edit"
                            icon={PencilEdit02Icon}
                            onSelect={() => (close(), onEdit(d))}
                          />
                        )}
                        <DropListItem
                          label="Rename"
                          icon={PencilEdit02Icon}
                          onSelect={() => (close(), onAction('rename', d))}
                        />
                        <DropListItem
                          label="Duplicate"
                          icon={Copy01Icon}
                          disabled={full}
                          onSelect={() => (close(), onAction('duplicate', d))}
                        />
                        <DropListItem
                          label="Archive"
                          icon={Archive02Icon}
                          onSelect={() => (close(), onAction('archive', d))}
                        />
                        <DropListDivider />
                        <DropListItem
                          label="Delete"
                          icon={Delete02Icon}
                          destructive
                          onSelect={() => (close(), onAction('delete', d))}
                        />
                      </DropListPanel>
                    )}
                  </Popover>
                </li>
              ))}
            </ul>
          )}
          <Button variant="secondary" onClick={onCreate} disabled={full} className="w-full">
            Create new dashboard
          </Button>
        </>
      )}
    </BuilderPanel>
  )
}

/* ---------------- Widget settings ---------------- */

const vizOptions: { id: Viz; label: string }[] = [
  { id: 'bar', label: 'Bar' },
  { id: 'line', label: 'Line' },
  { id: 'donut', label: 'Donut' },
  { id: 'table', label: 'Table' },
  { id: 'kpi', label: 'KPI' },
]

/** Figma: "Select Field" Size M as a native select (keyboard + screen readers for free). */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-10 rounded-[var(--input-radius)] border border-line-control bg-inset px-3 text-sm font-normal text-fg outline-none focus:border-line-focus"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id} className="bg-raised">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * Figma: AI Custom Dashboards › "Widget settings" (232:16560). Widget name, "Ask Cognna AI to change
 * this widget" (0/1000 + Apply with AI), Date range, Visualization (Bar / Line / Donut / Table /
 * KPI) and Delete widget.
 */
export function WidgetSettingsPanel({
  item,
  range,
  onChange,
  onApplyAi,
  onDelete,
  onClose,
}: {
  item: DashboardWidget
  range: DateRange
  onChange: (patch: Partial<DashboardWidget>) => void
  onApplyAi: (prompt: string) => Promise<string | null>
  onDelete: () => void
  onClose: () => void
}) {
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const meta = widgetCatalog[item.widget]
  const apply = async () => {
    setTouched(true)
    if (!prompt.trim()) return
    setBusy(true)
    setError(null)
    const err = await onApplyAi(prompt.trim())
    setBusy(false)
    if (err) setError(err)
    else {
      setPrompt('')
      setTouched(false)
    }
  }
  return (
    <BuilderPanel
      title="Widget settings"
      badge={
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-fg-secondary underline-offset-2 hover:underline"
        >
          Done
        </button>
      }
    >
      <FormField
        label="Widget name"
        value={item.title ?? meta.title}
        onChange={(v) => onChange({ title: v })}
        max={60}
        error={item.title !== undefined && !item.title.trim() ? 'Enter a widget name.' : undefined}
      />
      <div className="flex flex-col gap-2">
        <FormField
          label="Ask Cognna AI to change this widget"
          required
          multiline
          max={1000}
          value={prompt}
          onChange={(v) => {
            setPrompt(v)
            setError(null)
          }}
          placeholder="e.g. Split by organization and show only critical cases"
          error={touched && !prompt.trim() ? 'Describe the change you want.' : (error ?? undefined)}
        />
        <Button
          variant="secondary"
          onClick={apply}
          loading={busy}
          leftIcon={<Icon icon={SparklesIcon} size={16} />}
          className="w-full"
        >
          {busy ? 'Cognna AI is updating…' : 'Apply with AI'}
        </Button>
      </div>
      <SelectField
        label="Date range"
        value={item.range ?? range}
        options={dateRanges.map((r) => ({ id: r.id, label: r.label }))}
        onChange={(v) => onChange({ range: v })}
      />
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-fg-secondary uppercase" id="viz-label">
          Visualization
        </p>
        <div
          role="radiogroup"
          aria-labelledby="viz-label"
          className="flex gap-1 rounded-md bg-inset p-1"
        >
          {vizOptions.map((v) => {
            const on = item.viz === v.id
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ viz: v.id })}
                className={cn(
                  'h-8 flex-1 rounded-sm text-xs font-medium transition-colors',
                  on ? 'bg-primary text-fg' : 'text-fg-secondary hover:bg-control-hover',
                )}
              >
                {v.label}
              </button>
            )
          })}
        </div>
      </div>
      <Button variant="danger" onClick={onDelete} className="w-full">
        Delete widget
      </Button>
    </BuilderPanel>
  )
}

/* ---------------- Dashboard settings ---------------- */

/**
 * Figma: AI Custom Dashboards › "Dashboard settings" (232:16700). Name, description (0/1000),
 * "Set as my default dashboard", Save changes, Duplicate, Archive, Delete dashboard.
 */
export function DashboardSettingsPanel({
  name,
  description,
  isDefault,
  nameError,
  onChange,
  onSave,
  saving,
  dirty,
  onAction,
}: {
  name: string
  description: string
  isDefault: boolean
  nameError?: string
  onChange: (patch: { name?: string; description?: string; isDefault?: boolean }) => void
  onSave: () => void
  saving: boolean
  dirty: boolean
  onAction?: (kind: DialogKind) => void
}) {
  return (
    <BuilderPanel title="Dashboard settings">
      <FormField
        label="Dashboard name"
        required
        value={name}
        onChange={(v) => onChange({ name: v })}
        max={60}
        error={nameError}
      />
      <FormField
        label="Description"
        optional
        multiline
        max={1000}
        value={description}
        onChange={(v) => onChange({ description: v })}
        placeholder="What is this dashboard for?"
      />
      <div className="flex flex-col gap-1">
        <CheckboxField
          label="Set as my default dashboard"
          checked={isDefault}
          onChange={(v) => onChange({ isDefault: v })}
        />
        <p className="pl-6 text-xs text-fg-muted">Opens when you go to Home › Dashboard.</p>
      </div>
      <Button onClick={onSave} loading={saving} disabled={!dirty} className="w-full">
        {dirty ? 'Save changes' : 'All changes saved'}
      </Button>
      {onAction && (
        <>
          <Button variant="secondary" onClick={() => onAction('duplicate')} className="w-full">
            Duplicate
          </Button>
          <Button variant="secondary" onClick={() => onAction('archive')} className="w-full">
            Archive
          </Button>
          <Button variant="danger" onClick={() => onAction('delete')} className="w-full">
            Delete dashboard
          </Button>
        </>
      )}
    </BuilderPanel>
  )
}
