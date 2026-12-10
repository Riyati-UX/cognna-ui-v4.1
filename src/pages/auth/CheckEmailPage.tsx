import { useState } from 'react'
import { MailOpen01Icon } from '@hugeicons/core-free-icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthButton } from '@/components/forms/AuthButton'
import { AuthIconTile, AuthLayout } from '@/components/layout/AuthLayout'
import { Icon } from '@/components/ui/Icon'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { api } from '@/mocks/api'

/** Figma: "[4]. Check your email" (28:4315) + Link resent (29:1148). */
export function CheckEmailPage() {
  const navigate = useNavigate()
  const email = useSearchParams()[0].get('email') || 'name@domain.com'
  const [resend, setResend] = useState<'idle' | 'sending' | 'sent'>('idle')

  async function resendLink() {
    setResend('sending')
    await api.auth.resendReset(email)
    setResend('sent')
  }

  return (
    <AuthLayout
      title="Check your email"
      description={`We sent a password reset link to ${email}. Open it to set a new password.`}
      media={
        <AuthIconTile tone="blue">
          <Icon icon={MailOpen01Icon} size={40} />
        </AuthIconTile>
      }
    >
      {resend === 'sent' && (
        <NotificationBanner tone="success" title="Link sent again">
          We sent a new reset link to {email}. Older links no longer work.
        </NotificationBanner>
      )}
      <AuthButton type="button" onClick={() => navigate('/sign-in')}>
        Back to Sign in
      </AuthButton>
      <p className="text-center text-sm text-fg-muted">
        Didn’t receive the email?{' '}
        <button
          type="button"
          onClick={resendLink}
          disabled={resend === 'sending'}
          className="text-link hover:underline disabled:opacity-60"
        >
          {resend === 'sending' ? 'Sending…' : 'Resend link'}
        </button>
      </p>
    </AuthLayout>
  )
}
