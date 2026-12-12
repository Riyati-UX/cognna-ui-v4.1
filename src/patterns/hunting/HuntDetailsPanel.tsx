import { useState } from 'react'
import { Link01Icon } from '@hugeicons/core-free-icons'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { HuntSummary } from '@/mocks/investigate/hunting'
import { ContentRow, fmtLong, HuntSeverityBadge, HuntStatusBadge, RulesSummaryGrid, Section } from './meta'

/**
 * Figma: "[4]. Hunting · Hunt details" (354:6218) / "[4.1] Sections collapsed" (354:8931).
 * Side panel: uuid (with link icon) + hunt name; Description, Details and Rules Summary sections,
 * each collapsible. Footer: Copy URL (toast "URL copied" 355:5868) · Download Sensor.
 */
export function HuntDetailsPanel({
  hunt,
  onClose,
  onCopyUrl,
  onDownloadSensor,
  onOpenPage,
  collapsed,
}: {
  hunt: HuntSummary
  onClose: () => void
  onCopyUrl: () => void
  onDownloadSensor: () => void
  onOpenPage: () => void
  /** Start with Description and Rules Summary collapsed ([4.1]). */
  collapsed?: boolean
}) {
  const [open] = useState(!collapsed)
  return (
    <SidePanel
      title={hunt.uuid}
      subtitle={
        <button type="button" onClick={onOpenPage} className="text-left hover:underline">
          {hunt.name}
        </button>
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onCopyUrl} leftIcon={<Icon icon={Link01Icon} size={18} />}>
            Copy URL
          </Button>
          <Button size="lg" onClick={onDownloadSensor}>
            Download Sensor
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Section title="Description" defaultOpen={open}>
          <p className="text-sm">{hunt.description || <span className="text-fg-disabled">No description</span>}</p>
        </Section>
        <Section title="Details">
          <dl className="grid grid-cols-2 gap-4">
            <ContentRow label="ID">{hunt.uuid}</ContentRow>
            <ContentRow label="Created Time">{fmtLong(hunt.createdAt)}</ContentRow>
            <ContentRow label="Created by">
              {hunt.createdBy.name} from {hunt.createdBy.org}
            </ContentRow>
            <ContentRow label="Modified time">{fmtLong(hunt.modifiedAt)}</ContentRow>
            <ContentRow label="Status">
              <HuntStatusBadge status={hunt.status} />
            </ContentRow>
            <ContentRow label="Criticality">
              <HuntSeverityBadge level={hunt.severity} />
            </ContentRow>
            <ContentRow label="Hunt type" className="col-span-2">
              {hunt.huntType}
            </ContentRow>
          </dl>
        </Section>
        <Section title={`Rules Summary (${hunt.ruleCount})`} defaultOpen={open}>
          <RulesSummaryGrid summary={hunt.ruleSummary} />
        </Section>
      </div>
    </SidePanel>
  )
}
