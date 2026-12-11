import type { CSSProperties, ReactNode } from 'react'
import { asset } from '@/lib/asset'

/**
 * Light email surface shared by the API and Billing email previews (Figma "Expiry email" 143:21102,
 * "Upgrade request · Email to COGNNA" 127:23178). Emails are the only light surfaces, so they use the
 * primitive tokens only. Missing primitives (light gray footer + dividers) are mixed from existing ones —
 * see the report: --cognna-neutral-50 / --cognna-neutral-200 are needed.
 */
export const mail = {
  ink: 'var(--cognna-brand-cognna-dark)',
  body: 'var(--cognna-neutral-600)',
  muted: 'var(--cognna-neutral-500)',
  brand: 'var(--cognna-brand-digital-blue)',
  paper: 'var(--cognna-base-white)',
  line: 'color-mix(in srgb, var(--cognna-neutral-400) 25%, var(--cognna-base-white))',
  wash: 'color-mix(in srgb, var(--cognna-neutral-400) 12%, var(--cognna-base-white))',
}

function Logo({ color, height = 24 }: { color: string; height?: number }) {
  const url = `url(${asset('brand/cognna-logo.svg')})`
  const style: CSSProperties = {
    width: (height * 131) / 31,
    height,
    background: color,
    WebkitMaskImage: url,
    maskImage: url,
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  }
  return <span role="img" aria-label="Cognna" className="block" style={style} />
}

export function EmailFrame({
  subject,
  to,
  children,
  footerNote,
  support = true,
}: {
  subject: string
  to: string
  children: ReactNode
  footerNote?: string
  /** Show the "reach out to our support team" paragraph (off for the Upgrade Request email). */
  support?: boolean
}) {
  return (
    <figure className="flex w-[640px] shrink-0 flex-col gap-3">
      <figcaption className="flex flex-col gap-0.5 text-xs text-fg-muted">
        <span>
          <span className="text-fg-secondary">Subject:</span> {subject}
        </span>
        <span>
          <span className="text-fg-secondary">To:</span> {to}
        </span>
      </figcaption>
      <article className="overflow-hidden rounded-lg text-sm shadow-overlay" style={{ background: mail.paper, color: mail.body }}>
        <header className="flex items-center justify-between px-8 py-6" style={{ background: mail.ink }}>
          <Logo color={mail.paper} />
          <span
            className="rounded-md border px-3 py-2 text-2xs"
            style={{ borderColor: 'var(--cognna-blue-alpha-16)', background: 'var(--cognna-navy-850)', color: mail.paper }}
          >
            Detect the Undetectable. Defeat the Unpredictable
          </span>
        </header>
        <div className="flex flex-col gap-6 px-8 py-8">{children}</div>
        {support && (
          <p className="px-8 pb-8 text-xs leading-5" style={{ color: mail.body }}>
            Should you have any questions, concerns, or require assistance, please do not hesitate to reach out to our dedicated support team at
            support@cognna.com.
          </p>
        )}
        <footer className="flex flex-col items-center gap-4 px-8 py-8 text-center text-xs leading-5" style={{ background: mail.wash, color: mail.body }}>
          <Logo color={mail.brand} height={22} />
          {footerNote && <p>{footerNote}</p>}
          <p className="flex gap-4 font-medium" style={{ color: mail.brand }}>
            <span>Notification settings</span>
            <span>Help center</span>
            <span>Privacy</span>
          </p>
          <p>Cognna · {'{{company_postal_address}}'} · Support: {'{{support_email}}'}</p>
          <p>
            Confidential: this message may contain sensitive security information intended only for the named recipient. If you received it in error,
            delete it and tell us at {'{{support_email}}'}. Do not forward.
          </p>
          <p>© 2026 Cognna. All rights reserved.</p>
        </footer>
      </article>
    </figure>
  )
}

/** Key/value list inside an email (label column + bold value). */
export function EmailFacts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[144px_1fr] border-b py-2.5 text-xs" style={{ borderColor: mail.line }}>
          <dt>{k}</dt>
          <dd className="font-medium" style={{ color: mail.ink }}>
            {v}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function EmailButton({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-12 items-center self-start rounded-md px-6 text-sm font-medium" style={{ background: mail.brand, color: mail.paper }}>
      {children}
    </span>
  )
}
