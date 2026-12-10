import { Link } from 'react-router-dom'
import { PlatformBackground } from '@/components/layout/PlatformBackground'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/mocks/auth'
import { asset } from '@/lib/asset'

/** Review page (prototype only): every Getting-started screen and how to reach each state. */
const flows: {
  title: string
  figma: string
  items: { label: string; to: string; how?: string }[]
}[] = [
  {
    title: 'Sign in',
    figma: '↳ Forget password [1], ↳ Getting start [4.x]',
    items: [
      { label: 'Sign in', to: '/sign-in', how: `${DEMO_EMAIL} / ${DEMO_PASSWORD} → Home` },
      {
        label: 'Error (wrong email or password)',
        to: '/sign-in',
        how: 'any other email or password',
      },
      { label: 'Loading', to: '/sign-in', how: 'shown for ~1 s after Login' },
      { label: 'Deleted user', to: '/sign-in', how: 'removed@cognna.com → same generic error' },
      {
        label: 'Deactivated account',
        to: '/sign-in',
        how: `deactivated@cognna.com / ${DEMO_PASSWORD}`,
      },
      { label: 'Password updated (after reset)', to: '/sign-in?updated=1' },
    ],
  },
  {
    title: 'Forgot password',
    figma: '↳ Forget password [2]–[9]',
    items: [
      { label: 'Forgot password · Empty / Filled', to: '/forgot-password' },
      { label: 'Invalid email', to: '/forgot-password', how: 'type “name@domain” → Send' },
      { label: 'Submitting', to: '/forgot-password', how: 'valid email → Send' },
      {
        label: 'Too many requests',
        to: '/forgot-password',
        how: 'limit@cognna.com, or the 4th request',
      },
      { label: 'Check your email', to: '/forgot-password/sent?email=name@domain.com' },
      {
        label: 'Check your email · Link resent',
        to: '/forgot-password/sent?email=name@domain.com',
        how: 'click Resend link',
      },
      { label: 'Reset password (link from email)', to: '/reset-password?token=demo' },
      {
        label: 'Reset password · Rules not met',
        to: '/reset-password?token=demo',
        how: 'weak password → Submit',
      },
      {
        label: 'Reset password · Same as current',
        to: '/reset-password?token=demo',
        how: `use ${DEMO_PASSWORD}`,
      },
      { label: 'Reset link inactive', to: '/reset-password?token=expired' },
    ],
  },
  {
    title: 'Activate account (invited user)',
    figma: '↳ Getting start [2]–[6]',
    items: [
      { label: 'Set password', to: '/activate?token=demo&email=user@email.com' },
      {
        label: 'Set password · Error',
        to: '/activate?token=demo&email=user@email.com',
        how: 'weak or mismatched → Activate',
      },
      { label: 'Password is saved', to: '/activate/done' },
      { label: 'Expired / used link', to: '/activate?token=expired' },
    ],
  },
]

export function GettingStartedIndex() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-page px-10 py-12">
      <PlatformBackground />
      <div className="relative z-10 mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex items-center gap-4">
          <img src={asset('brand/cognna-logo.svg')} alt="Cognna" width={131} height={31} />
          <div>
            <h1 className="text-2xl font-bold">Getting started · prototype</h1>
            <p className="text-sm text-fg-muted">
              Every screen and state, wired with dummy data. Links open in this tab.
            </p>
          </div>
        </header>
        <div className="grid grid-cols-3 gap-6">
          {flows.map((f) => (
            <section
              key={f.title}
              className="flex flex-col gap-3 rounded-2xl border border-line-brand bg-alpha-50 p-5"
            >
              <div>
                <h2 className="text-lg font-medium">{f.title}</h2>
                <p className="text-xs text-fg-muted">Figma: {f.figma}</p>
              </div>
              <ul className="flex flex-col gap-2.5 text-sm">
                {f.items.map((i) => (
                  <li key={i.label}>
                    <Link to={i.to} className="text-link hover:underline">
                      {i.label}
                    </Link>
                    {i.how && <p className="text-xs text-fg-muted">{i.how}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
