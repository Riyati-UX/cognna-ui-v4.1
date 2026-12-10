import { useNavigate } from 'react-router-dom'
import { AuthButton, SupportLine } from '@/components/forms/AuthButton'
import { AuthLayout } from '@/components/layout/AuthLayout'

const copy = {
  reset: {
    body: 'This password reset link has expired or has already been used. Request a new link to reset your password.',
    cta: 'Request a new link',
    to: '/forgot-password',
  },
  activation: {
    body: 'This activation link has expired or has already been used, please request a new activation link from your organization admin to continue setting up your account.',
    cta: 'Back to Login',
    to: '/sign-in',
  },
}

/** Figma: "[9]. Reset link inactive" (28:4836) · "[5]/[6]. Expired / Used link" (18:2331, 18:2359). */
export function LinkInactivePage({ kind }: { kind: 'reset' | 'activation' }) {
  const navigate = useNavigate()
  const c = copy[kind]
  return (
    <AuthLayout wide title="Link is inactive!" description={c.body}>
      <AuthButton type="button" className="w-[372px]" onClick={() => navigate(c.to)}>
        {c.cta}
      </AuthButton>
      <SupportLine />
    </AuthLayout>
  )
}
