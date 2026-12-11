import type { CSSProperties, ReactNode } from 'react'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { Icon } from '@/components/ui/Icon'
import { asset } from '@/lib/asset'
import { withFlags } from '@/lib/url'
import { requestEmail as e } from '@/mocks/settings/marketplace'

/**
 * Figma: "[2.3]. New Marketplace Service Request · Email" (245:6518) — sent to the Cognna team when a
 * client requests an offer. Built from Email / Header, Body text, Key–value list, Callout, Footer.
 * Emails are the only light surfaces: colours come from the brand primitives in tokens.css.
 * Missing light primitives (neutral-50/100/200, blue-50) are mixed from existing tokens with
 * color-mix() instead of hardcoded hex — see `light` below.
 */
const light = {
  page: 'var(--cognna-base-white)',
  text: 'var(--cognna-navy-800)',
  muted: 'var(--cognna-neutral-600)',
  link: 'var(--cognna-brand-digital-blue)',
  divider: 'color-mix(in srgb, var(--cognna-neutral-400) 35%, var(--cognna-base-white))', // ≈ neutral-200
  footer: 'color-mix(in srgb, var(--cognna-neutral-400) 14%, var(--cognna-base-white))', // ≈ neutral-100
  calloutBg: 'color-mix(in srgb, var(--cognna-brand-digital-blue) 8%, var(--cognna-base-white))', // ≈ blue-50
  calloutBorder: 'color-mix(in srgb, var(--cognna-brand-digital-blue) 25%, var(--cognna-base-white))',
} satisfies Record<string, string>

const rows: [string, ReactNode][] = [
  ['Service', e.service],
  ['Category', e.category],
  ['Requested by', `${e.requester} · ${e.email}`],
  ['Organization', e.organization],
  ['Requested on', e.requestedOn],
  ['Request ID', e.requestId],
]

const logoMask = (color: string): CSSProperties => ({
  background: color,
  maskImage: `url(${asset('brand/cognna-logo.svg')})`,
  maskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskImage: `url(${asset('brand/cognna-logo.svg')})`,
  WebkitMaskSize: 'contain',
  WebkitMaskRepeat: 'no-repeat',
})

export function RequestEmailPreview() {
  return (
    <>
      <PageHeader
        breadcrumb={[
          { label: 'Home', to: withFlags('/') },
          { label: 'MarketPlace', to: withFlags('/marketplace') },
          { label: 'Email preview' },
        ]}
        title="New Marketplace Service Request"
        description="Email sent to the Cognna Marketplace team when a client requests a service."
      />
      <article
        aria-label={`Email: ${e.subject}`}
        className="animate-enter mx-auto w-[640px] overflow-hidden rounded-lg shadow-overlay"
        style={{ background: light.page, color: light.text }}
      >
        {/* Email / Header */}
        <header className="flex h-[90px] items-center justify-between px-8" style={{ background: 'var(--cognna-brand-cognna-dark)' }}>
          <img src={asset('brand/cognna-logo.svg')} alt="Cognna" width={110} height={26} />
          <span className="rounded-md border px-3 py-2 text-2xs" style={{ borderColor: 'var(--border-brand)', background: 'var(--cognna-navy-850)', color: 'var(--cognna-base-white)' }}>
            Detect the Undetectable. Defeat the Unpredictable
          </span>
        </header>

        <div className="flex flex-col gap-6 px-8 py-8 text-base">
          <p style={{ color: light.muted }}>{e.subject}</p>
          <p>
            Hello Cognna team,
            <br />
            {e.requester} from {e.organization} requested a Marketplace service. Review the request below and contact the client within 2
            business days.
          </p>

          {/* Email / Key–value list */}
          <dl className="text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex h-9 items-center border-b" style={{ borderColor: light.divider }}>
                <dt className="w-[156px] shrink-0" style={{ color: light.muted }}>
                  {k}
                </dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          {/* Email / Callout */}
          <div className="flex gap-3 rounded-md border border-l-4 px-4 py-3 text-sm" style={{ background: light.calloutBg, borderColor: light.calloutBorder, borderLeftColor: light.link }}>
            <Icon icon={InformationCircleIcon} size={20} className="shrink-0" />
            <p>The client is waiting for a scoping call. Requests not answered within 2 business days are escalated to the account manager.</p>
          </div>

          <p className="text-sm">Open the request in the Cognna admin console to assign an owner and update its status.</p>
          <p className="text-sm">Questions about this request? Reply to this email and the Marketplace team will help.</p>
        </div>

        {/* Email / Footer */}
        <footer className="flex flex-col items-center gap-4 px-8 py-8 text-center text-sm" style={{ background: light.footer }}>
          <span role="img" aria-label="Cognna" className="block h-[26px] w-[110px]" style={logoMask(light.text)} />
          <nav className="flex gap-4 font-medium" style={{ color: light.link }}>
            <span>Notification settings</span>
            <span>Help center</span>
            <span>Privacy</span>
          </nav>
          <p style={{ color: light.muted }}>Cognna · {'{{company_postal_address}}'} · Support: {'{{support_email}}'}</p>
          <p style={{ color: light.muted }}>
            Confidential: this message may contain sensitive security information intended only for the named recipient. If you received it
            in error, delete it and tell us at {'{{support_email}}'}. Do not forward.
          </p>
          <p style={{ color: light.muted }}>© 2026 Cognna. All rights reserved.</p>
        </footer>
      </article>
    </>
  )
}
