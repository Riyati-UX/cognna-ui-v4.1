import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthButton } from '@/components/forms/AuthButton'
import { TextField } from '@/components/forms/TextField'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { api } from '@/mocks/api'
import { AuthError, isEmail } from '@/mocks/auth'

type Status = 'idle' | 'invalid' | 'submitting' | 'rate-limited'

/**
 * Figma: "[2]. Forgot password · Empty" (28:4161), Filled (28:4227),
 * Invalid email (29:826), Submitting (29:949), Too many requests (29:1037).
 */
export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!isEmail(email)) return setStatus('invalid')
    setStatus('submitting')
    try {
      await api.auth.requestReset(email)
      navigate(`/forgot-password/sent?email=${encodeURIComponent(email.trim())}`)
    } catch (err) {
      setStatus(err instanceof AuthError && err.code === 'rate-limited' ? 'rate-limited' : 'idle')
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your email address and we’ll send you a rest password link."
    >
      {status === 'rate-limited' && (
        <NotificationBanner tone="error" title="Too many requests">
          You’ve asked for several reset links. Wait 15 minutes, then try again.
        </NotificationBanner>
      )}
      <form onSubmit={submit} noValidate className="flex w-full flex-col items-center gap-8">
        <TextField
          label="Email"
          required
          type="email"
          autoComplete="email"
          placeholder="Input your registered email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (status === 'invalid') setStatus('idle')
          }}
          status={status === 'invalid' ? 'error' : status === 'submitting' ? 'success' : 'normal'}
          help={
            status === 'invalid' ? 'Enter a valid email address, e.g. name@company.com.' : undefined
          }
        />
        <AuthButton loading={status === 'submitting'} disabled={status === 'rate-limited'}>
          Send
        </AuthButton>
      </form>
      <AuthButton type="button" variant="link" onClick={() => navigate('/sign-in')}>
        Back to Sign in
      </AuthButton>
    </AuthLayout>
  )
}
