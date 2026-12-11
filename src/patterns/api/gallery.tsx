import type { ReactNode } from 'react'
import { LockPasswordIcon } from '@hugeicons/core-free-icons'
import { apiKeys } from '@/mocks/settings/apiAccessData'
import { ApiAccessHeader } from './ApiAccessHeader'
import { ApiStateCard } from './ApiStateCard'
import { KeysSummary } from './KeysSummary'
import { KeysTable } from './KeysTable'
import { KeyStatusBadge, PermissionTag } from './parts'

/** Pattern gallery for /patterns — API Access patterns and their variants. */
const noop = () => {}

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

export function ApiGallery() {
  const summary = { quotaUsed: 142000, quotaTotal: 250000, rateLimit: 600, resetsOn: '1 Mar 2027' }
  return (
    <div className="flex flex-col gap-6">
      <S title="API / API Access — header" node="139:9318">
        <ApiAccessHeader onQuickstart={noop} />
      </S>
      <S title="API / Keys summary — Advanced · Enterprise · at limit · loading" node="139:9318">
        <KeysSummary plan="advanced" {...summary} activeKeys={6} keyLimit={10} mcp={false} onUpgrade={noop} />
        <KeysSummary plan="enterprise" {...summary} quotaTotal={2000000} activeKeys={12} keyLimit={50} mcp />
        <KeysSummary plan="business" {...summary} activeKeys={3} keyLimit={3} mcp={false} onUpgrade={noop} />
        <KeysSummary plan="advanced" {...summary} activeKeys={0} keyLimit={10} mcp={false} loading />
      </S>
      <S title="API / Keys table — badges, tags, states" node="139:11355">
        <div className="flex flex-wrap gap-2">
          <KeyStatusBadge status="active" />
          <KeyStatusBadge status="expiring" days={8} />
          <KeyStatusBadge status="expired" />
          <KeyStatusBadge status="revoked" />
          <KeyStatusBadge status="deleted" />
          <PermissionTag id="alerts:read" />
          <PermissionTag id="cases:write" />
        </div>
        <KeysTable keys={apiKeys} status="success" onAction={noop} onCreate={noop} />
        <KeysTable keys={apiKeys} status="success" onAction={noop} onCreate={noop} createDisabledReason="Your plan allows 10 keys. Revoke one or upgrade." usageUnavailable />
        <KeysTable keys={undefined} status="loading" onAction={noop} onCreate={noop} />
        <KeysTable keys={undefined} status="error" onRetry={noop} onAction={noop} onCreate={noop} />
        <KeysTable keys={[]} status="success" onAction={noop} onCreate={noop} />
      </S>
      <S title="API / API Access — access denied" node="139:9318">
        <ApiStateCard icon={LockPasswordIcon} title="Only Administrators can manage API access">
          Ask an Administrator in your organization to create a key for your integration.
        </ApiStateCard>
      </S>
    </div>
  )
}
