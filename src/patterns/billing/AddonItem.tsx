import { LinkSquare02Icon, SlidersHorizontalIcon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { Tooltip } from '@/components/ui/Tooltip'
import type { Addon } from '@/mocks/settings/billingData'
import { UsageBar, UsageItem } from './UsageItem'

const linkCls = 'inline-flex items-center gap-2 text-base font-medium text-link underline underline-offset-4 hover:brightness-125 disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50'

/**
 * Figma: "Add-ons" rows (123:6610 / bs2 / bs3 / bs1) — Usage item with: "Request AddOn" link (available),
 * "Request Sent" badge (requested), usage bar + "Adjust Volume" link (active), or
 * "Adjustment requested" badge while a volume change waits for Customer Success.
 */
export function AddonItem({
  addon,
  index,
  canEdit,
  onRequest,
  onAdjust,
}: {
  addon: Addon
  index: number
  canEdit: boolean
  onRequest: () => void
  onAdjust: () => void
}) {
  const disabledTip = 'Only Administrators can request add-ons.'
  const action = (label: string, icon: typeof LinkSquare02Icon, onClick: () => void) =>
    canEdit ? (
      <button type="button" className={linkCls} onClick={onClick}>
        {label} <Icon icon={icon} size={20} />
      </button>
    ) : (
      <Tooltip content={disabledTip}>
        {(p) => (
          <button type="button" {...p} aria-disabled className={linkCls + ' cursor-not-allowed no-underline opacity-50'}>
            {label} <Icon icon={icon} size={20} />
          </button>
        )}
      </Tooltip>
    )

  return (
    <UsageItem title={addon.title} description={addon.description} index={index}>
      {addon.state === 'available' && <div className="shrink-0 px-6">{action('Request AddOn', LinkSquare02Icon, onRequest)}</div>}
      {addon.state === 'requested' && (
        <div className="shrink-0 px-6">
          <Badge tone="green" dot>
            Request Sent
          </Badge>
        </div>
      )}
      {addon.state === 'active' && addon.limit !== undefined && (
        <div className="flex shrink-0 items-center gap-8">
          <UsageBar used={addon.used ?? 0} limit={addon.limit} unit={addon.unit} addonTip />
          {addon.adjustPending ? (
            <Tooltip content={`+${addon.adjustPending} ${addon.unit} requested. Customer Success will confirm the new limit.`}>
              {(p) => (
                <span {...p} tabIndex={0}>
                  <Badge tone="yellow" dot>
                    Adjustment requested
                  </Badge>
                </span>
              )}
            </Tooltip>
          ) : (
            action('Adjust Volume', SlidersHorizontalIcon, onAdjust)
          )}
        </div>
      )}
    </UsageItem>
  )
}
