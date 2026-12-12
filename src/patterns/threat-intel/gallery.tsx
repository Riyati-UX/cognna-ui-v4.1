import { useCallback, type ReactNode } from 'react'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { RuleRequestForm, emptyRuleRequest, sampleRuleRequest } from '@/patterns/custom-detections/RuleRequestForm'
import { RuleStatusBadge, RuleStatusMenuPanel } from '@/patterns/custom-detections/RuleStatusMenu'
import { RuleRequestsTable } from '@/patterns/custom-detections/RuleRequestsTable'
import { CveDetails, CveDetailsSkeleton } from '@/patterns/vuln-detections/CveDetails'
import { CveList } from '@/patterns/vuln-detections/CveList'
import { ExportAsPanel } from '@/patterns/vuln-detections/ExportMenu'
import { IntelFeedCard, IntelPost } from '@/patterns/detect/OverviewWidgets'
import { DateRangePicker } from './DateRangePicker'
import { TimeRangePanel } from './IntelFilterMenu'
import { IntelKpiCard } from './MitreMatrixPage'
import { TechniqueCard, TechniqueCardSkeleton } from './TechniqueCard'

/**
 * Pattern gallery for /patterns — Detect › Custom Detections (rule requests), Vulnerability detections (CVE list +
 * details) and Threat Intelligence (KPI card, technique card, menus, date picker). The full MITRE matrix page and the
 * technique drawer live on /detect/threat-intelligence (drawer: /detect/threat-intelligence/T1548).
 */
function S({ title, node, children }: { title: string; node: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-6">
      <header className="flex items-baseline justify-between">
        <h2 className="text-lg font-medium">{title}</h2>
        <span className="text-xs text-fg-muted">Figma {node}</span>
      </header>
      {children}
    </section>
  )
}
function V({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

const noop = () => {}

export function DetectExtrasGallery() {
  const fetchCve = useCallback(() => api.vulnDetections.get('CVE-2023-38949'), [])
  const cve = useMockQuery(fetchCve)
  const fetchCov = useCallback(() => api.threatIntel.coverage(), [])
  const cov = useMockQuery(fetchCov)
  const pick = (id: string) => cov.data?.techniques.find((t) => t.id === id)
  return (
    <div className="flex flex-col gap-6">
      <S title="Detect / Rule requests table" node="333:2241">
        <RuleRequestsTable onRequest={noop} />
      </S>
      <S title="Detect / Rule request form · status menu" node="333:9057 · 333:8677">
        <div className="flex flex-wrap items-start gap-8">
          <V name="Empty">
            <div className="w-[350px]">
              <RuleRequestForm value={emptyRuleRequest} onChange={noop} />
            </div>
          </V>
          <V name="Validation">
            <div className="w-[350px]">
              <RuleRequestForm value={emptyRuleRequest} onChange={noop} errors={{ name: 'Rule name is required.', description: 'Description is required.' }} />
            </div>
          </V>
          <V name="Filled">
            <div className="w-[350px]">
              <RuleRequestForm value={sampleRuleRequest} onChange={noop} />
            </div>
          </V>
          <V name="Status badges + menu">
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                {(['Requested', 'In Progress', 'Active', 'Declined'] as const).map((s) => (
                  <RuleStatusBadge key={s} status={s} />
                ))}
              </div>
              <RuleStatusMenuPanel value="In Progress" onSelect={noop} />
            </div>
          </V>
        </div>
      </S>
      <S title="Detect / CVE list" node="335:2341">
        <CveList />
      </S>
      <S title="Detect / CVE details" node="335:8910 · 335:9081">
        {cve.data ? <CveDetails cve={cve.data} onExport={noop} /> : <CveDetailsSkeleton />}
        <CveDetailsSkeleton />
      </S>
      <S title="Threat Intel / Technique card · KPI card · menus" node="340:2394 · 341:11576">
        <div className="flex flex-wrap items-start gap-6">
          <div className="grid w-[960px] grid-cols-3 gap-6">
            <IntelKpiCard kpi={cov.data?.kpis[0]} />
            <IntelKpiCard kpi={cov.data?.kpis[1]} />
            <IntelKpiCard />
          </div>
          {['T1548', 'T1134', 'T1484'].map((id) => {
            const t = pick(id)
            return (
              <V key={id} name={t ? `${t.covered}/6` : 'Loading'}>
                <div className="w-[231px]">{t ? <TechniqueCard technique={t} expanded={id === 'T1548'} /> : <TechniqueCardSkeleton />}</div>
              </V>
            )
          })}
          <V name="Export as">
            <ExportAsPanel onSelect={noop} />
          </V>
          <V name="Date range">
            <TimeRangePanel value={{ preset: '7d' }} onPick={noop} onCustom={noop} />
          </V>
          <V name="Custom date range">
            <DateRangePicker initial={{ from: '2026-10-14', to: '2026-10-30' }} onApply={noop} onCancel={noop} />
          </V>
        </div>
      </S>
      <S title="Detect / Intel feed · Intel post" node="311:69097 · 311:69053">
        <div className="flex flex-wrap items-start gap-8">
          <V name="Intel post">
            <ul className="w-[420px]">
              <IntelPost post={{ id: 'g1', liked: 'Mohammed R liked', time: '3h', text: 'New IOC set published: 14 C2 domains tied to the APT39 phishing wave now block automatically across your tenants.', comments: 46, reposts: 18, likes: 363 }} />
            </ul>
          </V>
          <V name="Intel feed (Detect overview card)">
            <div className="w-[545px]">
              <IntelFeedCard />
            </div>
          </V>
        </div>
      </S>
    </div>
  )
}
