import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PencilEdit02Icon, Shield01Icon, SparklesIcon, ThumbsDownIcon, ThumbsUpIcon } from '@hugeicons/core-free-icons'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { Threat } from '@/mocks/detect/threats'
import type { Severity } from '@/mocks/types'
import { CopyButton, FieldRow, FieldValue, Section } from './meta'

const dispTone: Record<string, Tone> = { 'Confirmed Incident': 'gray', 'False Positive': 'gray', Benign: 'gray', 'Expected-Authorized': 'gray', Escalated: 'gray' }
const reviewMeta = { awaiting: { label: 'Awaiting review', tone: 'blue' }, held: { label: 'Held', tone: 'orange' }, monitoring: { label: 'Monitoring', tone: 'yellow' }, decided: { label: 'Reviewed', tone: 'green' } } as const

/** One-line AI verdict used in the summary header, side panel and prioritized cards. */
export function AiVerdictLine({ threat, onView, className }: { threat: Threat; onView?: () => void; className?: string }) {
  const ai = threat.ai
  if (!ai) return null
  return (
    <p className={cn('flex flex-wrap items-center gap-2 text-xs text-fg-secondary', className)}>
      <Icon icon={SparklesIcon} size={18} className="text-fg" />
      <span>AI Investigation:</span>
      <span className="rounded-md bg-control px-2 py-1 font-medium text-fg-secondary">{ai.disposition}</span>
      <span>
        {ai.from && ai.to
          ? `with ${ai.confidencePct}% confidence rate, alert priority is de-escalated from ${cap(ai.from)} to ${cap(ai.to)}.`
          : `proposes ${ai.action} with ${ai.confidence.toLowerCase()} confidence.`}
      </span>
      {onView && (
        <button type="button" onClick={onView} className="font-medium text-link hover:underline">
          View investigation
        </button>
      )}
    </p>
  )
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

const coverage = [
  { state: 'LAGGING', tone: 'yellow' as Tone, name: 'Google SecOps · Authentication', key: 'secops:category/authentication', relied: true, note: 'Events arrive 40–55 minutes late. History is complete; the last hour is not.', warn: true },
  { state: 'LIVE', tone: 'green' as Tone, name: 'ServiceNow · Change tickets', key: 'itsm:servicenow.change', relied: true, note: 'Tickets name configuration items, not hostnames, so a missing ticket for a host is weak evidence.', warn: false },
  { state: 'ERROR', tone: 'red' as Tone, name: 'Microsoft Defender · Device actions API', key: 'defender:api.machineactions', relied: false, note: 'The API timed out on 3 of the last 5 calls.', warn: true },
]

const claims = [
  { status: 'RAN, EMPTY', tone: 'gray' as Tone, claim: '—', query: 'servicenow.changes(ci="WIN-FIN-0231", window="2026-10-26T06:00Z/2026-10-26T10:00Z", state="approved")', result: 'No approved change covers the host in the window.', source: 'itsm:servicenow.change' },
  { status: 'RAN, ERROR', tone: 'yellow' as Tone, claim: '—', query: 'defender.machine_actions(device="WIN-FIN-0231", type="CollectInvestigationPackage", since="now-24h")', result: 'No approved change covers the host in the window.', source: 'itsm:servicenow.change' },
  { status: 'REFUTED', tone: 'red' as Tone, claim: 'IT collected the dump as sanctioned troubleshooting.', from: ['Step 7', 'Step 7', 'Step 7'], result: 'No change ticket and no deployment parent. The Defender check errored and is not counted.', source: 'agent' },
  { status: 'RAN, RESULT', tone: 'blue' as Tone, claim: '—', query: 'alerts.group(activity_key="7c1e2a90:rule-4411@host:win-fin-0231")', result: '3 alerts between 08:12 and 08:16 UTC, one host, one process.', source: 'agent' },
  { status: 'CONFIRMED', tone: 'green' as Tone, claim: 'The 3 alerts are one activity: one host, one process, within 4 minutes.', from: ['Step 3'], result: 'No alert in the group comes from another host.', source: 'agent' },
]

const changers = [
  'An approved change or IT ticket naming svc-fin-app for crash-dump collection on WIN-FIN-0231 would move this to Expected-Authorized.',
  'Proof that the 08:09 RDP sign-in was made by the named owner of svc-fin-app from a sanctioned jump host would lower this to Escalated (gate open).',
  'If the Defender check that errored shows IT collected an investigation package at 08:12, the dump would be explained.',
]

const steps = ['Catalogue Check', 'Prior Work', 'Parse Group', 'Evidence pull', 'Interpret', 'Refute probes', 'Pivots', 'Verdict', 'Quality gate']

/**
 * Figma: "[2.7] Alert details - AI Investigation" (422:243450) — Triage Report: agree / disagree / Override,
 * AI verdict (Create case → new case), Coverage declaration, Alert Summary, Investigation path,
 * Claims ledger, What would change this verdict, agent findings and the audit note.
 */
export function TriageReport({ threat, onChanged, onFeedbackDown, onOverride, compact }: { threat: Threat; onChanged: (t: Threat) => void; onFeedbackDown: () => void; onOverride: () => void; compact?: boolean }) {
  const toast = useToast()
  const ai = threat.ai!
  const [voting, setVoting] = useState(false)
  const agree = () => {
    setVoting(true)
    api.threats
      .verdictFeedback(threat.id, 'up')
      .then((t) => (onChanged(t), toast({ tone: 'success', title: 'Verdict confirmed', body: 'Recorded on this threat and appended to the telemetry log.' })), (e: Error) => toast({ tone: 'error', title: 'Couldn’t save', body: e.message }))
      .finally(() => setVoting(false))
  }
  const rm = reviewMeta[ai.review]
  return (
    <div className="flex flex-col gap-4">
      <div className={cn('flex flex-wrap items-center gap-3 rounded-2xl border border-line-brand bg-alpha-50', compact ? 'p-4' : 'px-6 py-4')}>
        <h2 className="flex-1 text-lg font-medium">Triage Report</h2>
        <span className="text-xs text-fg-secondary">Do you agree with the verdict?</span>
        <button type="button" aria-label="Agree with the verdict" aria-pressed={ai.feedback === 'up'} disabled={voting} onClick={agree} className={cn('grid size-9 place-items-center rounded-md border', ai.feedback === 'up' ? 'border-success-border text-success' : 'border-line text-fg-secondary hover:bg-control-hover')}>
          <Icon icon={ThumbsUpIcon} size={18} />
        </button>
        <button type="button" aria-label="Disagree with the verdict" aria-pressed={ai.feedback === 'down'} onClick={onFeedbackDown} className={cn('grid size-9 place-items-center rounded-md border', ai.feedback === 'down' ? 'border-error-border text-error' : 'border-line text-fg-secondary hover:bg-control-hover')}>
          <Icon icon={ThumbsDownIcon} size={18} />
        </button>
        <Button variant="secondary" className="border-primary" leftIcon={<Icon icon={PencilEdit02Icon} size={18} />} onClick={onOverride}>
          Override
        </Button>
      </div>

      <Section title="AI verdict">
        <div className="flex flex-wrap gap-8">
          <Meta label="Status">
            <Badge tone={rm.tone} size={28}>
              {rm.label}
            </Badge>
          </Meta>
          <Meta label="Disposition">
            <Badge tone={dispTone[ai.disposition]} size={28}>
              {ai.disposition}
            </Badge>
          </Meta>
          <Meta label="Action">
            {ai.action === 'Create case' ? (
              <Link to={withFlags(`/respond/cases/new?from=${threat.id}`)} className="inline-flex h-7 items-center rounded-md border border-[var(--tone-red-border)] px-2.5 text-xs font-medium text-[var(--tone-red-fg)] uppercase hover:bg-[var(--tone-red-bg)]">
                Create case
              </Link>
            ) : (
              <Badge tone="gray" size={28}>
                {ai.action.toUpperCase()}
              </Badge>
            )}
          </Meta>
          <Meta label="Confidence">
            <Badge tone={ai.confidence === 'High' ? 'orange' : 'yellow'} size={28}>
              {ai.confidence}
            </Badge>
          </Meta>
        </div>
        <p className="mt-4 text-sm leading-6">{ai.text}</p>
        {ai.override && (
          <p className="mt-3 rounded-md border border-line bg-inset p-3 text-xs text-fg-secondary">
            Overridden by {ai.override.by}: {ai.override.disposition} · {ai.override.action}. “{ai.override.reason}”
          </p>
        )}
      </Section>

      <Section title="Coverage declaration" icon={<Icon icon={Shield01Icon} size={20} />} bodyClassName="p-0">
        <p className="bg-[var(--tone-orange-bg)] px-4 py-3 text-xs">
          4 coverage gaps: secops:category/authentication (LAGGING), itsm:servicenow.change (NOT_MAPPABLE), defender:api.machineactions (ERROR), secops:category/network (TEXT_ONLY). Absent by design: elastic:logs-endpoint.events.registry.
        </p>
        <div className={cn('grid gap-4 p-4', compact ? 'grid-cols-1' : 'grid-cols-2')}>
          {coverage.map((c) => (
            <div key={c.key} className="flex flex-col gap-1 rounded-lg border border-line-brand p-3 text-xs">
              <div className="flex items-start gap-2">
                <Badge tone={c.tone} size={28}>
                  {c.state}
                </Badge>
                <div className="flex flex-1 flex-col">
                  <span className="text-sm font-medium">{c.name}</span>
                  <span className="text-fg-muted">{c.key}</span>
                </div>
                <Badge tone={c.relied ? 'blue' : 'gray'}>{c.relied ? 'Relied on' : 'Not relied on'}</Badge>
              </div>
              <p className="mt-2">Parse: parsed · Mappability: mappable</p>
              <p className={c.warn ? 'text-[var(--tone-yellow-fg)]' : 'text-success'}>An empty result here does not count as absence.</p>
              <p className="text-fg-secondary">{c.note}</p>
              <p className="text-fg-muted">Measured 26 Oct 08:25 UTC</p>
            </div>
          ))}
        </div>
      </Section>

      {!compact && (
        <>
          <Section title="Alert Summary">
            <dl>
              <FieldRow label="Alert ID">{threat.id}</FieldRow>
              <FieldRow label="Alert Name">{threat.title}</FieldRow>
              <FieldRow label="Timestamp">
                <FieldValue kind="date" value={threat.timestamp} />
              </FieldRow>
              <FieldRow label="Initial Priority">
                <SeverityBadge level={(ai.from ?? 'high') as Severity} />
              </FieldRow>
              <FieldRow label="Final Priority">
                <SeverityBadge level={(ai.to ?? threat.severity) as Severity} />
              </FieldRow>
              <FieldRow label="Analyst Summary">{ai.text}</FieldRow>
            </dl>
          </Section>
          <Section title="Investigation path">
            <InvestigationPath host={threat.host} />
          </Section>
          <Section title="Claims ledger">
            <p className="mb-4 text-sm font-medium">Refute probes (4) — the disconfirming checks attempted against this verdict</p>
            <div className="grid grid-cols-2 gap-4">
              {claims.map((c, i) => (
                <article key={i} className="flex gap-4 rounded-lg border border-line-brand p-3">
                  <div className="w-16 shrink-0 text-xs">
                    <p className="font-medium">{c.from?.[0] === 'Step 3' ? 'Step 3' : 'Step 7'}</p>
                    <p className="text-fg-muted">Refute probes</p>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                    <div className="flex items-start gap-2">
                      <div className="flex-1">
                        <p className="text-2xs font-medium tracking-wide text-fg-muted">CLAIM</p>
                        <p className="text-sm">{c.claim}</p>
                      </div>
                      <Badge tone={c.tone}>{c.status}</Badge>
                    </div>
                    <p className="mt-1 text-2xs font-medium tracking-wide text-fg-muted">HOW IT WAS CHECKED</p>
                    {c.query ? (
                      <div className="flex items-start gap-2 rounded-md bg-control p-2 font-mono text-xs">
                        <span className="flex-1 break-all">{c.query}</span>
                        <CopyButton label="Query" value={c.query} />
                      </div>
                    ) : (
                      <p className="text-sm">
                        From{' '}
                        {c.from!.map((s, j) => (
                          <a key={j} href="#claims" className="mr-1 font-medium text-link underline">
                            {s}
                          </a>
                        ))}
                      </p>
                    )}
                    <p className="mt-1 text-2xs font-medium tracking-wide text-fg-muted">RESULT</p>
                    <p>{c.result}</p>
                    <p className="text-fg-muted">Source: {c.source}</p>
                  </div>
                </article>
              ))}
            </div>
          </Section>
          <Section title="What would change this verdict">
            <ul className="flex flex-col gap-4">
              {changers.map((c) => (
                <li key={c} className="border-l-2 border-primary pl-3 text-sm">
                  {c}
                  <p className="text-xs text-fg-muted">
                    Ledger: <span className="font-medium text-link">Step 3</span>
                  </p>
                </li>
              ))}
            </ul>
          </Section>
          {[
            ['Discovery Agent Findings', `The discovery agent found ${threat.host} (${threat.assetIp}) owned by the finance team, with 2 other alerts this week and no maintenance window.`],
            ['Threat Intelligence Agent Findings', `${threat.destIp} is not on a Cognna block list. The hash of rundll32’s payload matches no known family; first seen 3 days ago in the region.`],
            ['Attached Evidence', 'process_tree.json · lsass_access_events.csv · rdp_signins.csv — attached to the triage run and kept for 90 days.'],
          ].map(([t, b]) => (
            <Section key={t} title={t} defaultOpen={false}>
              <p className="text-sm text-fg-secondary">{b}</p>
            </Section>
          ))}
        </>
      )}
      <p className="flex items-center gap-3 rounded-2xl border border-line-brand bg-alpha-50 px-6 py-4 text-xs text-fg-secondary">
        <Icon icon={SparklesIcon} size={20} className="text-[var(--tone-yellow-fg)]" />
        Confirm, Challenge and Override are recorded on this threat and appended to the telemetry log. One threat per decision; there is no bulk confirm. Nothing reaches the customer’s console until you approve a case.
      </p>
    </div>
  )
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-fg-muted">{label}</span>
      {children}
    </div>
  )
}

