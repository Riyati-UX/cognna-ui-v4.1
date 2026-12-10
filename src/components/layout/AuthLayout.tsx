import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { PlatformBackground } from './PlatformBackground'
import { asset } from '@/lib/asset'

/**
 * Getting-started page shell (Dashboard UI v4 › ↳ Getting start 1:88 / ↳ Forget password 1:15474).
 * Platform Pages Background (locked) + centred Content column (480 px, 593 px for the
 * "Link is inactive" pages; logo → heading → body, gap 32) + Footer pinned 28 px from the bottom.
 */
export function AuthLayout({
  title,
  description,
  media,
  wide,
  children,
}: {
  title: string
  description?: ReactNode
  /** Icon tile between logo and heading (Check your email, Password is saved). */
  media?: ReactNode
  wide?: boolean
  children?: ReactNode
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-hidden bg-page px-6">
      <PlatformBackground />
      <main
        className={cn(
          'relative z-10 my-auto flex flex-col items-center gap-8 py-16',
          wide ? 'w-[593px]' : 'w-[480px]',
        )}
      >
        <Link to="/sign-in" aria-label="Cognna - go to sign in">
          <img src={asset('brand/cognna-logo.svg')} alt="" width={131} height={31} />
        </Link>
        {media}
        <header className="flex w-full flex-col gap-2 text-center">
          <h1 className="text-3xl font-bold">{title}</h1>
          {description && <p className="text-lg">{description}</p>}
        </header>
        {children}
      </main>
      <footer className="relative z-10 flex gap-2 pb-7 text-sm">
        <span className="text-fg-muted">© 2023 Cognna . AlL rights reserved.</span>
        <a href="#terms" className="hover:underline">
          Terms &amp; Conditions
        </a>
        <a href="#privacy" className="hover:underline">
          Privacy Policy
        </a>
      </footer>
    </div>
  )
}

/** Round 80 px icon tile (tone bg, 40 px icon) used on confirmation pages. */
export function AuthIconTile({ tone, children }: { tone: 'blue' | 'green'; children: ReactNode }) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid size-20 place-items-center rounded-full',
        tone === 'blue'
          ? 'bg-[var(--tone-blue-bg)] text-[var(--tone-blue-fg)]'
          : 'bg-[var(--tone-green-bg)] text-[var(--tone-green-fg)]',
      )}
    >
      {children}
    </div>
  )
}
