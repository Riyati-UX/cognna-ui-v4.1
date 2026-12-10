import { useState, type FormEvent } from 'react'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthButton, SupportLine } from '@/components/forms/AuthButton'
import { AuthIconTile, AuthLayout } from '@/components/layout/AuthLayout'
import { Icon } from '@/components/ui/Icon'
import { api } from '@/mocks/api'
import { isPasswordValid } from '@/mocks/auth'
import { LinkInactivePage } from './LinkInactivePage'
import { PasswordFields } from './PasswordFields'

/**
 * Opened from the activation email (/activate?token=…&email=…).
 * Figma: "[2]. Set Password" (12:3829), State=Error (22:8597) → "[3]. Password is saved" (13:995).
 * Inactive token → "[5]. Expired link" / "[6]. Used link" (18:2331, 18:2359).
 */
export function SetPasswordPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token')
  const email = params.get('email') || 'user@email.com'
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (!api.auth.isLinkActive(token)) return <LinkInactivePage kind="activation" />

  const valid = isPasswordValid(password, confirm)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setAttempted(true)
    if (!valid) return
    setSubmitting(true)
    await api.auth.setPassword(token)
    navigate('/activate/done')
  }

  return (
    <AuthLayout
      title="Welcome! Let’s secure your account"
      description={`Set a password for ${email} to activate your account and get started.`}
    >
      <form onSubmit={submit} noValidate className="flex w-full flex-col items-center gap-8">
        <PasswordFields
          password={password}
          confirm={confirm}
          onPassword={setPassword}
          onConfirm={setConfirm}
          attempted={attempted}
          labels={{
            password: 'Password',
            confirm: 'Confirm password',
            passwordPlaceholder: 'Input your password account',
            confirmPlaceholder: 'confirm your password account',
          }}
        />
        <AuthButton loading={submitting} disabled={attempted && !valid}>
          Activate account
        </AuthButton>
      </form>
    </AuthLayout>
  )
}

/** Figma: "[3]. Password is saved" (13:995). */
export function PasswordSavedPage() {
  const navigate = useNavigate()
  return (
    <AuthLayout
      title="Password is saved"
      description="Your password has been set. You can now log in"
      media={
        <AuthIconTile tone="green">
          <Icon icon={Tick02Icon} size={40} />
        </AuthIconTile>
      }
    >
      <AuthButton type="button" className="w-[372px]" onClick={() => navigate('/sign-in')}>
        Redirect to Login
      </AuthButton>
      <SupportLine action="Contact support" />
    </AuthLayout>
  )
}
