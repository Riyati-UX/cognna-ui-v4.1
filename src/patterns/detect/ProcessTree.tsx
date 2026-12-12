import { useEffect, useMemo, useRef, useState } from 'react'
import { Add01Icon, AlertCircleIcon, Cancel01Icon, Clock01Icon, Copy01Icon, HierarchyIcon, Maximize01Icon, MinusSignIcon, RefreshIcon, Target02Icon, UserCircleIcon, LayoutTable01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import type { ProcessNode } from '@/mocks/detect/threatsData'
import { EmptyBlock } from './ThreatSections'
import { CopyButton, useCopy } from './meta'

const short = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
const long = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const t = (iso: string) => short.format(new Date(iso)).replace(/^(\d+) (\w+)/, '$2 $1')
const tl = (iso: string) => long.format(new Date(iso)).replace(/^(\d+) (\w+)/, '$2 $1')

/**
 * Figma: "Process Tree" (424:257957) — 1 · Main flow (default focused on the alert process, hover
 * shows the full command line, process selected → details panel), 2 · Long chain & collapse,
 * 3 · Earlier history, 4 · Empty & error, and the copy toasts (447:178).
 *   ?process=error  shows the error state
 */
export function ProcessTree({ chain, host }: { chain: ProcessNode[] | null; host: string }) {
  const failed = new URLSearchParams(window.location.search).get('process') === 'error'
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    const id = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(id)
  }, [retry])
  if (loading)
    return (
      <div className="grid h-[720px] grid-cols-[242px_1fr] gap-0 overflow-hidden rounded-2xl border border-line-brand bg-alpha-50" role="status" aria-label="Loading process tree">
        <div className="flex flex-col gap-4 border-r border-line p-4">{Array.from({ length: 8 }, (_, i) => <span key={i} className="skeleton h-4" />)}</div>
        <div className="flex flex-col gap-6 p-8">{Array.from({ length: 5 }, (_, i) => <span key={i} className="skeleton h-20 w-[380px]" style={{ marginLeft: i * 32 }} />)}</div>
      </div>
    )
  if (failed)
    return (
      <div className="rounded-2xl border border-line-brand bg-alpha-50">
        <EmptyBlock icon={AlertCircleIcon} title="We couldn’t load the process tree" body="The endpoint sensor didn’t answer. Try again in a moment." action={<Button variant="secondary" size="sm" leftIcon={<Icon icon={RefreshIcon} size={16} />} onClick={() => setRetry((r) => r + 1)}>Retry</Button>} />
      </div>
    )
  if (!chain?.length)
    return (
      <div className="rounded-2xl border border-line-brand bg-alpha-50">
        <EmptyBlock icon={HierarchyIcon} title="No process data for this threat" body="Process trees come from endpoint sensors. This threat was detected from network or identity logs." />
      </div>
    )
  return <TreeView chain={chain} host={host} />
}

