import { useState, type CSSProperties, type ReactNode } from 'react'
import { Copy01Icon, Download04Icon, LinkSquare02Icon, Tick02Icon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import type { InstallItem, InstallSection, SensorType } from '@/mocks/settings/sensors'

const iconBtn =
  'grid size-9 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-line-focus'

/**
 * Figma: "Sensors / Credential row" (inside "Pattern / Sensors / Windows Endpoint" 157:368473).
 * Inset bar with a yellow left edge: secret (masked · reveal · copy) or a file (download).
 * The "Installation guide" row uses the blue edge with Download + preview.
 */
export function CredentialRow({
  label,
  edge = 'yellow',
  children,
}: {
  label: string
  /** none = full-width band (Versions card). */
  edge?: 'yellow' | 'blue' | 'none'
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex min-h-14 items-center gap-4 bg-inset py-2 pr-4 pl-4',
        edge === 'none' ? 'px-6 py-3' : 'rounded-lg border-l-2',
        edge === 'yellow' && 'border-l-warning',
        edge === 'blue' && 'border-l-line-focus pl-6',
      )}
    >
      <span className="flex-1 text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

export function SecretValue({ label, value }: { label: string; value: string }) {
  const [shown, setShown] = useState(false)
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  return (
    <>
      <code className={cn('mr-2 text-sm text-fg-secondary', !shown && 'tracking-[0.2em]')} aria-label={shown ? undefined : `${label} hidden`}>
        {shown ? value : '•'.repeat(14)}
      </code>
      <button type="button" className={iconBtn} aria-label={shown ? `Hide ${label}` : `Show ${label}`} aria-pressed={shown} onClick={() => setShown((s) => !s)}>
        <Icon icon={shown ? ViewOffSlashIcon : ViewIcon} size={20} />
      </button>
      <button
        type="button"
        className={iconBtn}
        aria-label={`Copy ${label}`}
        onClick={() => {
          navigator.clipboard?.writeText(value).catch(() => {})
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
          toast({ tone: 'success', title: `${label} copied` })
        }}
      >
        <Icon icon={copied ? Tick02Icon : Copy01Icon} size={20} className={cn(copied && 'text-success')} />
      </button>
    </>
  )
}

function ItemRow({ item }: { item: InstallItem }) {
  const toast = useToast()
  return (
    <CredentialRow label={item.label}>
      {item.kind === 'secret' ? (
        <SecretValue label={item.label} value={item.value} />
      ) : (
        <button
          type="button"
          className={iconBtn}
          aria-label={`Download ${item.label}`}
          onClick={() => toast({ tone: 'success', title: 'Download started', body: item.value })}
        >
          <Icon icon={Download04Icon} size={20} />
        </button>
      )}
    </CredentialRow>
  )
}

/** "Installation guide" row: Download + preview (opens the guide side panel). */
export function GuideRow({ onDownload, onPreview, disabled, bare }: { onDownload: () => void; onPreview: () => void; disabled?: boolean; bare?: boolean }) {
  return (
    <CredentialRow label="Installation guide" edge={bare ? 'none' : 'blue'}>
      <Button leftIcon={<Icon icon={Download04Icon} size={18} />} onClick={onDownload} disabled={disabled}>
        Download
      </Button>
      <Button variant="secondary" className="!w-10 !px-0 !border-line-focus" aria-label="Preview installation guide" onClick={onPreview} disabled={disabled}>
        <Icon icon={ViewIcon} size={20} />
      </Button>
    </CredentialRow>
  )
}

/**
 * Figma: "Pattern / Sensors / Windows Endpoint" (157:368473) · Kubernetes (157:368474) · Log Forwarder (157:368475)
 * · Windows Server (157:368476) · Linux Server (157:368477). MSSP / client download & install view:
 * one card per install section; the guide row sits in the last card.
 */
export function SensorInstallView({
  type,
  onDownloadGuide,
  onPreviewGuide,
  guideDisabled,
}: {
  type: SensorType
  onDownloadGuide: () => void
  onPreviewGuide: () => void
  guideDisabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      {type.sections.map((s, i) => (
        <InstallCard key={s.id} section={s} style={{ ['--i' as string]: i }}>
          {i === type.sections.length - 1 && <GuideRow onDownload={onDownloadGuide} onPreview={onPreviewGuide} disabled={guideDisabled} />}
        </InstallCard>
      ))}
    </div>
  )
}

function InstallCard({ section, children, style }: { section: InstallSection; children?: ReactNode; style?: CSSProperties }) {
  const hasRows = section.items.length > 0 || !!children
  return (
    <section className="animate-enter stagger flex flex-col gap-4 rounded-2xl border border-line bg-card p-6" style={style} aria-labelledby={`sec-${section.id}`}>
      <h2 id={`sec-${section.id}`} className="text-base font-medium">
        {section.title}
      </h2>
      {section.description && <p className="-mt-1 text-sm text-fg-muted">{section.description}</p>}
      {section.videoUrl && (
        <a
          href={section.videoUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-3 px-7 py-2 text-base font-medium text-link underline underline-offset-4 hover:text-fg"
        >
          Video Tutorial <Icon icon={LinkSquare02Icon} size={20} />
        </a>
      )}
      {hasRows && (
        <div className="flex flex-col gap-3">
          {section.items.map((it) => (
            <ItemRow key={it.id} item={it} />
          ))}
          {children}
        </div>
      )}
    </section>
  )
}

/** Loading skeleton for the install view. */
export function SensorInstallSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading sensor">
      {[0, 1].map((k) => (
        <div key={k} className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-6">
          <div className="skeleton h-4 w-40 !rounded-sm" />
          <div className="skeleton h-3 w-2/3 !rounded-sm" />
          {[0, 1, 2].map((r) => (
            <div key={r} className="skeleton h-14 w-full !rounded-lg" style={{ animationDelay: `${r * 80}ms` }} />
          ))}
        </div>
      ))}
    </div>
  )
}
