/**
 * Fake auth service for the Getting-started flows. Re-exported through api.ts (`api.auth`).
 *
 * Demo accounts (any other email/password → "Incorrect email or password"):
 *   ahmed.s@cognna.com      / Cognna@2026   → signs in
 *   deactivated@cognna.com  / Cognna@2026   → "Your account has been deactivated" banner
 *   removed@cognna.com      / anything      → generic error (deleted users get no hint)
 * Reset / activation link tokens: "expired" or "used" → Link is inactive; anything else is valid.
 * Forgot password: the 4th request in a session (or limit@cognna.com) → Too many requests.
 */
export const DEMO_PASSWORD = 'Cognna@2026'
export const DEMO_EMAIL = 'ahmed.s@cognna.com'

export type AuthErrorCode =
  'invalid' | 'deactivated' | 'rate-limited' | 'same-password' | 'link-inactive'

export class AuthError extends Error {
  code: AuthErrorCode
  constructor(code: AuthErrorCode) {
    super(code)
    this.code = code
  }
}

const wait = (ms = 1200) => new Promise((r) => setTimeout(r, ms))
let resetRequests = 0

export const auth = {
  async signIn(email: string, password: string) {
    await wait()
    const e = email.trim().toLowerCase()
    if (e === 'deactivated@cognna.com' && password === DEMO_PASSWORD)
      throw new AuthError('deactivated')
    if (e !== DEMO_EMAIL || password !== DEMO_PASSWORD) throw new AuthError('invalid')
    return { name: 'Ahmed S.' }
  },

  async requestReset(email: string) {
    await wait()
    resetRequests += 1
    if (resetRequests > 3 || email.trim().toLowerCase() === 'limit@cognna.com')
      throw new AuthError('rate-limited')
    return { email }
  },

  async resendReset(email: string) {
    await wait(800)
    return { email }
  },

  isLinkActive(token: string | null) {
    return !!token && token !== 'expired' && token !== 'used'
  },

  /** Reset password (forgot flow) — rejects re-using the current password. */
  async resetPassword(token: string | null, password: string) {
    await wait()
    if (!auth.isLinkActive(token)) throw new AuthError('link-inactive')
    if (password === DEMO_PASSWORD) throw new AuthError('same-password')
  },

  /** Set password (activation flow). */
  async setPassword(token: string | null) {
    await wait()
    if (!auth.isLinkActive(token)) throw new AuthError('link-inactive')
  },
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

export const passwordRules = [
  { id: 'len', label: '8 characters', test: (p: string) => p.length >= 8 },
  { id: 'num', label: 'Number (0-9)', test: (p: string) => /\d/.test(p) },
  { id: 'upper', label: 'Uppercase letter (A-Z)', test: (p: string) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Lowercase letter (a-z)', test: (p: string) => /[a-z]/.test(p) },
]

export const isPasswordValid = (p: string, c: string) =>
  passwordRules.every((r) => r.test(p)) && p === c
