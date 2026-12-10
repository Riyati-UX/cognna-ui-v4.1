import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthButton, SupportLine } from '@/components/forms/AuthButton'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { TextField } from '@/components/forms/TextField'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { api } from '@/mocks/api'
import { AuthError } from '@/mocks/auth'

type Status = 'idle' | 'loading' | 'invalid' | 'deactivated'

/**
 * Figma: "[1]. Sign in — DS v4" (28:3889) + states: Error (22:8620), Loading (22:8638),
 * Deleted user (24:8256, same generic error), Deactivated account (24:8693, error banner),
 * Password updated (28:4660, success banner after a reset, ?updated=1).
 */
export function SignInPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [trusted, setTrusted] = useState(true)
  const [status, setStatus] = useState<Status>('idle')
  const updated = params.get('updated') === '1' && status === 'idle'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setStatus('loading')
    try {
      await api.auth.signIn(email, password)
      navigate('/')
    } catch (err) {
      setStatus(err instanceof AuthError && err.code === 'deactivated' ? 'deactivated' : 'invalid')
    }
  }

  const invalid = status === 'invalid'
  return (
    <AuthLayout title="Sign in" description="Enter your email and password to sign in">
      {updated && (
        <NotificationBanner tone="success" title="Password updated">
          Your password has been changed. Sign in with your new password.
        </NotificationBanner>
      )}
      {status === 'deactivated' && (
        <NotificationBanner tone="error" title="Your account has been deactivated">
          Your admin deactivated this account. Contact your organization admin to regain access.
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
            if (invalid) setStatus('idle')
          }}
          status={invalid ? 'error' : 'normal'}
        />
        <TextField
          label="Password"
          required
          type="password"
          autoComplete="current-password"
          placeholder="Input your password account"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (invalid) setStatus('idle')
          }}
          status={invalid ? 'error' : 'normal'}
          help={
            invalid ? 'Incorrect email or password. Try again or use Forgot Password.' : undefined
          }
        />
        <div className="flex w-full items-center gap-4">
          <div className="flex-1">
            <CheckboxField label="Trusted device" checked={trusted} onChange={setTrusted} />
          </div>
          <Link
            to="/forgot-password"
            className="flex-1 text-right text-sm font-medium text-link hover:underline"
          >
            Forgot Password
          </Link>
        </div>
        <AuthButton loading={status === 'loading'}>Login</AuthButton>
      </form>
      <SupportLine />
    </AuthLayout>
  )
}
