import type { ReactNode } from 'react'
import { EscalationMatrix } from './EscalationMatrix'
import { SlaPolicy } from './SlaPolicy'

/** Pattern gallery for /patterns — Escalation matrix + SLA policy variants (live mock data, org "org-1"). */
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

export function EscalationSlaGallery() {
  return (
    <div className="flex flex-col gap-6">
      <S title="Organizations / Escalation matrix · edit" node="94:4215 · 79:107479">
        <EscalationMatrix orgId="org-1" mode="edit" />
      </S>
      <S title="Organizations / Escalation matrix · read-only" node="79:109489">
        <EscalationMatrix orgId="org-2" mode="readonly" />
      </S>
      <S title="Organizations / SLA policy · edit" node="79:114546">
        <SlaPolicy orgId="org-1" mode="edit" />
      </S>
      <S title="Organizations / SLA policy · read-only" node="79:119827 · 94:6652">
        <SlaPolicy orgId="org-2" mode="readonly" />
      </S>
      <S title="Organizations / SLA policy · no access" node="79:120710">
        <SlaPolicy orgId="org-3" mode="no-access" />
      </S>
    </div>
  )
}
