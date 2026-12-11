import { useSettingsCrumbs } from '@/pages/settings/settingsCrumbs'
import { EmailButton, EmailFacts, EmailFrame, mail } from './EmailFrame'

/** Figma: "Expiry email · 14 days before" (143:21102) / "· 3 days before" (143:21258). */
export function ExpiryEmail({ days }: { days: 14 | 3 }) {
  const date = days === 14 ? '25 Dec 2026' : '14 Dec 2026'
  return (
    <EmailFrame
      subject={`${days === 3 ? 'Action needed: ' : ''}API key “Splunk SIEM sync” expires in ${days} days`}
      to="Administrators of Northwind Security"
      footerNote="You received this email because you are an Administrator of Northwind Security."
    >
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium" style={{ color: days === 3 ? 'var(--tone-red-solid)' : mail.brand }}>
          Expires in {days} days
        </p>
        <h2 className="text-2xl font-bold" style={{ color: mail.ink }}>
          Your API key “Splunk SIEM sync” expires on {date}
        </h2>
      </div>
      <p className="text-base leading-6">
        {days === 3
          ? 'In 3 days, integrations using this key will start getting 401 errors. Rotate it now to keep them running.'
          : 'To keep your integration running, rotate the key before it expires. Rotating creates a new key and keeps the current one working for a short overlap.'}
      </p>
      <EmailFacts
        rows={[
          ['Key', 'Splunk SIEM sync'],
          ['Permissions', 'alerts:read, cases:read'],
          ['Last used', '11 Dec 2026, 09:58 AST'],
          ['Organization', 'Northwind Security'],
        ]}
      />
      <EmailButton>Rotate key in COGNNA</EmailButton>
      <p className="text-xs leading-5">
        You’re receiving this because you’re an Administrator of Northwind Security on COGNNA. Key expiry emails can’t be turned off.
      </p>
    </EmailFrame>
  )
}

/** /settings/api/emails — previews of both expiry emails. */
export function ApiEmailsPage() {
  useSettingsCrumbs([{ label: 'Email previews' }])
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">Key expiry emails</h1>
      <p className="text-sm text-fg-muted">Sent to Administrators 14 and 3 days before a key expires.</p>
      <div className="flex flex-wrap gap-8">
        <ExpiryEmail days={14} />
        <ExpiryEmail days={3} />
      </div>
    </div>
  )
}
