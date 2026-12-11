import { EmailFacts, EmailFrame, mail } from '@/patterns/api/emails/EmailFrame'

/** Figma: "Upgrade Request · Email" (127:23178) — internal notification to Customer Success. */
export function UpgradeRequestEmail({
  org = 'Northwind Security',
  user = 'Ahmed Sami',
  email = 'ahmed.sami@northwind-sec.example',
  pkg = 'Business MDR',
}: {
  org?: string
  user?: string
  email?: string
  pkg?: string
}) {
  return (
    <EmailFrame subject={`Upgrade Request — ${org} → ${pkg}`} to="Cognna Customer Success" support={false}>
      <h2 className="text-2xl font-bold" style={{ color: mail.ink }}>
        Upgrade Request
      </h2>
      <EmailFacts
        rows={[
          ['Organization Name', org],
          ['User Name', user],
          ['User Email', email],
          ['Requested Package', pkg],
        ]}
      />
    </EmailFrame>
  )
}
