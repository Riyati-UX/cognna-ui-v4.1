import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SquareArrowUpRightIcon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import type { CveDetection } from '@/mocks/detect/vulnDetections'
import { CvssSeverity, PatchBadge } from './CveList'
import { ExportMenu, type ExportFormat } from './ExportMenu'

const utcTime = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'UTC' })
const utcDay = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const utc = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2, '0')} ${utcDay.format(d)} ${d.getUTCFullYear()}, ${utcTime.format(d)}`
}

/** Section card of the details page: card surface with the diamond glow (Figma "Card / Section"). */
function Section({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn('rounded-[20px] border border-[var(--tone-blue-border)] bg-alpha-50 px-6 py-6', className)}
      style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}
    >
      {children}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-fg-secondary">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  )
}

const linkCls = 'inline-flex items-center gap-2 font-medium text-link hover:underline'

/**
 * Figma: "Pattern / Detect / CVE details" (335:8910) — header (CVE id, UTC timestamp, severity + source
 * badges, Export), detection description, affected host · package · CVE references.
 * Loading ([2.1] 335:9081): pass `cve={undefined}` to get skeletons.
 */
export function CveDetails({ cve, onExport, exporting }: { cve?: CveDetection; onExport?: (f: ExportFormat) => void; exporting?: boolean }) {
  const toast = useToast()
  const navigate = useNavigate()
  if (!cve) return <CveDetailsSkeleton />
  return (
    <div className="flex flex-col gap-6">
      <Section className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-lg font-bold">{cve.cve}</h1>
          <p className="text-sm text-fg-secondary">Timestamp: {utc(cve.timestamp)} UTC</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <CvssSeverity cve={cve} />
            <Badge size={28}>
              <span className="text-sm text-fg-secondary">{cve.source}</span>
            </Badge>
            <PatchBadge status={cve.status} />
          </div>
        </div>
        {onExport && <ExportMenu variant="outline" onExport={onExport} busy={exporting} />}
      </Section>

      <Section className="flex gap-12">
        <span className="w-28 shrink-0 text-sm text-fg-muted">Detection description</span>
        <p className="text-sm leading-5">{cve.description}</p>
      </Section>

      <Section className="grid grid-cols-3 gap-6">
        <Field label="Affected host">
          <Link to={withFlags(`/discover/assets/${cve.assetId}`)} className={linkCls}>
            {cve.assetName}
            <Icon icon={SquareArrowUpRightIcon} size={16} />
          </Link>
        </Field>
        <Field label="Package Name">{cve.packageName}</Field>
        <Field label="CVE Reference(s)">
          <button
            type="button"
            className={linkCls}
            onClick={() =>
              toast({
                tone: 'info',
                title: 'External reference',
                body: `NVD opens outside the platform. In this prototype, see ${cve.cve} in Vulnerability Management.`,
                action: { label: 'Open', onClick: () => navigate(withFlags('/discover/vulnerability-management')) },
              })
            }
          >
            NVD · {cve.cve}
            <Icon icon={SquareArrowUpRightIcon} size={16} />
          </button>
        </Field>
      </Section>
    </div>
  )
}

function Bar({ w, h = 12 }: { w: number | string; h?: number }) {
  return <span className="skeleton block rounded-full" style={{ width: w, height: h }} />
}

export function CveDetailsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading CVE details">
      <Section className="flex flex-col gap-3">
        <Bar w={160} h={18} />
        <Bar w={260} />
        <div className="mt-3 grid grid-cols-5 gap-16">
          {Array.from({ length: 5 }, (_, i) => (
            <Bar key={i} w={120} />
          ))}
        </div>
      </Section>
      <Section className="flex flex-col gap-3">
        <Bar w="90%" />
        <Bar w="60%" />
      </Section>
      <Section className="grid grid-cols-3 gap-6">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Bar w={90} />
            <Bar w={180} />
          </div>
        ))}
      </Section>
    </div>
  )
}
