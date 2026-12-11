import { useState } from 'react'
import { SentIcon, StopIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { AiAvatar } from '@/patterns/home/AiAvatar'

/**
 * Figma: AI Custom Dashboards › "AI prompt bar" (232:16220) — AI avatar, prompt input and send
 * button in a glass pill, with three suggestion chips under it. Disabled at the dashboard limit
 * (placeholder explains why). While Cognna AI builds, the send button becomes Stop.
 */
export function AiPromptBar({
  suggestions,
  onSubmit,
  onStop,
  busy,
  disabled,
  disabledReason,
}: {
  suggestions: string[]
  onSubmit: (prompt: string) => void
  onStop: () => void
  busy: boolean
  disabled?: boolean
  disabledReason?: string
}) {
  const [value, setValue] = useState('')
  const send = (v = value) => {
    if (!v.trim() || busy || disabled) return
    onSubmit(v.trim())
    setValue(v)
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (busy) onStop()
          else send()
        }}
        className={cn(
          'flex h-16 w-[900px] max-w-full items-center gap-3 rounded-full border border-[var(--ai-border)] bg-alpha-50 py-2 pr-3 pl-2 shadow-overlay backdrop-blur-[6px] transition-colors focus-within:border-[var(--ai-solid)]',
          disabled && 'opacity-60',
        )}
      >
        <AiAvatar size={48} busy={busy} />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value.slice(0, 300))}
          disabled={disabled || busy}
          placeholder={
            disabled
              ? (disabledReason ?? '')
              : busy
                ? 'Cognna AI is building your dashboard…'
                : 'Describe the dashboard you want… e.g. Show failed logins by country in the last 24 h'
          }
          aria-label="Describe the dashboard you want"
          className="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-secondary disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={disabled || (!busy && !value.trim())}
          aria-label={busy ? 'Stop building' : 'Build dashboard'}
          className="grid size-10 shrink-0 place-items-center rounded-md border border-primary transition-colors hover:bg-control-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon icon={busy ? StopIcon : SentIcon} size={20} />
        </button>
      </form>
      <div className="flex gap-2">
        {suggestions.map((s, i) => (
          <button
            key={s}
            type="button"
            disabled={disabled || busy}
            onClick={() => {
              setValue(s)
              send(s)
            }}
            className="animate-enter stagger h-10 rounded-md border border-line-overlay bg-control px-4 text-sm transition-colors hover:bg-secondary-hover disabled:cursor-not-allowed disabled:opacity-50"
            style={{ ['--i' as string]: i + 1 }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
