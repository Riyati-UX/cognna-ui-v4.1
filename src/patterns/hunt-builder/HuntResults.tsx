import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CheckmarkCircle02Icon, SearchRemoveIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import type { HuntHit } from '@/mocks/investigate/huntBuilder'
import { withFlags } from '@/lib/url'

/** Figma: "Modal · Hunt has been scheduled successfully." (Schedule hunt [3.8]) — Close / Start hunt now. */
export function HuntScheduledModal({ summary, onClose, onStartNow }: { summary: string; onClose: () => void; onStartNow: () => void }) {
  return (
    <Modal
      title="Hunt has been scheduled successfully."
      icon={CheckmarkCircle02Icon}
      description={`Hunt is scheduled ${summary}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Close
          </Button>
          <Button size="lg" onClick={onStartNow}>
            Start hunt now
          </Button>
        </>
      }
    />
  )
}

/** Results preview of a running hunt: rule hit → threat (/detect/threats/:id) and host (/discover/assets/:id). */
export function HuntHitsTable({ rows, status, onRetry, running }: { rows: HuntHit[] | undefined; status: 'loading' | 'error' | 'success'; onRetry: () => void; running?: boolean }) {
  const columns = useMemo<Column<HuntHit>[]>(
    () => [
      { key: 'time', header: 'Detected', width: '120px', cell: (h) => new Date(h.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) },
      { key: 'type', header: 'Rule type', width: '120px', cell: (h) => h.ruleType, filter: { value: (h) => h.ruleType } },
      { key: 'value', header: 'Matched value', cell: (h) => <span className="block max-w-[360px] truncate font-mono text-xs text-fg" title={h.value}>{h.value}</span>, searchValue: (h) => h.value },
      { key: 'sev', header: 'Severity', width: '140px', cell: (h) => <SeverityBadge level={h.severity} />, filter: { value: (h) => h.severity } },
      {
        key: 'host',
        header: 'Host',
        cell: (h) => (
          <Link to={withFlags(`/discover/assets/${h.assetId}`)} className="text-link hover:underline">
            {h.host}
          </Link>
        ),
        searchValue: (h) => h.host,
      },
      {
        key: 'threat',
        header: 'Threat',
        width: '140px',
        cell: (h) => (
          <Link to={withFlags(`/detect/threats/${h.threatId}`)} className="text-link hover:underline">
            {h.threatId}
          </Link>
        ),
        searchValue: (h) => h.threatId,
      },
    ],
    [],
  )
  return (
    <TableBlock
      title="Results"
      count={rows?.length}
      columns={columns}
      rows={rows}
      rowKey={(h) => h.id}
      status={status}
      onRetry={onRetry}
      searchPlaceholder="Search by value, host or threat"
      empty={{ title: running ? 'No results yet' : 'No results', body: running ? 'Matches show up here as hosts report back.' : 'This hunt found nothing on the selected hosts.', icon: SearchRemoveIcon }}
      error={{ title: 'Couldn’t load the results', body: 'Something went wrong. Try again.' }}
    />
  )
}
