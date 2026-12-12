import { Link } from 'react-router-dom'
import { Calendar03Icon, SquareArrowUpRightIcon } from '@hugeicons/core-free-icons'
import { DropListGroupLabel, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { withFlags } from '@/lib/url'
import type { Asset } from '@/mocks/discover/assets'
import { Anchored, formatDateTime } from './parts'

export function DateValue({ iso }: { iso: string | null }) {
  if (!iso) return <span className="text-sm text-fg-muted">—</span>
  return (
    <span className="flex items-center gap-2 text-sm text-fg">
      <Icon icon={Calendar03Icon} size={16} className="text-fg-secondary" />
      {formatDateTime(iso)}
    </span>
  )
}

/** "Assoc. Vulnerabilities 2 ↗" → Vulnerability Management filtered by the host. */
export function VulnLink({ asset }: { asset: Asset }) {
  if (!asset.vulnerabilities) return <span className="text-sm text-fg-muted">0</span>
  return (
    <Link
      to={withFlags(`/discover/vulnerability-management?asset=${encodeURIComponent(asset.hostname)}`)}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline"
      aria-label={`${asset.vulnerabilities} vulnerabilities on ${asset.hostname} — open Vulnerability Management`}
    >
      {asset.vulnerabilities}
      <Icon icon={SquareArrowUpRightIcon} size={16} />
    </Link>
  )
}

/** "Related Threats 3 ↗" → menu listing the threats, each opening /detect/threats/:id. */
export function ThreatsLink({ asset }: { asset: Asset }) {
  const ids = [...new Set(asset.threatIds)]
  if (!ids.length) return <span className="text-sm text-fg-muted">0</span>
  return (
    <Anchored
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={toggle}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline"
        >
          {ids.length}
          <Icon icon={SquareArrowUpRightIcon} size={16} />
        </button>
      )}
    >
      {() => (
        <DropListPanel width={240} label="Related threats">
          <DropListGroupLabel count={ids.length}>Related threats</DropListGroupLabel>
          {ids.map((id) => (
            <Link
              key={id}
              role="menuitem"
              to={withFlags(`/detect/threats/${id}`)}
              className="flex min-h-10 items-center justify-between rounded-[var(--dropdown-menu-item-radius)] px-[var(--dropdown-menu-item-px)] text-sm hover:bg-control-hover"
            >
              {id}
              <Icon icon={SquareArrowUpRightIcon} size={16} className="text-fg-muted" />
            </Link>
          ))}
          <Link
            role="menuitem"
            to={withFlags(`/detect/threats?asset=${encodeURIComponent(asset.hostname)}`)}
            className="flex min-h-10 items-center rounded-[var(--dropdown-menu-item-radius)] px-[var(--dropdown-menu-item-px)] text-sm text-link hover:bg-control-hover"
          >
            View all in Threat Detections
          </Link>
        </DropListPanel>
      )}
    </Anchored>
  )
}
