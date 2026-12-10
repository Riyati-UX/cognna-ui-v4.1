import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthButton } from '@/components/forms/AuthButton'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { api } from '@/mocks/api'
import { AuthError, isPasswordValid } from '@/mocks/auth'
import { LinkInactivePage } from './LinkInactivePage'
import { PasswordFields } from './PasswordFields'

/**
 * Opened from the reset email (/reset-password?token=…).
 * Figma: "[6]. Reset password · Empty" (28:4349), Filled (28:4488), Rules not met (29:1204),
 * Same as current (29:1386), Submitting (29:1553) → Sign in · Password updated (28:4660).
 * Inactive token → "[9]. Reset link inactive" (28:4836).
 */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const token = useSearchParams()[0].get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [samePassword, setSamePassword] = useState(false)

  if (!api.auth.isLinkActive(token)) return <LinkInactivePage kind="reset" />

  const valid = isPasswordValid(password, confirm)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setAttempted(true)
    if (!valid) return
    setSubmitting(true)
    try {
      await api.auth.resetPassword(token, password)
      navigate('/sign-in?updated=1')
    } catch (err) {
      if (err instanceof AuthError && err.code === 'same-password') setSamePassword(true)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your email address and we’ll send you a rest password link."
    >
      <form onSubmit={submit} noValidate className="flex w-full flex-col items-center gap-8">
        <PasswordFields
          password={password}
          confirm={confirm}
          onPassword={(v) => {
            setPassword(v)
            setSamePassword(false)
          }}
          onConfirm={setConfirm}
          attempted={attempted}
          passwordError={samePassword ? 'Use a password you haven’t used before.' : undefined}
          labels={{
            password: 'New Password',
            confirm: 'Confirm Password',
            passwordPlaceholder: 'Input your new password',
            confirmPlaceholder: 'Confirm your new password',
          }}
        />
        <AuthButton loading={submitting} disabled={(attempted && !valid) || samePassword}>
          Submit
        </AuthButton>
      </form>
    </AuthLayout>
  )
}
