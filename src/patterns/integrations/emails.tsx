import type { ReactNode } from 'react'
import {
  Alert02Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  MoreHorizontalIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { EmailButton, EmailFacts, EmailFrame, mail } from '@/patterns/api/emails/EmailFrame'

/**
 * Figma: "Integration email" [9.1]–[9.6] (137:12758 initial · 137:12838 healthy · 137:12896 warning ·
 * degraded · disconnected · recovered, up to 137:13122) and in-app notifications (137:13180).
 * Emails are light surfaces — primitive tokens only, via the shared EmailFrame (patterns/api/emails).
 */
type Kind = 'initial' | 'healthy' | 'warning' | 'degraded' | 'disconnected' | 'recovered'

/** Light callout: tone solid mixed into white (no light tone tokens exist yet — see report). */
export function EmailCallout({
  tone,
  icon,
  children,
}: {
  tone: 'yellow' | 'red' | 'green' | 'blue'
  icon: IconSvgElement
  children: ReactNode
}) {
  const solid = `var(--tone-${tone}-solid)`
  return (
    <div
      className="flex gap-3 rounded-md border-l-4 px-5 py-4 text-sm leading-6"
      style={{
        borderColor: solid,
        background: `color-mix(in srgb, ${solid} 10%, var(--cognna-base-white))`,
        color: mail.body,
      }}
    >
      <span className="mt-0.5 shrink-0" style={{ color: solid }}>
        <Icon icon={icon} size={20} />
      </span>
      <p>{children}</p>
    </div>
  )
}

const emails: Record<
  Kind,
  {
    subject: string
    status: string
    failedAt: string
    last: string
    tone: 'yellow' | 'red' | 'green' | 'blue'
    icon: IconSvgElement
    text: string
    cta?: string
  }
> = {
  initial: {
    subject: 'Integration AWS WAF Logs is initializing',
    status: 'Initializing',
    failedAt: '—',
    last: 'Never Received',
    tone: 'blue',
    icon: InformationCircleIcon,
    text: 'We’re running the initial validation for this integration. Logs usually start arriving within 30 minutes. We’ll email you when it’s healthy or if it needs attention.',
  },
  healthy: {
    subject: 'Integration AWS WAF Logs is healthy',
    status: 'Healthy',
    failedAt: '—',
    last: '2026-12-11 08:24:10 UTC',
    tone: 'green',
    icon: CheckmarkCircle02Icon,
    text: 'Initial validation passed and logs are flowing normally. No action is needed.',
  },
  warning: {
    subject: 'Action required: integration AWS WAF Logs needs attention',
    status: 'Warning',
    failedAt: 'Never Received',
    last: '2026-12-11 08:24:10 UTC',
    tone: 'yellow',
    icon: Alert02Icon,
    text: 'Integration failed to receive logs after multiple initial validation attempts. The integration may not be properly configured or may have permission issues. Action Required: Please review the integration configuration and resolve the issues.',
    cta: 'Check Integration',
  },
  degraded: {
    subject: 'Integration AWS WAF Logs is degraded',
    status: 'Degraded',
    failedAt: '2026-12-11 06:10:00 UTC',
    last: '2026-12-11 05:58:42 UTC',
    tone: 'yellow',
    icon: Alert02Icon,
    text: 'Logs are arriving slower than expected or with gaps. Detections for this source may be delayed until the flow recovers. Review the integration and source quotas.',
    cta: 'Check Integration',
  },
  disconnected: {
    subject: 'Action required: integration AWS WAF Logs is disconnected',
    status: 'Unhealthy',
    failedAt: '2026-12-11 02:00:00 UTC',
    last: '2026-12-10 23:47:05 UTC',
    tone: 'red',
    icon: Alert02Icon,
    text: 'No logs have been received for more than 2 hours. Detections for this source are paused. Check the credentials and permissions, then reconnect the integration.',
    cta: 'Check Integration',
  },
  recovered: {
    subject: 'Integration AWS WAF Logs has recovered',
    status: 'Healthy',
    failedAt: '2026-12-11 02:00:00 UTC',
    last: '2026-12-11 09:12:33 UTC',
    tone: 'green',
    icon: CheckmarkCircle02Icon,
    text: 'Logs are flowing normally again. Events received during the outage are being back-filled and analysed.',
  },
}

export function IntegrationEmail({ kind }: { kind: Kind }) {
  const e = emails[kind]
  return (
    <EmailFrame
      subject={e.subject}
      to="Administrators of Northwind Security"
      footerNote="You received this email because you manage integrations for Northwind Security."
    >
      <p className="text-lg leading-7" style={{ color: mail.ink }}>
        Attention Ahmed Sami, we hope this message finds you well. We’re reaching out to inform you
        of an update regarding one of your integrations.
      </p>
      <EmailFacts
        rows={[
          ['Integration', 'AWS WAF Logs · Apache APISIX-01'],
          ['Failed At', e.failedAt],
          ['Last Log Received', e.last],
          ['Status', e.status],
        ]}
      />
      <EmailCallout tone={e.tone} icon={e.icon}>
        {e.text}
      </EmailCallout>
      {e.cta && <EmailButton>{e.cta}</EmailButton>}
      <p className="text-xs leading-5">
        If you wish to opt out of receiving email alerts for similar incidents in the future, you
        can do so by configuring your Notifications Preferences.
      </p>
    </EmailFrame>
  )
}

const inApp = [
  {
    title: 'Integration is Initializing',
    body: 'Your integration AWS WAF Logs is initializing — initial validation in progress',
  },
  { title: 'Integration is Ready', body: 'Your integration AWS WAF Logs is Ready now.' },
  {
    title: 'Integration needs attention',
    body: 'Your integration AWS WAF Logs needs attention - Initial Log Validation Failed',
    cta: true,
  },
  {
    title: 'Integration is Healthy',
    body: 'Your integration AWS WAF Logs is now healthy – logs are flowing normally.',
  },
  {
    title: 'Integration is Degraded',
    body: 'Your integration AWS WAF Logs degraded – logs not flowing as expected.',
    cta: true,
  },
  {
    title: 'Integration is Unhealthy',
    body: 'Your integration AWS WAF Logs Unhealthy – no logs received. Please check configuration.',
    cta: true,
  },
]

/** In-app notifications (137:13180) — dark, as they appear in the notifications panel. */
export function IntegrationInAppNotifications() {
  return (
    <ul
      className="w-[440px] shrink-0 self-start overflow-hidden rounded-xl border border-line-brand bg-raised"
      aria-label="Integration in-app notifications"
    >
      {inApp.map((n) => (
        <li
          key={n.title}
          className="flex flex-col gap-3 border-b border-line px-4 py-4 last:border-b-0"
        >
          <div className="flex items-start gap-3">
            <div className="flex flex-1 flex-col gap-1">
              <p className="text-sm font-bold">{n.title}</p>
              <p className="text-sm text-fg-secondary">{n.body}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="flex items-center gap-2 text-xs text-fg-muted">
                15h <Icon icon={MoreHorizontalIcon} size={16} />
              </span>
              <span className="size-2 rounded-full bg-primary" aria-label="Unread" />
            </div>
          </div>
          {n.cta && (
            <Button size="md" className="self-start">
              Check Integration
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** /settings/integrations/emails */
export function IntegrationEmails() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Integration health notifications</h1>
        <p className="text-sm text-fg-muted">
          Status emails (initial, healthy, warning, degraded, disconnected, recovered) and the
          matching in-app notifications.
        </p>
      </div>
      <div className="flex flex-wrap items-start gap-8">
        <IntegrationInAppNotifications />
        {(Object.keys(emails) as Kind[]).map((k) => (
          <IntegrationEmail key={k} kind={k} />
        ))}
      </div>
    </div>
  )
}
