import { FlashIcon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'

/**
 * Figma: "Summary / Main" (418:222676) as the header of "Pattern / API / API Access" (139:10395).
 * Diamond surface + brand border, radius 2xl, padding 24. Quickstart (secondary, primary outline) + API reference (primary).
 */
export function ApiAccessHeader({ onQuickstart }: { onQuickstart: () => void }) {
  return (
    <section
      aria-labelledby="api-access-title"
      className="animate-enter flex items-center gap-4 rounded-2xl border border-primary bg-[image:var(--surface-diamond-bar)] bg-cover p-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 id="api-access-title" className="text-base font-bold">
            API Access
          </h1>
          <span className="inline-flex h-6 items-center rounded-md bg-[var(--tone-blue-bg)] px-2 text-xs font-medium text-[var(--tone-blue-fg)]">
            v1
          </span>
        </div>
        <p className="text-sm text-fg-secondary">
          Create keys so your SIEM, SOAR, ITSM and BI tools can read COGNNA alerts and cases, and post comments back to cases.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onQuickstart}
          className="inline-flex h-12 items-center gap-3 rounded-md border border-primary pr-6 pl-5 text-sm font-medium transition-colors hover:bg-control-hover"
        >
          <Icon icon={FlashIcon} size={24} />
          Quickstart
        </button>
        <a
          href="https://docs.cognna.example/api/v1"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 items-center gap-3 rounded-md bg-primary pr-6 pl-5 text-sm font-medium transition-colors hover:bg-primary-hover"
        >
          <Icon icon={LinkSquare02Icon} size={24} />
          API reference
        </a>
      </div>
    </section>
  )
}
