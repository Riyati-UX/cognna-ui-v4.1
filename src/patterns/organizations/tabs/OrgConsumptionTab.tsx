import { useCallback, useState } from 'react'
import { DashboardSquare01Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { InputField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/mocks/api'
import type { OrgAddOn } from '@/mocks/settings/orgTabs'
import { StackedFooter } from './shared'
import { useAction, useRows } from './hooks'

/**
 * Figma: "Pattern / Organizations / Consumption table" — View Organization › Consumption "AddOns list" (67:75124).
 * States: loading 67:89294 · empty 67:90211 · error 67:90832. Edit (pencil) opens "Edit add-on" to change
 * the limit ("Out of"); it can't go below what's already used.
 * URL flags: ?tabState=loading|empty|error (or page-wide ?state=) · ?addon=error (save fails).
 */
export function OrgConsumptionTab({ orgId }: { orgId: string }) {
  const toast = useToast()
  const fn = useCallback(() => api.orgTabs.addOns(orgId), [orgId])
  const { status, rows, setRows, refetch } = useRows(fn)
  const [editing, setEditing] = useState<OrgAddOn | null>(null)

  const columns: Column<OrgAddOn>[] = [
    { key: 'id', header: 'ID', width: '70px', cell: (r) => r.id },
    { key: 'feature', header: 'Feature', cell: (r) => <span className="text-fg">{r.feature}</span>, searchValue: (r) => r.feature, filter: { value: (r) => r.feature, search: true } },
    {
      key: 'value',
      header: 'Value',
      width: '200px',
      cell: (r) => <span className={r.value >= r.outOf ? 'text-[var(--tone-yellow-fg)]' : undefined}>{r.value}</span>,
    },
    { key: 'outOf', header: 'Out of', width: '200px', cell: (r) => r.outOf },
    { key: 'lastUpdate', header: 'Last update', width: '200px', cell: (r) => r.lastUpdate },
    {
      key: 'action',
      header: 'Action',
      width: '120px',
      align: 'center',
      cell: (r) => (
        <div className="flex justify-center">
          <button
            type="button"
            aria-label={`Edit ${r.feature}`}
            onClick={() => setEditing(r)}
            className="grid size-10 place-items-center rounded-lg bg-primary text-fg transition-colors hover:bg-primary-hover"
          >
            <Icon icon={PencilEdit02Icon} size={20} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <TableBlock
        title="AddOns list"
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        status={status}
        onRetry={refetch}
        searchPlaceholder="Search by add-on name"
        empty={{ title: 'No add-ons yet', body: 'Add-ons on this organization’s plan and their usage will show here.', icon: DashboardSquare01Icon }}
        error={{ title: 'Couldn’t load consumption', body: 'The service did not respond. Check your connection and try again.' }}
      />
      {editing && (
        <EditAddOnModal
          addOn={editing}
          onClose={() => setEditing(null)}
          onSave={(outOf, done, fail) =>
            api.orgTabs.updateAddOn(orgId, editing.id, outOf).then(
              (next) => {
                setRows(next)
                setEditing(null)
                toast({ tone: 'success', title: 'Add-on updated', body: `${editing.feature} limit is now ${outOf}.` })
                done()
              },
              (e: Error) => {
                toast({ tone: 'error', title: 'Couldn’t update the add-on', body: e.message })
                fail()
              },
            )
          }
        />
      )}
    </>
  )
}

function EditAddOnModal({
  addOn,
  onClose,
  onSave,
}: {
  addOn: OrgAddOn
  onClose: () => void
  onSave: (outOf: number, done: () => void, fail: () => void) => void
}) {
  const [value, setValue] = useState(String(addOn.outOf))
  const [touched, setTouched] = useState(false)
  const { busy, run } = useAction()
  const n = Number(value)
  const error = !value.trim()
    ? 'Enter a limit.'
    : !Number.isInteger(n) || n < 1
      ? 'Enter a whole number greater than 0.'
      : n < addOn.value
        ? `The limit can’t be lower than what’s used (${addOn.value}).`
        : undefined

  const submit = () => {
    setTouched(true)
    if (error) return
    run(
      () => new Promise<void>((res, rej) => onSave(n, res, rej)),
      () => {},
      () => {},
    )
  }

  return (
    <Modal
      title="Edit add-on"
      description={
        <>
          Feature: <span className="font-medium text-fg">{addOn.feature}</span>
        </>
      }
      busy={busy}
      onClose={onClose}
      footer={
        <StackedFooter>
          <Button size="lg" loading={busy} onClick={submit} disabled={n === addOn.outOf}>
            Save changes
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            No, Cancel
          </Button>
        </StackedFooter>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation() // the modal is portalled, but React still bubbles submit to the page form
          submit()
        }}
        className="flex flex-col gap-4"
      >
        <InputField
          label="Out of"
          required
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ''))}
          onBlur={() => setTouched(true)}
          error={touched ? error : undefined}
          help={`Used: ${addOn.value} · last update ${addOn.lastUpdate}`}
        />
      </form>
    </Modal>
  )
}
