import { useState } from 'react'
import { CognnaAiPanel } from '@/patterns/home/CognnaAiPanel'
import { AiAvatar } from '@/patterns/home/AiAvatar'

/**
 * Figma: "Cognna AI / Launcher" (Dashboard 227:19790) — 56 px AI avatar fixed bottom-right with an
 * unread badge and a nudge pill ("3 new insights on CASE-2041"). Opens the floating chat; the chat
 * can be minimised to a bar or docked as the AI side panel (the workspace then makes room).
 */
export function AiLauncher({ onDockedChange }: { onDockedChange?: (docked: boolean) => void }) {
  const [mode, setMode] = useState<'closed' | 'floating' | 'docked'>('closed')
  const [seen, setSeen] = useState(false)
  const [ask, setAsk] = useState<{ q: string; n: number } | null>(null)
  const unread = seen ? 0 : 3

  const set = (m: typeof mode) => {
    setMode(m)
    onDockedChange?.(m === 'docked')
  }

  if (mode !== 'closed')
    return (
      <CognnaAiPanel
        variant={mode === 'docked' ? 'docked' : 'floating'}
        ask={ask}
        onClose={() => set('closed')}
        onDock={() => set('docked')}
      />
    )

  return (
    <div className="fixed right-6 bottom-6 z-40 flex items-center gap-3">
      {unread > 0 && (
        <button
          type="button"
          onClick={() => {
            setSeen(true)
            setAsk({ q: 'What are the new insights on CASE-2041?', n: Date.now() })
            set('floating')
          }}
          className="animate-enter rounded-lg border border-line-brand bg-raised px-3 py-2 text-sm shadow-overlay transition-colors hover:bg-control-hover"
          style={{ animationDelay: '900ms' }}
        >
          3 new insights on CASE-2041
        </button>
      )}
      <button
        type="button"
        aria-label={unread ? `Open Cognna AI, ${unread} new insights` : 'Open Cognna AI'}
        onClick={() => {
          setSeen(true)
          set('floating')
        }}
        className="relative rounded-full shadow-overlay ring-2 ring-[var(--ai-border)] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-line-focus"
      >
        <AiAvatar size={56} />
        {unread > 0 && (
          <span className="animate-pop absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-[var(--tone-red-solid)] text-2xs font-medium text-fg">
            {unread}
          </span>
        )}
      </button>
    </div>
  )
}
