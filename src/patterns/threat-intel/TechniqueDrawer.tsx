import { useCallback, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Cancel01Icon, FullScreenIcon, Link04Icon, SquareArrowUpRightIcon, Target01Icon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import { techniqueCode, type IntelRule, type Tactic, type Technique } from '@/mocks/detect/threatIntel'

export const ruleColumns = (compact: boolean): Column<IntelRule>[] => [
  { key: 'id', header: 'ID', width: compact ? '110px' : '110px', cell: (r) => r.id, searchValue: (r) => r.id, filter: { value: (r) => r.id, search: true } },
  {
    key: 'name',
    header: 'Rule name',
    width: compact ? '280px' : '45%',
    cell: (r) => (
      <Link
        to={withFlags(`/detect/threats?rule=${r.id}`)}
        title={`See threats detected by ${r.name}`}
        className="block truncate text-link hover:underline"
        style={{ maxWidth: compact ? 250 : undefined }}
      >
        {r.name}
      </Link>
    ),
    searchValue: (r) => r.name,
    filter: { value: (r) => r.name, search: true },
  },
  {
    key: 'description',
    header: 'Description',
    cell: (r) => (
      <span title={r.description} className="block truncate text-fg" style={{ maxWidth: compact ? 250 : undefined }}>
        {r.description}
      </span>
    ),
    searchValue: (r) => r.description,
  },
]

/** Loading skeleton of the drawer body ([3.3] 341:11575). */
function DrawerSkeleton() {
  const bar = (w: number | string, h = 12) => <span className="skeleton block rounded-full" style={{ width: w, height: h }} />
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading rules">
      <div className="flex flex-col gap-2">
        {bar(48)}
        {bar('100%')}
        {bar('100%')}
        {bar(96)}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          {bar(48)}
          {bar(96)}
        </div>
      ))}
      <div className="flex flex-col gap-2">
        {bar(48)}
        {bar(72, 24)}
      </div>
    </div>
  )
}

/**
 * Figma: "Pattern / Threat Intel / Technique drawer" ([3] 340:8488 · [3.1] search · [3.2] no results · [3.3] loading).
 * Side panel 720 over the matrix: technique id (copy link), tactic, technique name ↗, Rules ( n ) table with
 * "Filter by rule or description". Expand (⤢) opens the full rules list [4].
 * Same chrome as the shared SidePanel, plus the Expand action in the header.
 */
export function TechniqueDrawer({
  technique: t,
  tactic,
  onClose,
  onExpand,
}: {
  technique: Technique
  tactic?: Tactic
  onClose: () => void
  onExpand: () => void
}) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const toast = useToast()
  const fetchRules = useCallback(() => api.threatIntel.techniqueRules(t.id), [t.id])
  const q = useMockQuery(fetchRules)
  const code = techniqueCode(t.id)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const f = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input')
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault()
        f[f.length - 1].focus()
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault()
        f[0].focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus({ preventScroll: true })
    }
  }, [onClose])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast({ tone: 'success', title: 'Link copied', body: `Anyone with access can open ${code} from this link.` })
    } catch {
      toast({ tone: 'error', title: 'Couldn’t copy the link', body: 'Copy it from the address bar instead.' })
    }
  }

  const iconBtn = 'grid size-8 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg'

  return createPortal(
    <div className="fixed inset-x-0 top-[var(--layout-header-height)] bottom-0 z-50">
      <div className="animate-fade absolute inset-0 bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-slide-in-right absolute top-0 right-0 bottom-0 flex w-[720px] flex-col border-l border-line bg-page shadow-overlay"
      >
        <header className="flex flex-col gap-4 bg-alpha-50 px-6 pt-5 pb-5" style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}>
          <div className="flex items-center gap-2">
            <h2 id={titleId} className="text-base font-bold underline underline-offset-4">
              {code}
            </h2>
            <button type="button" onClick={copyLink} aria-label={`Copy link to ${code}`} className={iconBtn}>
              <Icon icon={Link04Icon} size={18} />
            </button>
            <span className="flex-1" />
            <button type="button" onClick={onExpand} aria-label="Open the full rules list" title="Open the full rules list" className={iconBtn}>
              <Icon icon={FullScreenIcon} size={20} />
            </button>
            <button type="button" onClick={onClose} aria-label="Close panel" className={iconBtn}>
              <Icon icon={Cancel01Icon} size={20} />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {tactic && (
              <span className="text-xs text-fg-secondary">
                {tactic.name} ({tactic.id})
              </span>
            )}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() =>
                  toast({
                    tone: 'info',
                    title: `${code} on MITRE ATT&CK`,
                    body: 'The MITRE ATT&CK knowledge base opens outside the platform.',
                  })
                }
                className="inline-flex items-center gap-2 text-left text-lg font-medium text-link hover:underline"
              >
                {t.name}
                <Icon icon={SquareArrowUpRightIcon} size={18} />
              </button>
              <Link
                to={withFlags(`/investigate/hunting/new?technique=${code}`)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line-overlay bg-control px-3 text-sm font-medium transition-colors hover:bg-secondary-hover"
              >
                <Icon icon={Target01Icon} size={16} />
                Hunt for {code}
              </Link>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto px-6 pt-4 pb-6">
          {q.status === 'loading' ? (
            <DrawerSkeleton />
          ) : (
            <TableBlock
              title="Rules"
              count={q.data?.length}
              columns={ruleColumns(true).map((c) => ({ ...c, filter: c.key === 'name' ? c.filter : undefined }))}
              rows={q.data}
              rowKey={(r) => r.id}
              status={q.status}
              onRetry={q.refetch}
              searchPlaceholder="Filter by rule or description ..."
              pageSize={8}
              empty={{
                title: 'No rules cover this technique yet',
                body: 'Request a custom detection rule so Cognna can detect it.',
                action: (
                  <Link
                    to={withFlags('/detect/custom-detections?modal=request')}
                    className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium transition-colors hover:bg-primary-hover"
                  >
                    Request a custom rule
                  </Link>
                ),
              }}
              error={{ title: 'We couldn’t load the rules', body: 'Something went wrong on our side. Try again.' }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
