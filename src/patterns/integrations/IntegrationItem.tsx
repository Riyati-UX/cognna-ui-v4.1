import type { ReactNode } from 'react'
import {
  Add01Icon,
  ArrowDown01Icon,
  Cancel01Icon,
  PlugSocketIcon,
} from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { Integration } from '@/mocks/settings/integrations'
import { IntegrationLogo } from './IntegrationLogo'

/**
 * Figma: "Integration item" (134:11572). One row of the Integrations list.
 *  - catalog:   logo · name · description · [Self-Service] · Connect (primary)
 *  - connected: expand chevron · logo · name · description · [Manual] · "n connections";
 *               expanded → highlighted row with "New connection" and the connections table below
 *  - requested: logo · name + "Requested on …" (yellow dot badge) · description · ✕ remove
 */
export type IntegrationItemProps =
  | { variant: 'catalog'; integration: Integration; onConnect: () => void; busy?: boolean }
  | {
      variant: 'connected'
      integration: Integration
      count: number
      expanded: boolean
      onToggle: () => void
      onNewConnection: () => void
      children?: ReactNode
    }
  | { variant: 'requested'; integration: Integration; requestedOn: string; onRemove: () => void }

export function IntegrationItem(props: IntegrationItemProps & { index?: number }) {
  const { integration: it } = props
  const expanded = props.variant === 'connected' && props.expanded
  const panelId = `conn-${it.id}`
  return (
    <li
      className={cn(
        'border-b border-[var(--table-border)] last:border-b-0',
        props.index !== undefined && 'animate-enter stagger',
      )}
      style={
        props.index !== undefined ? { ['--i' as string]: Math.min(props.index, 8) } : undefined
      }
    >
      <div
        className={cn(
          'flex items-center gap-4 px-5 py-4 transition-colors',
          expanded && 'bg-selected-wash',
        )}
      >
        {props.variant === 'connected' && (
          <button
            type="button"
            onClick={props.onToggle}
            aria-expanded={props.expanded}
            aria-controls={panelId}
            aria-label={`${props.expanded ? 'Collapse' : 'Expand'} ${it.name} connections`}
            className="grid size-10 shrink-0 place-items-center rounded-md border border-line-overlay bg-control hover:bg-secondary-hover"
          >
            <Icon
              icon={ArrowDown01Icon}
              size={18}
              className={cn('transition-transform', props.expanded && 'rotate-180')}
            />
          </button>
        )}
        <IntegrationLogo vendor={it.vendor} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-medium">{it.name}</h3>
            {props.variant === 'requested' && (
              <Badge tone="yellow" dot>
                Requested on {props.requestedOn}
              </Badge>
            )}
          </div>
          <p className="text-sm text-fg-secondary">{it.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {props.variant === 'catalog' && (
            <>
              {it.selfService && <Badge size={28}>Self-Service</Badge>}
              <Button
                size="lg"
                leftIcon={<Icon icon={PlugSocketIcon} size={20} />}
                onClick={props.onConnect}
                loading={props.busy}
                aria-label={`Connect ${it.name}`}
              >
                Connect
              </Button>
            </>
          )}
          {props.variant === 'connected' &&
            (props.expanded ? (
              <Button
                size="lg"
                leftIcon={<Icon icon={Add01Icon} size={20} />}
                onClick={props.onNewConnection}
              >
                New connection
              </Button>
            ) : (
              <>
                {!it.selfService && (
                  <Badge tone="orange" size={28}>
                    Manual
                  </Badge>
                )}
                <Badge size={28}>
                  {props.count} connection{props.count === 1 ? '' : 's'}
                </Badge>
              </>
            ))}
          {props.variant === 'requested' && (
            <button
              type="button"
              onClick={props.onRemove}
              aria-label={`Remove request for ${it.name}`}
              className="grid size-12 place-items-center rounded-md border border-line-overlay bg-control hover:bg-secondary-hover"
            >
              <Icon icon={Cancel01Icon} size={20} />
            </button>
          )}
        </div>
      </div>
      {props.variant === 'connected' && props.expanded && (
        <div id={panelId} className="animate-fade border-t border-[var(--table-border)]">
          {props.children}
        </div>
      )}
    </li>
  )
}

/** Loading placeholder with the Integration item's shape. */
export function IntegrationItemSkeleton({ i = 0 }: { i?: number }) {
  return (
    <li className="flex items-center gap-4 border-b border-[var(--table-border)] px-5 py-5 last:border-b-0">
      <span className="skeleton size-10 rounded-full" style={{ animationDelay: `${i * 80}ms` }} />
      <span className="flex flex-1 flex-col gap-2">
        <span className="skeleton h-4 w-48 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
        <span className="skeleton h-3 w-3/4 rounded-sm" style={{ animationDelay: `${i * 80}ms` }} />
      </span>
      <span className="skeleton h-12 w-36 rounded-md" style={{ animationDelay: `${i * 80}ms` }} />
    </li>
  )
}