/** "Investigation path": entities on top, triage steps below, dashed links by probe outcome. */
function InvestigationPath({ host }: { host: string }) {
  const entities = [
    ['Alert group', 'ALR-77410'],
    ['File', 'ls.dmp'],
    ['Host', host],
    ['Account', 'svc-fin-app'],
    ['Process', 'procdump64.exe'],
    ['Network', '10.44.18.207'],
    ['Host', 'WKS-OPS-131'],
  ]
  const ex = (i: number) => 60 + i * 130
  const sx = (i: number) => 40 + i * 100
  const links: [number, number, 'q' | 'e' | 'f' | 'n'][] = [
    [0, 0, 'e'], [1, 1, 'q'], [2, 2, 'q'], [2, 5, 'f'], [3, 3, 'q'], [4, 4, 'q'], [4, 0, 'e'], [5, 6, 'n'], [6, 7, 'q'], [2, 8, 'e'],
  ]
  const style = { q: { stroke: 'var(--chart-1)', dash: '6 4' }, e: { stroke: 'var(--fg-secondary, currentColor)', dash: '2 3' }, f: { stroke: 'var(--chart-4)', dash: '8 3 2 3' }, n: { stroke: 'var(--chart-8)', dash: '1 6' } }
  const rel = [['raised on', 0, 2], ['wrote', 1, 4], ['ran', 2, 4], ['signed in to', 3, 2], ['source of', 5, 3], ['resolves to', 5, 6]] as const
  return (
    <div className="overflow-x-auto">
      <svg viewBox="0 0 940 330" className="mx-auto block w-full max-w-[940px]" role="img" aria-label="Investigation path from entities to triage steps">
        <text x="20" y="20" className="fill-[var(--color-fg-muted)] text-[11px] font-medium">ENTITIES</text>
        {rel.map(([l, a, b], i) => {
          const x1 = ex(a) + 40
          const x2 = ex(b) + 40
          const mid = (x1 + x2) / 2
          return (
            <g key={i}>
              <path d={`M${x1},90 Q${mid},${40 - i * 4} ${x2},90`} fill="none" stroke="var(--chart-3)" strokeOpacity=".6" />
              <rect x={mid - 32} y={46 - i * 2} width="64" height="16" rx="8" fill="var(--surface-raised)" stroke="var(--chart-3)" strokeOpacity=".6" />
              <text x={mid} y={58 - i * 2} textAnchor="middle" className="fill-[var(--color-fg-secondary)] text-[10px]">{l}</text>
            </g>
          )
        })}
        {links.map(([e, s, k], i) => (
          <line key={i} x1={ex(e) + 40} y1={122} x2={sx(s) + 40} y2={232} stroke={style[k].stroke} strokeDasharray={style[k].dash} strokeOpacity=".8" />
        ))}
        {entities.map(([t, v], i) => (
          <g key={i}>
            <rect x={ex(i)} y={90} width="88" height="32" rx="6" fill="var(--surface-raised)" stroke="var(--color-line-strong)" />
            <text x={ex(i) + 8} y={103} className="fill-[var(--color-fg-muted)] text-[9px]">{t}</text>
            <text x={ex(i) + 8} y={116} className="fill-[var(--color-fg)] text-[10px] font-medium">{v.length > 14 ? `${v.slice(0, 13)}…` : v}</text>
          </g>
        ))}
        <text x="20" y="226" className="fill-[var(--color-fg-muted)] text-[11px] font-medium">STEPS</text>
        {steps.map((s, i) => (
          <g key={s}>
            <rect x={sx(i)} y={232} width="88" height="32" rx="6" fill="var(--surface-raised)" stroke={i === 5 ? 'var(--chart-4)' : 'var(--color-line-strong)'} />
            <text x={sx(i) + 6} y={252} className="fill-[var(--color-fg)] text-[10px]">{s}</text>
            <rect x={sx(i) + 72} y={232} width="16" height="32" rx="4" fill={i === 5 ? 'var(--chart-4)' : 'var(--color-primary)'} />
            <text x={sx(i) + 80} y={252} textAnchor="middle" className="fill-[var(--color-fg)] text-[10px] font-bold">{i + 1}</text>
          </g>
        ))}
        <text x="40" y="285" className="fill-[var(--color-success)] text-[11px]">accept-with-corrections · tier 3</text>
      </svg>
      <div className="mt-2 flex flex-wrap justify-center gap-6 text-xs text-fg-secondary">
        <Legend dash="6 4" color="var(--chart-1)" label="Step queried this entity" />
        <Legend dash="2 3" color="currentColor" label="Probe returned empty" />
        <Legend dash="8 3 2 3" color="var(--chart-4)" label="Probe failed or errored" />
        <Legend dash="1 6" color="var(--chart-8)" label="Declared, not run" />
      </div>
    </div>
  )
}

function Legend({ dash, color, label }: { dash: string; color: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="28" height="4" aria-hidden>
        <line x1="0" y1="2" x2="28" y2="2" stroke={color} strokeDasharray={dash} strokeWidth="2" />
      </svg>
      {label}
    </span>
  )
}
