import { Button } from '@/components/ui/Button'

const rows: [string, string, string, string][] = [
  ['API access', 'Included', 'Included', 'Included'],
  ['Rate limit', '120 requests/min', '600 requests/min', '1,500 requests/min · custom'],
  ['Monthly API quota', '50,000 calls', '250,000 calls', '1,000,000 calls · custom'],
  ['Max API keys', '3', '10', '25 · custom or unlimited'],
  ['MCP access', 'Enterprise only', 'Enterprise only', 'Included'],
]

/** Figma: "Upsell · Starter plan (API not included)" (140:21882) — hero + COMPARE API PLANS table. */
export function ApiUpsell({ onUpgrade, onContact }: { onUpgrade: () => void; onContact: () => void }) {
  return (
    <section className="animate-enter grid grid-cols-[1fr_minmax(0,644px)] overflow-hidden rounded-2xl border border-line-brand bg-alpha-50">
      <div className="flex flex-col justify-center gap-4 p-6">
        <h2 className="text-3xl font-bold">Bring COGNNA into your SIEM, SOAR and ticketing tools</h2>
        <p className="text-base text-fg-secondary">
          The COGNNA API lets your engineers pull alerts, cases and AI case summaries into the tools your SOC already uses — and post comments back to cases.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" onClick={onContact}>
            Talk to us
          </Button>
          <Button size="lg" className="w-[264px]" onClick={onUpgrade}>
            Upgrade plan
          </Button>
        </div>
        <p className="text-xs text-fg-muted">Plans are managed in Settings › Plan and Billing.</p>
      </div>
      <div className="flex flex-col bg-card">
        <h3 className="px-4 py-5 text-base font-medium tracking-wide uppercase">Compare API plans</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="h-14 bg-[var(--table-head-bg)] text-left text-xs text-[var(--table-head-text)]">
              {['Entitlement', 'Business', 'Advanced', 'Enterprise'].map((h) => (
                <th key={h} scope="col" className="border-b border-line-brand px-4 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="h-16 border-t border-line text-fg-secondary">
                {r.map((c, i) => (
                  <td key={i} className="max-w-[160px] truncate px-4 text-xs" title={c}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
