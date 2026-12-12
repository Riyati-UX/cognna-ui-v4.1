import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp01Icon, Download04Icon, SquareArrowUpRight02Icon } from '@hugeicons/core-free-icons'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import type { HitDetection, HuntResult } from '@/mocks/investigate/huntResults'
import { HuntSeverityBadge, HuntStatusBadge, fmtDetection, fmtDuration, fmtLong, infectedHosts, logDiscoveryHref } from './huntMeta'

/** Figma: "Section" accordion (Hunt description · Hunt Reults) — header 57 px, chevron collapses the content. */
export function Section({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <section className="overflow-hidden rounded-xl border border-line-brand bg-alpha-50">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn('flex h-14 w-full items-center justify-between px-4 text-left text-sm font-medium transition-colors hover:bg-hover-wash', open && 'border-b border-line-brand')}
      >
        {title}
        <Icon icon={ArrowUp01Icon} size={20} className={cn('text-fg-secondary transition-transform duration-200', !open && 'rotate-180')} />
      </button>
      {open && (
        <div id={id} className="animate-fade p-4">
          {children}
        </div>
      )}
    </section>
  )
}

/** Figma: "Accordion / Content Row" — label over value. */
export function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-fg-secondary">{label}</span>
      <span className="truncate text-sm text-fg">{value}</span>
    </div>
  )
}

/** Page header: title + status badge, meta line, severity; Download Hunt Report (primary). */
export function HuntResultHeader({ r, onDownload, downloading }: { r: HuntResult; onDownload: () => void; downloading?: boolean }) {
  return (
    <header className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-[32px] leading-10 font-bold">{r.title}</h1>
          <HuntStatusBadge r={r} paren />
        </div>
        <p className="text-sm text-fg-secondary">
          Created by: {r.org} &nbsp;|&nbsp; Started by: {r.startedBy} &nbsp;|&nbsp; Hunt Type: {r.huntType === 'Threat Intelligence' ? 'Threat intelligence hunt' : 'Custom hunt'} &nbsp;|&nbsp; Hunt:{' '}
          <Link to={withFlags(`/investigate/hunting/${r.huntId}`)} className="text-link hover:underline">
            {r.huntId}
          </Link>
        </p>
        <div>
          <HuntSeverityBadge level={r.severity} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <Link to={withFlags(logDiscoveryHref(r.query))} className="inline-flex h-12 items-center gap-2 rounded-md px-4 text-sm font-medium text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg">
          <Icon icon={SquareArrowUpRight02Icon} size={18} /> Open in Log Discovery
        </Link>
        <Button size="lg" leftIcon={<Icon icon={Download04Icon} size={20} />} loading={downloading} onClick={onDownload}>
          Download Hunt Report
        </Button>
      </div>
    </header>
  )
}

/** Figma: "Section · Hunt Reults" details grid (6 items). Running hunts show N/A until they end. */
export function HuntResultsSummary({ r }: { r: HuntResult }) {
  const running = r.status === 'In progress'
  return (
    <Section title="Hunt Results">
      <div className="grid grid-cols-6 gap-4">
        <DetailItem label="Created Time" value={fmtLong(r.createdAt)} />
        <DetailItem label="Ending time" value={r.endedAt ? fmtLong(r.endedAt) : 'N/A'} />
        <DetailItem label="Hunt duration" value={fmtDuration(r.createdAt, r.endedAt)} />
        <DetailItem label="Rules Added" value={String(r.rulesAdded).padStart(2, '0')} />
        <DetailItem label="Hit detected" value={running ? 0 : r.detections.length} />
        <DetailItem label="Infected hosts" value={running ? 0 : infectedHosts(r)} />
      </div>
    </Section>
  )
}

const detectionQuery = (d: HitDetection) =>
  d.ruleType === 'DNS'
    ? `host.name:"${d.hostname}" AND dns.question.name:"${d.domain}"`
    : d.ruleType === 'HASH'
      ? `file.hash.sha256:"${d.sha256}"`
      : d.ruleType === 'SIGMA'
        ? `host.name:"${d.hostname}" AND process.name:"${d.process}"`
        : `host.name:"${d.hostname}" AND file.path:"${d.filePath?.replace(/\\/g, '\\\\')}"`

/** Hit detection side panel (View): every field + links to the asset, the threat and Log Discovery. */
export function HitDetectionPanel({ d, onClose }: { d: HitDetection; onClose: () => void }) {
  const fields: [string, ReactNode][] = [
    ['Rule type', d.ruleType],
    ['Organization', d.org],
    ['Created date', fmtDetection(d.createdAt)],
    ['Timestamp', fmtDetection(d.timestamp, true)],
    ['Severity', <HuntSeverityBadge key="s" level={d.severity} />],
    ...((d.ruleType === 'DNS'
      ? [
          ['Domain', d.domain],
          ['Resolved IP', d.resolvedIp],
          ['Process', d.process],
        ]
      : d.ruleType === 'SIGMA'
        ? [
            ['Sigma rule', d.rule],
            ['Process', d.process],
          ]
        : [
            ...(d.ruleType === 'YARA' ? [['YARA rule', d.rule]] : []),
            ...(d.ruleType === 'HASH' ? [['SHA-256', d.sha256]] : []),
            ['File Path', d.filePath],
            ['File size', d.fileSize],
            ['File created', fmtDetection(d.fileCreated!)],
            ['File.Mtime', d.fileMtime],
            ['File Accessed', d.fileAccessed],
          ]) as [string, ReactNode][]),
  ]
  return (
    <SidePanel
      title="Hit detection"
      subtitle={d.hostname}
      width={560}
      onClose={onClose}
      footer={
        <div className="flex w-full justify-end gap-3">
          <Link to={withFlags(logDiscoveryHref(detectionQuery(d)))} className="inline-flex h-10 items-center gap-2 rounded-md border border-line-overlay bg-control px-4 text-sm font-medium hover:bg-secondary-hover">
            Open in Log Discovery
          </Link>
          {d.threatId && (
            <Link to={withFlags(`/detect/threats/${d.threatId}`)} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium hover:bg-primary-hover">
              View threat {d.threatId}
            </Link>
          )}
        </div>
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
        <div className="col-span-2 flex flex-col gap-1">
          <dt className="text-xs text-fg-secondary">Hostname</dt>
          <dd>
            <Link to={withFlags(`/discover/assets/${d.assetId}`)} className="text-sm text-link hover:underline">
              {d.hostname}
            </Link>
          </dd>
        </div>
        {fields.map(([k, v]) => (
          <div key={k} className={cn('flex min-w-0 flex-col gap-1', (k === 'SHA-256' || k === 'File Path' || k === 'Sigma rule' || k === 'Timestamp') && 'col-span-2')}>
            <dt className="text-xs text-fg-secondary">{k}</dt>
            <dd className="text-sm break-all text-fg">{v ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </SidePanel>
  )
}