function TreeView({ chain, host }: { chain: ProcessNode[]; host: string }) {
  const copy = useCopy()
  const alertIdx = chain.findIndex((p) => p.alert)
  const [earlier, setEarlier] = useState(false)
  const [collapsed, setCollapsed] = useState(chain.length > 14)
  const [expandedMiddle, setExpandedMiddle] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; l: number; t: number } | null>(null)

  const visible = useMemo(() => {
    const idx = chain.map((_, i) => i).filter((i) => earlier || !chain[i].earlier)
    if (!collapsed || expandedMiddle || idx.length <= 10) return idx.map((i) => ({ i }))
    const head = idx.slice(0, 3)
    const tail = idx.slice(-4)
    return [...head.map((i) => ({ i })), { i: -1, hidden: idx.length - 7 }, ...tail.map((i) => ({ i }))]
  }, [chain, earlier, collapsed, expandedMiddle])
  const earlierCount = chain.filter((p) => p.earlier).length

  const focusAlert = () => scroller.current?.querySelector('[data-alert]')?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
  useEffect(() => {
    const id = setTimeout(focusAlert, 50)
    return () => clearTimeout(id)
  }, [])
  const fit = () => {
    const el = scroller.current
    if (!el) return
    const content = el.firstElementChild as HTMLElement
    const s = Math.min(1, (el.clientHeight - 40) / (content.scrollHeight / zoom), (el.clientWidth - 40) / (content.scrollWidth / zoom))
    setZoom(Math.max(0.4, Math.round(s * 100) / 100))
  }
  const sel = selected !== null ? chain[selected] : null

  return (
    <div className={cn('grid h-[760px] gap-[30px]', sel ? 'grid-cols-[1fr_400px]' : 'grid-cols-1')}>
      <div className="grid min-w-0 grid-cols-[242px_1fr] overflow-hidden rounded-2xl border border-line-brand bg-alpha-50">
        <aside className="flex flex-col overflow-hidden border-r border-line">
          <div className="px-5 py-4">
            <h2 className="text-base font-medium">Process chain ({chain.length})</h2>
            <p className="text-2xs text-fg-muted">Oldest first · host {host}</p>
          </div>
          <div className="flex justify-between border-y border-line bg-[var(--table-head-bg)] px-4 py-2 text-2xs font-medium">
            <span>Process name</span>
            <span>Start time</span>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {chain.map((p, i) =>
              p.earlier && !earlier ? null : (
                <li key={p.pid}>
                  <button type="button" onClick={() => (setSelected(i), setExpandedMiddle(true))} className={cn('flex h-11 w-full items-center gap-2 border-b border-line px-4 text-left text-xs hover:bg-hover-wash', selected === i && 'bg-selected')}>
                    {p.alert && <span className="size-1.5 rounded-full bg-error-solid" aria-label="Alert process" />}
                    <span className="flex-1 truncate font-medium">{p.name}</span>
                    <span className="text-2xs text-fg-muted">{t(p.start)}</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </aside>
        <div className="relative min-w-0">
          <div className="absolute top-4 right-4 z-10 flex items-center gap-1 rounded-lg border border-line-brand bg-page/90 p-1 text-2xs backdrop-blur">
            <CtlBtn label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))} icon={MinusSignIcon} />
            <span className="w-10 text-center" aria-live="polite">{Math.round(zoom * 100)}%</span>
            <CtlBtn label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))} icon={Add01Icon} />
            <CtlBtn label="Focus the alert process" onClick={focusAlert} icon={Target02Icon} />
            {chain.length > 10 && (
              <button type="button" onClick={() => (setCollapsed((c) => !c), setExpandedMiddle(false))} aria-pressed={collapsed && !expandedMiddle} className="flex h-8 items-center gap-1.5 rounded-md px-2 hover:bg-control-hover">
                <Icon icon={LayoutTable01Icon} size={18} /> {collapsed && !expandedMiddle ? 'Expand all' : 'Collapse middle'}
              </button>
            )}
            <button type="button" onClick={fit} className="flex h-8 items-center gap-1.5 rounded-md px-2 hover:bg-control-hover">
              <Icon icon={Maximize01Icon} size={16} /> Fit to screen
            </button>
          </div>
          <div
            ref={scroller}
            className="h-full cursor-grab overflow-auto active:cursor-grabbing"
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return
              drag.current = { x: e.clientX, y: e.clientY, l: e.currentTarget.scrollLeft, t: e.currentTarget.scrollTop }
            }}
            onPointerMove={(e) => {
              if (!drag.current) return
              e.currentTarget.scrollLeft = drag.current.l - (e.clientX - drag.current.x)
              e.currentTarget.scrollTop = drag.current.t - (e.clientY - drag.current.y)
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerLeave={() => (drag.current = null)}
            onWheel={(e) => {
              if (!e.ctrlKey) return
              e.preventDefault()
              setZoom((z) => Math.min(2, Math.max(0.4, +(z - Math.sign(e.deltaY) * 0.1).toFixed(2))))
            }}
          >
            <div className="origin-top-left p-8 pb-16" style={{ transform: `scale(${zoom})`, width: 'max-content' }}>
              {earlierCount > 0 && (
                <button type="button" onClick={() => setEarlier((v) => !v)} className="mb-4 text-xs font-medium text-link hover:underline">
                  {earlier ? 'Hide earlier history' : `Show earlier history (${earlierCount})`}
                </button>
              )}
              <ol className="flex flex-col gap-6">
                {visible.map((v, depth) =>
                  v.i === -1 ? (
                    <li key="mid" style={{ marginLeft: depth * 32 }}>
                      <button type="button" onClick={() => setExpandedMiddle(true)} className="flex h-12 w-[380px] items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong text-xs text-fg-secondary hover:bg-control-hover">
                        … {'hidden' in v ? v.hidden : 0} more processes · show
                      </button>
                    </li>
                  ) : (
                    <li key={chain[v.i].pid} style={{ marginLeft: depth * 32 }} className="relative">
                      {depth > 0 && <span aria-hidden className="absolute -top-6 -left-4 h-[46px] w-4 border-b border-l border-line-strong" />}
                      <Node p={chain[v.i]} active={selected === v.i} hovered={hover === v.i} onHover={(h) => setHover(h ? v.i : null)} onSelect={() => setSelected(v.i)} alert={v.i === alertIdx} />
                    </li>
                  ),
                )}
              </ol>
            </div>
          </div>
          <p className="absolute bottom-3 left-5 text-2xs text-fg-muted">
            {visible.filter((v) => v.i !== -1).length} processes · drag to move · Ctrl + scroll to zoom
          </p>
        </div>
      </div>
      {sel && (
        <aside className="animate-slide-in-right flex flex-col overflow-y-auto rounded-2xl border border-line-brand bg-alpha-50" aria-label="Process details">
          <header className="flex items-start gap-3 border-b border-line px-5 py-4">
            <div className="flex-1">
              <h3 className="text-base font-medium">Process details</h3>
              <p className="text-xs text-fg-muted">Selected in the process tree</p>
            </div>
            <button type="button" aria-label="Close process details" onClick={() => setSelected(null)} className="grid size-8 place-items-center rounded-md border border-line hover:bg-control-hover">
              <Icon icon={Cancel01Icon} size={18} />
            </button>
          </header>
          <div className="flex flex-col gap-5 p-5 text-sm">
            <div className="flex items-center gap-3 rounded-lg border border-line p-4">
              <Hex alert={sel.alert} ended={!!sel.end} />
              <div>
                <p className="font-medium">{sel.name}</p>
                <p className="text-xs text-fg-muted">PID {sel.pid}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <D label="Process ID (PID)">{sel.pid}</D>
              <D label="Parent PID">{sel.ppid || '—'}</D>
            </div>
            <D label="File path">{sel.path}</D>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-medium tracking-wide text-fg-muted uppercase">Command line</span>
                <button type="button" onClick={() => copy('Command line', sel.cmd)} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-control-hover">
                  <Icon icon={Copy01Icon} size={16} /> Copy
                </button>
              </div>
              <p className="rounded-md border border-line bg-inset p-3 font-mono text-xs break-all">{sel.cmd}</p>
            </div>
            <D label="User">
              <span className="flex items-center gap-2">
                {sel.user} <CopyButton label="User" value={sel.user} />
              </span>
            </D>
            <div className="grid grid-cols-2 gap-4">
              <D label="Start time">{tl(sel.start)} UTC</D>
              <D label="End time">{sel.end ? `${tl(sel.end)} UTC` : '—'}</D>
            </div>
            <D label="File hash (SHA-256)">
              <span className="flex items-start gap-2 break-all">
                {sel.hash} <CopyButton label="File hash" value={sel.hash} />
              </span>
            </D>
            <D label="Signer">{sel.signer}</D>
          </div>
        </aside>
      )}
    </div>
  )
}

