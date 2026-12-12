import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Activity01Icon, ArrowDown01Icon, Copy01Icon, InformationCircleIcon, Note01Icon, Shield01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { CaseRecord, ClaimProbe, Coverage } from '@/mocks/respond/cases'

function Accordion({ title, icon, children, right }: { title: string; icon?: IconSvgElement; children: ReactNode; right?: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-alpha-50">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        {icon && <Icon icon={icon} size={18} />}
        <h3 className="flex-1 text-sm font-medium">{title}</h3>
        {right}
        <button type="button" aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${title}`} onClick={() => setOpen((o) => !o)} className="grid size-7 place-items-center rounded-md hover:bg-control-hover">
          <Icon icon={ArrowDown01Icon} size={16} className={cn('transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      {open && <div className="flex flex-col gap-3 p-4">{children}</div>}
    </section>
  )
}

const stateTone: Record<Coverage['state'], string> = { LAGGING: 'yellow', LIVE: 'green', ERROR: 'red' }
const probeTone: Record<ClaimProbe['verdict'], string> = { 'RAN, EMPTY': 'gray', REFUTED: 'red', CONFIRMED: 'green' }

function Tag({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center rounded-md border px-2 text-2xs font-medium whitespace-nowrap" style={{ color: `var(--tone-${tone}-fg)`, borderColor: `var(--tone-${tone}-border)`, background: `var(--tone-${tone}-bg)` }}>
      {children}
    </span>
  )
}

function Gap({ children }: { children: ReactNode }) {
  return <p className="w-fit rounded-md border border-line-brand bg-[var(--tone-violet-bg)] px-2 py-1 text-2xs text-fg-secondary">{children}</p>
}

/** Investigation path graph: entities (top), steps (bottom), relationship arcs and step links. */
function PathGraph({ entities, relations, steps }: { entities: { kind: string; name: string; asset?: string }[]; relations: string[]; steps: string[] }) {
  const ex = (i: number) => 12 + i * 20 // % positions
  const sx = (i: number) => 4 + i * 16.5
  const arcs: [number, number, string][] = [
    [0, 2, relations[0]],
    [1, 3, relations[1]],
    [2, 4, relations[3]],
    [3, 2, relations[2]],
    [4, 1, relations[4]],
  ]
  return (
    <div className="relative h-[320px] w-full" role="img" aria-label="Investigation path: entities linked by relationships, and the steps that checked them">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {arcs.map(([a, b], i) => (
          <path key={i} d={`M ${ex(a)} 34 Q ${(ex(a) + ex(b)) / 2} ${4 + i * 3} ${ex(b)} 34`} fill="none" stroke="var(--tone-violet-solid)" strokeOpacity={0.7} strokeWidth={0.25} vectorEffect="non-scaling-stroke" />
        ))}
        {[0, 1, 2, 3, 4].map((e) => (
          <line key={e} x1={ex(e)} y1={48} x2={sx(Math.min(5, e + 1)) + 6} y2={84} stroke="var(--tone-blue-solid)" strokeWidth={1} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1={ex(2)} y1={48} x2={sx(5) + 6} y2={84} stroke="var(--tone-yellow-solid)" strokeWidth={1.5} strokeDasharray="6 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute top-0 left-0 text-xs font-medium text-fg-muted">ENTITIES</span>
      {arcs.map(([a, b, label], i) => (
        <span key={label} className="absolute -translate-x-1/2 rounded-full border border-line-brand bg-[var(--tone-violet-bg)] px-2 text-2xs text-fg-secondary backdrop-blur" style={{ left: `${(ex(a) + ex(b)) / 2}%`, top: `${6 + i * 3}%` }}>
          {label}
        </span>
      ))}
      {entities.map((e, i) => {
        const inner = (
          <>
            <span className="text-2xs text-fg-muted">{e.kind}</span>
            <span className="truncate text-xs font-bold">{e.name}</span>
          </>
        )
        const cls = 'absolute top-[34%] flex w-[18%] -translate-x-1/2 -translate-y-1/2 flex-col rounded-md border border-line-brand bg-raised px-2 py-1.5'
        return e.asset ? (
          <Link key={e.name} to={withFlags(`/discover/assets/${e.asset}`)} className={cn(cls, 'hover:border-line-focus')} style={{ left: `${ex(i)}%`, top: '40%' }}>
            {inner}
          </Link>
        ) : (
          <div key={e.name} className={cls} style={{ left: `${ex(i)}%`, top: '40%' }}>
            {inner}
          </div>
        )
      })}
      <span className="absolute top-[60%] left-[58%] rounded-md border border-[var(--tone-yellow-border)] bg-raised px-2 text-2xs text-[var(--tone-yellow-fg)]">error</span>
      <span className="absolute top-[74%] left-0 text-xs font-medium text-fg-muted">STEPS</span>
      <ol className="absolute bottom-0 left-0 flex w-full gap-1.5">
        {steps.map((s, i) => (
          <li key={s} className={cn('flex h-12 flex-1 items-center overflow-hidden rounded-md border bg-raised pl-2 text-xs', i === steps.length - 1 ? 'border-[var(--tone-yellow-border)]' : 'border-line')}>
            <span className="flex-1 leading-tight">{s}</span>
            <span className={cn('grid h-full w-6 place-items-center font-medium', i === steps.length - 1 ? 'bg-[var(--tone-yellow-solid)] text-page' : 'bg-primary')}>{i + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * Figma: "Respond / Reasoning trail" — drawer [4.5] (455:11102) and case page [18] (455:17298).
 * Read-only record of the AI verdict the case was filed from: override note, verdict, coverage declaration,
 * evaluation record, investigation path, claims ledger, "what would change this verdict".
 */
export function ReasoningTrail({ c, onFullDetails }: { c: CaseRecord; onFullDetails?: () => void }) {
  const toast = useToast()
  const q = useMockQuery(api.cases.reasoning)
  if (!c.verdict)
    return <TableEmptyState type="no-records" title="No reasoning trail" body="This case wasn’t filed from a Cognna AI verdict, so there is no recorded trail. Manual cases keep their history in the Timeline." />
  if (q.status === 'loading')
    return (
      <div className="flex flex-col gap-3">
        {[80, 160, 240].map((h) => (
          <div key={h} className="skeleton rounded-xl" style={{ height: h }} />
        ))}
      </div>
    )
  if (q.status === 'error') return <TableEmptyState type="error" body={q.error.message} onAction={q.refetch} />
  const t = q.data
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-md border border-[var(--tone-blue-border)] bg-[var(--tone-blue-bg)] px-4 py-3 text-sm">
        <Icon icon={InformationCircleIcon} size={18} className="mt-0.5 shrink-0 text-[var(--tone-blue-fg)]" />
        <p>
          {t.override.replace('Step 5.', '')}
          <span className="text-link">Step 5.</span>
        </p>
      </div>
      <Gap>{t.gapNote}</Gap>

      <Accordion
        title="AI verdict (before override)"
        right={
          <span className="rounded-md border border-[var(--tone-green-border)] px-2 py-0.5 text-xs text-[var(--tone-green-fg)]">Reviewed</span>
        }
      >
        <dl className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="mb-1 text-xs text-fg-muted">Disposition</dt>
            <dd className="w-fit rounded-md border border-line px-2 py-0.5 text-xs">{t.verdict.disposition}</dd>
          </div>
          <div>
            <dt className="mb-1 text-xs text-fg-muted">Action</dt>
            <dd className="w-fit rounded-md border border-line px-2 py-0.5 text-xs">{t.verdict.action}</dd>
          </div>
          <div>
            <dt className="mb-1 text-xs text-fg-muted">Confidence</dt>
            <dd className="font-medium">
              {t.verdict.confidence} — <span className="text-[var(--tone-yellow-fg)]">{t.verdict.cap}</span>
              <p className="mt-1 text-xs font-normal text-fg-muted">Reason: {t.verdict.reason}</p>
            </dd>
          </div>
        </dl>
      </Accordion>

      <Accordion title="Coverage declaration" icon={Shield01Icon}>
        <p className="text-xs text-fg-muted">Coverage classes come from the tenant readiness capability.</p>
        <p className="rounded-md border border-[var(--tone-yellow-border)] bg-[var(--tone-yellow-bg)] px-3 py-2 text-sm">{t.coverageSummary}</p>
        {t.coverage.map((cv) => (
          <article key={cv.source} className="flex flex-col gap-1 rounded-lg border border-line bg-alpha-50 p-3 text-xs">
            <header className="flex items-start gap-2">
              <Tag tone={stateTone[cv.state]}>{cv.state}</Tag>
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-medium">{cv.name}</span>
                <span className="text-fg-muted">{cv.source}</span>
              </span>
              <span className={cn('rounded-md border px-2 py-0.5', cv.relied ? 'border-[var(--tone-blue-border)] text-[var(--tone-blue-fg)]' : 'border-line text-fg-secondary')}>{cv.relied ? 'Relied on' : 'Not relied on'}</span>
            </header>
            <p className="text-fg-secondary">Parse: parsed · Mappability: mappable</p>
            <p style={{ color: `var(--tone-${stateTone[cv.state]}-fg)` }}>{cv.absence}</p>
            <p className="text-fg-secondary">{cv.note}</p>
            <p className="text-fg-muted">{cv.measured}</p>
          </article>
        ))}
        <Gap>{t.gap4}</Gap>
      </Accordion>

      <Accordion title="Evaluation record">
        <dl className="grid grid-cols-3 gap-4 text-sm">
          {[
            ['Outcome', t.evaluation.outcome],
            ['Tier', t.evaluation.tier],
            ['Spot checks', t.evaluation.spot],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-fg-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Accordion>

      <Accordion title="Investigation path" icon={Activity01Icon}>
        <div className="flex items-start gap-4">
          <p className="flex-1 text-xs text-fg-muted">Top row: entities observed in the customer’s environment, linked by the relationships the telemetry shows. Bottom row: the steps taken, in order.</p>
          {onFullDetails && (
            <Button variant="secondary" className="border-line-focus" onClick={onFullDetails}>
              View full details
            </Button>
          )}
        </div>
        <PathGraph entities={t.entities} relations={t.relations} steps={t.steps} />
        <p className="text-xs text-success">{t.stepsNote}</p>
      </Accordion>

      <Accordion title="Claims ledger" icon={Activity01Icon}>
        <p className="text-xs text-fg-muted">Every claim, the exact query or tool call that checked it, and what came back. Each row carries the step that produced it. Empty and errored probes are recorded, never omitted.</p>
        <p className="text-sm font-medium">Refute probes ({t.probes.length + 1}) — the disconfirming checks attempted against this verdict</p>
        {t.probes.map((p, i) => (
          <article key={i} className="flex flex-col gap-2 rounded-lg border border-line bg-alpha-50 p-3 text-sm">
            <header className="flex items-center gap-2 text-xs">
              <span className="font-medium">Step {p.step}</span>
              <span className="flex-1 text-fg-muted">Refute probes</span>
              <Tag tone={probeTone[p.verdict]}>{p.verdict}</Tag>
            </header>
            <div>
              <p className="text-2xs font-medium text-fg-muted">CLAIM</p>
              <p>{p.claim}</p>
            </div>
            <div>
              <p className="text-2xs font-medium text-fg-muted">HOW IT WAS CHECKED</p>
              {p.how ? (
                <div className="mt-1 flex items-start gap-2 rounded-md bg-page px-3 py-2 font-mono text-xs">
                  <code className="flex-1 break-all">{p.how}</code>
                  <button
                    type="button"
                    aria-label="Copy query"
                    onClick={() => (void navigator.clipboard?.writeText(p.how).catch(() => undefined), toast({ tone: 'success', title: 'Query copied' }))}
                    className="text-fg-secondary hover:text-fg"
                  >
                    <Icon icon={Copy01Icon} size={14} />
                  </button>
                </div>
              ) : (
                <p>
                  From{' '}
                  {p.howSteps?.map((s, k) => (
                    <span key={k} className="text-link">
                      Step {s}
                      {k < (p.howSteps?.length ?? 0) - 1 ? ', ' : ''}
                    </span>
                  ))}
                </p>
              )}
            </div>
            <div>
              <p className="text-2xs font-medium text-fg-muted">RESULT</p>
              <p>{p.result}</p>
            </div>
            <p className="text-xs text-fg-muted">Source: {p.source}</p>
          </article>
        ))}
      </Accordion>

      <Accordion title="What would change this verdict" icon={Note01Icon}>
        <p className="text-xs text-fg-muted">Stated on every verdict, so you can attack it instead of only agreeing with it.</p>
        <div className="rounded-lg border border-line bg-alpha-50 p-3 text-sm">
          {t.wouldChange}
          <p className="mt-1 text-xs">
            Ledger: <span className="text-link">Step 3</span>
          </p>
        </div>
      </Accordion>
      <p className="text-xs text-fg-muted">Read-only. This is the trail recorded for the verdict the case was filed from.</p>
    </div>
  )
}
