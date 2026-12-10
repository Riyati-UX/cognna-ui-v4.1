import { FieldHelp } from '@/components/forms/FieldHelp'
import { TextField } from '@/components/forms/TextField'
import { passwordRules } from '@/mocks/auth'

/**
 * New password + rules + confirm, shared by Set Password (activation) and Reset password.
 * Rules start Normal (muted hint), then turn Success / Error as the user types.
 */
export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
  attempted,
  passwordError,
  labels,
}: {
  password: string
  confirm: string
  onPassword: (v: string) => void
  onConfirm: (v: string) => void
  /** Submit was pressed: show the mismatch / rules errors. */
  attempted: boolean
  /** Server error on the new password (e.g. same as current). */
  passwordError?: string
  labels: {
    password: string
    confirm: string
    passwordPlaceholder?: string
    confirmPlaceholder?: string
  }
}) {
  const results = passwordRules.map((r) => ({ ...r, ok: r.test(password) }))
  const rulesMet = results.every((r) => r.ok)
  const mismatch = attempted && confirm !== password
  const pwStatus = passwordError || (attempted && !rulesMet) ? 'error' : 'normal'

  return (
    <div className="flex w-full flex-col gap-6">
      <TextField
        label={labels.password}
        required
        type="password"
        autoComplete="new-password"
        placeholder={labels.passwordPlaceholder}
        value={password}
        onChange={(e) => onPassword(e.target.value)}
        status={pwStatus}
        help={passwordError}
        below={
          <ul aria-label="Password requirements" className="grid grid-cols-2 gap-x-1 gap-y-3 pt-1">
            {results.map((r) => (
              <li key={r.id}>
                <FieldHelp status={password === '' ? 'normal' : r.ok ? 'success' : 'error'}>
                  {r.label}
                  <span className="sr-only">
                    {password === '' ? '' : r.ok ? ' (met)' : ' (not met)'}
                  </span>
                </FieldHelp>
              </li>
            ))}
          </ul>
        }
      />
      <TextField
        label={labels.confirm}
        required
        type="password"
        autoComplete="new-password"
        placeholder={labels.confirmPlaceholder}
        value={confirm}
        onChange={(e) => onConfirm(e.target.value)}
        status={mismatch ? 'error' : 'normal'}
        help={mismatch ? 'Passwords don’t match.' : undefined}
      />
    </div>
  )
}