function Node({ p, active, hovered, onHover, onSelect, alert }: { p: ProcessNode; active: boolean; hovered: boolean; onHover: (h: boolean) => void; onSelect: () => void; alert: boolean }) {
  // The full command line opens below the node, or above it when there's no room before the viewport edge.
  const [above, setAbove] = useState(false)
  return (
    <div
      className="relative"
      onMouseEnter={(e) => {
        setAbove(e.currentTarget.getBoundingClientRect().bottom + 160 > window.innerHeight)
        onHover(true)
      }}
      onMouseLeave={() => onHover(false)}
    >
      <button
        type="button"
        data-alert={alert || undefined}
        onClick={onSelect}
        aria-pressed={active}
        className={cn('flex w-[380px] flex-col gap-2 rounded-lg border bg-raised p-3 text-left transition-colors', alert ? 'border-error-border' : active ? 'border-line-focus' : 'border-line-brand hover:border-line-strong')}
      >
        <span className="flex items-center gap-2">
          <Hex alert={p.alert} ended={!!p.end} />
          <span className="flex-1 text-sm font-medium">{p.name}</span>
          {alert && <span className="rounded-sm border border-error-border px-1.5 text-2xs text-error">Alert process</span>}
          {p.unsigned && <span className="rounded-sm border border-[var(--tone-yellow-border)] px-1.5 text-2xs text-[var(--tone-yellow-fg)]">Unsigned</span>}
          {p.end && <span className="rounded-sm bg-control px-1.5 text-2xs text-fg-muted">Ended</span>}
        </span>
        <span className="truncate rounded-sm bg-inset px-2 py-1 text-xs">{p.cmd}</span>
        <span className="flex items-center gap-4 text-xs text-fg-secondary">
          <span className="flex items-center gap-1">
            <Icon icon={UserCircleIcon} size={16} /> {p.user}
          </span>
          <span className="flex items-center gap-1">
            <Icon icon={Clock01Icon} size={16} /> {tl(p.start)}
          </span>
        </span>
      </button>
      {hovered && p.cmd.length > 48 && (
        <div role="tooltip" className={cn('animate-fade absolute left-0 z-20 w-[460px] rounded-md bg-tooltip p-3 font-mono text-xs break-all text-fg-secondary shadow-tooltip', above ? 'bottom-full mb-2' : 'top-full mt-2')}>
          {p.cmd}
        </div>
      )}
    </div>
  )
}

function Hex({ alert, ended }: { alert?: boolean; ended?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden>
      <path d="M10 1.5 17.5 5.75v8.5L10 18.5 2.5 14.25v-8.5z" fill={alert ? 'var(--color-error-solid)' : ended ? 'var(--chart-8)' : 'var(--chart-1)'} />
    </svg>
  )
}

function CtlBtn({ label, icon, onClick }: { label: string; icon: typeof Add01Icon; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-8 place-items-center rounded-md hover:bg-control-hover">
      <Icon icon={icon} size={18} />
    </button>
  )
}

function D({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-2xs font-medium tracking-wide text-fg-muted uppercase">{label}</span>
      <span className="text-sm">{children}</span>
    </div>
  )
}
