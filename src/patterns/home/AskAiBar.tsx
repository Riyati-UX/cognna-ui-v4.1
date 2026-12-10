import { useState } from 'react'
import { SentIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { AiAvatar } from './AiAvatar'

/**
 * Figma: "Ask AI bar" (217:25834) — 720 × 64 pill, 1 px digital-blue border, tone/Surface/Diamond
 * fill, AI avatar, prompt, Send (outline primary). Submitting opens the Cognna AI side panel
 * with the question; clicking the avatar opens the panel on its Welcome screen.
 */
export function AskAiBar({
  placeholder,
  onAsk,
  onOpen,
}: {
  placeholder: string
  onAsk: (q: string) => void
  onOpen: () => void
}) {
  const [q, setQ] = useState('')
  const submit = () => {
    const v = q.trim()
    if (!v) return onOpen()
    onAsk(v)
    setQ('')
  }
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className={cn(
        'group animate-enter relative flex h-16 w-[720px] max-w-full shrink-0 items-center gap-3 rounded-full border border-primary p-2.5',
        'transition-[box-shadow,border-color] duration-300 focus-within:border-[var(--tone-blue-solid)] focus-within:shadow-[0_0_0_4px_var(--ai-bg),0_0_32px_var(--ai-border)] hover:shadow-[0_0_24px_var(--ai-border)]',
      )}
      style={{ backgroundImage: 'var(--surface-diamond-bar)', backgroundSize: '100% 100%' }}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Cognna AI"
        className="relative grid size-11 place-items-center rounded-full transition-transform hover:scale-105"
      >
        <span className="absolute size-14 rounded-full border border-[var(--ai-border)] bg-raised" aria-hidden />
        <AiAvatar size={48} className="relative" />
      </button>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Ask Cognna AI"
        maxLength={2000}
        className="min-w-0 flex-1 bg-transparent text-base font-medium text-fg outline-none placeholder:text-fg-muted"
      />
      <button
        type="submit"
        aria-label="Send to Cognna AI"
        className="grid size-10 place-items-center rounded-md border border-primary text-fg transition-[background-color,transform] hover:bg-primary active:scale-95"
      >
        <Icon icon={SentIcon} size={20} className="transition-transform duration-300 group-focus-within:translate-x-px group-focus-within:-translate-y-px" />
      </button>
    </form>
  )
}
