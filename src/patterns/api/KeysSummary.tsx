import { useState } from 'react'
import { Copy01Icon, LinkSquare02Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import type { ApiPlan } from '@/mocks/settings/apiAccessData'
import { ApiKpiCard, KpiValue, Progress, fmtCompact } from './parts'

export const API_BASE_URL = 'https://api.cognna.com/v1'

const planLabel: Record<ApiPlan, string> = { starter: 'Starter', advanced: 'Advanced', business: 'Business', enterprise: 'Enterprise' }

/**
 * Figma: "Pattern / API / Keys summary" (138:22365) — Base URL, monthly quota, keys used, MCP access.
 * Variants: Advanced / Business (3 of 3) / Enterprise (MCP included). `loading` renders skeleton cards.
 */
export function KeysSummary({
  plan,
  quotaUsed,
  quotaTotal,
  rateLimit,
  resetsOn,
  activeKeys,
  keyLimit,
  mcp,
  loading,
  onUpgrade,
}: {
  plan: ApiPlan
  quotaUsed: number
  quotaTotal: number
  rateLimit: number
  resetsOn: string
  activeKeys: number
  keyLimit: number
  mcp: boolean
  loading?: boolean
  onUpgrade?: () => void
}) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  if (loading)
    return (
      <div className="grid grid-cols-4 gap-5" aria-busy="true" aria-label="Loading API summary">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-36 flex-col gap-3 rounded-xl border border-line bg-alpha-50 p-4">
            <span className="skeleton h-3 w-24 rounded-sm" />
            <span className="skeleton h-6 w-32 rounded-sm" />
            <span className="skeleton h-1.5 w-full rounded-full" />
            <span className="skeleton h-3 w-40 rounded-sm" />
          </div>
        ))}
      </div>
    )
  const quota = quotaTotal ? quotaUsed / quotaTotal : 0
  const keys = keyLimit ? activeKeys / keyLimit : 0
  const keyTone = keys > 1 ? 'red' : keys === 1 ? 'yellow' : 'blue'
  return (
    <div className="grid grid-cols-4 gap-5">
      <ApiKpiCard label="Base URL" index={0}>
        <div className="flex items-center gap-2">
          <a href={API_BASE_URL} target="_blank" rel="noreferrer" className="truncate text-sm underline underline-offset-2 hover:text-link">
            {API_BASE_URL}
          </a>
          <button
            type="button"
            aria-label="Copy base URL"
            onClick={() => {
              navigator.clipboard?.writeText(API_BASE_URL).catch(() => {})
              setCopied(true)
              toast({ tone: 'success', title: 'Base URL copied' })
              setTimeout(() => setCopied(false), 1500)
            }}
            className="grid size-6 place-items-center rounded-sm text-fg-secondary hover:bg-control-hover hover:text-fg"
          >
            <Icon icon={copied ? Tick02Icon : Copy01Icon} size={16} />
          </button>
        </div>
        <p className="text-xs text-fg-muted">Header x-api-key · TLS 1.2+</p>
      </ApiKpiCard>

      <ApiKpiCard label={`Monthly quota · ${planLabel[plan]}`} tone={quota >= 0.9 ? 'red' : 'orange'} index={1}>
        <KpiValue value={`${fmtCompact(quotaUsed)} / ${fmtCompact(quotaTotal)}`} unit="calls" />
        <Progress value={quota} tone={quota >= 0.9 ? 'red' : 'orange'} label="Monthly quota used" />
        <p className="text-xs text-fg-muted">
          Resets {resetsOn} · {rateLimit.toLocaleString('en-US')} requests/min per organization
        </p>
      </ApiKpiCard>

      <ApiKpiCard label="Keys" tone={keyTone === 'blue' ? 'blue' : keyTone} index={2}>
        <KpiValue value={activeKeys} unit={`of ${keyLimit} keys`} />
        <Progress value={keys} tone={keyTone} label="Active keys used" />
        <p className="text-xs text-fg-muted">
          {keys > 1
            ? `${activeKeys - keyLimit} over the ${planLabel[plan]} limit`
            : keys === 1
              ? `Limit reached on ${planLabel[plan]}`
              : 'Expired and revoked keys don’t count'}
        </p>
      </ApiKpiCard>

      {mcp ? (
        <ApiKpiCard
          label="MCP access"
          tone="green"
          index={3}
          extra={
            <Badge tone="green" size={24}>
              Included
            </Badge>
          }
        >
          <p className="text-xs">Connect AI assistants to COGNNA using the same keys and permissions.</p>
          <a
            href="https://docs.cognna.example/api/mcp"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 self-start text-sm text-link underline underline-offset-2"
          >
            API documentation <Icon icon={LinkSquare02Icon} size={16} />
          </a>
        </ApiKpiCard>
      ) : (
        <ApiKpiCard
          label="MCP access"
          tone="yellow"
          index={3}
          extra={
            <span className="inline-flex h-6 items-center rounded-md border border-[var(--tone-yellow-border)] px-2 text-xs font-medium text-[var(--tone-yellow-fg)]">
              Only on Enterprise
            </span>
          }
        >
          <p className="text-xs">Let AI assistants query alerts and cases over MCP.</p>
          <button
            type="button"
            onClick={onUpgrade}
            className="inline-flex h-10 items-center self-start rounded-md border border-line-overlay px-4 text-sm transition-colors hover:bg-control-hover"
          >
            Upgrade to Enterprise
          </button>
        </ApiKpiCard>
      )}
    </div>
  )
}
