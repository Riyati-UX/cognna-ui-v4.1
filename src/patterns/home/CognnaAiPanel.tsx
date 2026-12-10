import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  AiChipIcon,
  AlertCircleIcon,
  ArrowLeft01Icon,
  ArrowShrink02Icon,
  Attachment01Icon,
  BubbleChatAddIcon,
  Cancel01Icon,
  Copy01Icon,
  Message01Icon,
  RefreshIcon,
  Search01Icon,
  SentIcon,
  SparklesIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  Tick02Icon,
  WorkHistoryIcon,
} from '@hugeicons/core-free-icons'
import { Icon, type IconSvgElement } from '@/components/ui/Icon'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { prefersReducedMotion } from '@/lib/motion'
import { api } from '@/mocks/api'
import { aiSuggestions } from '@/mocks/data/home'
import { currentUser } from '@/mocks/session'
import { AiAvatar } from './AiAvatar'

/**
 * Figma: Cognna AI side panel on Home — [4] Typing, [4.1] Thinking, [4.2] Answer, [4.3] Error,
 * [4.4] History, [4.5] Welcome (221:12170 … 221:19098). Main Platform Layout Side panel = AI push:
 * 504 wide, the workspace shrinks beside it (no scrim). DS "AI Chat" (2838:2454) parts:
 * Header, Message, Composer.
 * Motion: panel slides in, messages rise in, "Thinking…" dots bounce, the answer streams word by word
 * with a caret, the avatar sweep speeds up while busy.
 */
type Msg =
  | { id: number; role: 'user'; text: string; time: string }
  | { id: number; role: 'ai'; text: string; time: string; status: 'thinking' | 'streaming' | 'done' | 'error'; shown: number; q: string }

const now = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
let seq = 0

export function CognnaAiPanel({
  ask,
  onClose,
}: {
  /** A question sent from the Ask AI bar; `n` changes on every send. */
  ask: { q: string; n: number } | null
  onClose: () => void
}) {
  const titleId = useId()
  const [view, setView] = useState<'chat' | 'history'>('chat')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [draft, setDraft] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const busy = msgs.some((m) => m.role === 'ai' && (m.status === 'thinking' || m.status === 'streaming'))
  const aborted = useRef(false)

  const run = useCallback((q: string, aiId: number) => {
    aborted.current = false
    api
      .askAi(q)
      .then((answer) => {
        if (aborted.current) return
        const words = answer.split(' ')
        const instant = prefersReducedMotion()
        setMsgs((ms) => ms.map((m) => (m.id === aiId && m.role === 'ai' ? { ...m, text: answer, status: instant ? 'done' : 'streaming', shown: instant ? words.length : 0, time: now() } : m)))
        if (instant) return
        let i = 0
        const tick = () => {
          if (aborted.current) return
          i += 2
          setMsgs((ms) => ms.map((m) => (m.id === aiId && m.role === 'ai' ? { ...m, shown: i, status: i >= words.length ? 'done' : 'streaming' } : m)))
          if (i < words.length) setTimeout(tick, 45)
        }
        setTimeout(tick, 45)
      })
      .catch((e: Error) => {
        setMsgs((ms) => ms.map((m) => (m.id === aiId && m.role === 'ai' ? { ...m, status: 'error', text: e.message, time: now() } : m)))
      })
  }, [])

  const send = useCallback(
    (text: string) => {
      const q = text.trim()
      if (!q) return
      const aiId = ++seq
      setView('chat')
      setMsgs((ms) => [
        ...ms,
        { id: ++seq, role: 'user', text: q, time: now() },
        { id: aiId, role: 'ai', text: '', time: now(), status: 'thinking', shown: 0, q },
      ])
      run(q, aiId)
    },
    [run],
  )

  // Questions from the Ask AI bar.
  const lastAsk = useRef(0)
  useEffect(() => {
    if (ask && ask.n !== lastAsk.current) {
      lastAsk.current = ask.n
      send(ask.q)
    }
  }, [ask, send])

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [msgs])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const stop = () => {
    aborted.current = true
    setMsgs((ms) => ms.map((m) => (m.role === 'ai' && m.status !== 'done' && m.status !== 'error' ? { ...m, status: 'done', shown: m.text ? m.shown : 0, text: m.text || 'Stopped.' } : m)))
  }

  const retry = (m: Extract<Msg, { role: 'ai' }>) => {
    setMsgs((ms) => ms.map((x) => (x.id === m.id ? { ...m, status: 'thinking', text: '', shown: 0 } : x)))
    run(m.q, m.id)
  }

  return (
    <aside
      aria-labelledby={titleId}
      className="animate-slide-in-right fixed top-[var(--layout-header-height)] right-0 bottom-0 z-30 flex w-[var(--layout-drawer-width)] flex-col border-l border-line bg-page"
    >
      {view === 'history' ? (
        <HistoryView titleId={titleId} onBack={() => setView('chat')} onClose={onClose} onNew={() => { setMsgs([]); setView('chat') }} />
      ) : (
        <>
          <header className="flex items-center gap-3 border-b border-line px-3 py-3">
            <AiAvatar size={28} busy={busy} />
            <div className="flex flex-1 flex-col">
              <h2 id={titleId} className="text-sm font-medium">
                Cognna AI
              </h2>
              <span className="flex items-center gap-1 text-2xs text-fg-muted">
                <span className={cn('size-1.5 rounded-full', busy ? 'animate-breathe bg-[var(--tone-blue-solid)]' : 'bg-success')} />
                {busy ? <span className="text-link">Thinking…</span> : 'Online · Gulf Retail'}
              </span>
            </div>
            <HeaderAction icon={BubbleChatAddIcon} label="New chat" onClick={() => setMsgs([])} />
            <HeaderAction icon={WorkHistoryIcon} label="Conversation history" onClick={() => setView('history')} />
            <HeaderAction icon={ArrowShrink02Icon} label="Collapse panel" onClick={onClose} />
            <HeaderAction icon={Cancel01Icon} label="Close Cognna AI" onClick={onClose} />
          </header>

          <div ref={list} className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4" aria-live="polite">
            {msgs.length === 0 ? (
              <Welcome onPick={send} />
            ) : (
              <>
                <p className="text-center text-xs text-fg-muted">Today</p>
                {msgs.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="animate-enter flex flex-col items-end gap-1">
                      <p className="max-w-[240px] rounded-lg bg-primary px-2.5 py-2 text-sm">{m.text}</p>
                      <span className="flex items-center gap-1 text-2xs text-fg-muted">
                        {m.time} · Sent <Icon icon={Tick02Icon} size={12} />
                      </span>
                    </div>
                  ) : (
                    <AiMessage key={m.id} m={m} onRetry={() => retry(m)} />
                  ),
                )}
              </>
            )}
          </div>

          <Composer value={draft} onChange={setDraft} busy={busy} onStop={stop} onSend={() => { send(draft); setDraft('') }} />
        </>
      )}
    </aside>
  )
}

function HeaderAction({ icon, label, onClick }: { icon: IconSvgElement; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-8 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg">
      <Icon icon={icon} size={20} />
    </button>
  )
}

function Welcome({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="animate-enter flex flex-col items-center gap-2 pt-2">
        <span className="relative grid size-16 place-items-center rounded-full border border-[var(--ai-border)] bg-[var(--ai-bg)] text-[var(--ai-fg)]">
          <span className="animate-breathe absolute inset-[-6px] rounded-full border border-[var(--ai-border)]" aria-hidden />
          <Icon icon={AiChipIcon} size={32} />
        </span>
        <p className="text-base font-bold">Hello, {currentUser.name.split(' ')[0]}</p>
        <p className="text-sm text-fg-muted">How can I help you today?</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-fg-muted uppercase">Suggested</p>
        {aiSuggestions.map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="group animate-enter stagger flex h-12 items-center gap-3 rounded-lg bg-[var(--surface-hover-wash)] px-4 text-left text-xs font-medium transition-colors hover:bg-selected"
            style={{ ['--i' as string]: i + 2 }}
          >
            <Icon icon={SparklesIcon} size={16} className="transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12" />
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

function AiMessage({ m, onRetry }: { m: Extract<Msg, { role: 'ai' }>; onRetry: () => void }) {
  const [copied, setCopied] = useState(false)
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  if (m.status === 'thinking')
    return (
      <div className="animate-enter flex w-fit items-center gap-2 rounded-lg bg-raised px-3 py-2 text-sm" role="status">
        <span className="flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 rounded-full bg-[var(--tone-blue-solid)]" style={{ animation: `dot-bounce 1s ${i * 0.15}s ease-in-out infinite` }} />
          ))}
        </span>
        Thinking…
      </div>
    )
  const words = m.text.split(' ')
  return (
    <div className="animate-enter flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <AiAvatar size={20} />
        <span className="text-sm font-medium">Cognna AI</span>
        <span className="text-2xs text-fg-muted">{m.time}</span>
      </div>
      {m.status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-error-border bg-error-bg p-2.5 text-sm text-error">
          <span className="flex gap-2">
            <Icon icon={AlertCircleIcon} size={16} className="mt-0.5 shrink-0" />
            {m.text}
          </span>
          <button type="button" onClick={onRetry} className="flex h-10 items-center gap-2 rounded-md border border-primary px-3 text-sm font-medium text-fg transition-colors hover:bg-control-hover">
            <Icon icon={RefreshIcon} size={20} />
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="rounded-lg bg-raised px-2.5 py-2 text-sm font-medium">
            {m.status === 'streaming' ? words.slice(0, m.shown).join(' ') : m.text}
            {m.status === 'streaming' && <span className="animate-blink ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-fg" aria-hidden />}
          </p>
          {m.status === 'done' && (
            <div className="animate-fade flex gap-1 text-fg-secondary">
              <MsgAction icon={copied ? Tick02Icon : Copy01Icon} label={copied ? 'Copied' : 'Copy'} onClick={() => { void navigator.clipboard?.writeText(m.text); setCopied(true); setTimeout(() => setCopied(false), 1500) }} />
              <MsgAction icon={RefreshIcon} label="Regenerate" onClick={onRetry} />
              <MsgAction icon={ThumbsUpIcon} label="Good answer" pressed={vote === 'up'} onClick={() => setVote((v) => (v === 'up' ? null : 'up'))} />
              <MsgAction icon={ThumbsDownIcon} label="Bad answer" pressed={vote === 'down'} onClick={() => setVote((v) => (v === 'down' ? null : 'down'))} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

function MsgAction({ icon, label, onClick, pressed }: { icon: IconSvgElement; label: string; onClick: () => void; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn('grid size-6 place-items-center rounded-sm transition-[color,transform] hover:text-fg active:scale-90', pressed && 'text-[var(--tone-blue-fg)]')}
    >
      <Icon icon={icon} size={16} />
    </button>
  )
}

function Composer({ value, onChange, onSend, onStop, busy }: { value: string; onChange: (v: string) => void; onSend: () => void; onStop: () => void; busy: boolean }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (busy) onStop()
        else onSend()
      }}
      className="flex flex-col gap-3 border-t border-line p-3"
    >
      <label className="flex flex-col rounded-md border border-line-strong bg-alpha-50 px-2.5 py-2 transition-colors focus-within:border-line-focus">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 2000))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              if (!busy) onSend()
            }
          }}
          rows={1}
          placeholder="Ask Cognna AI…"
          aria-label="Message Cognna AI"
          className="resize-none bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
        />
        <span className="self-end text-2xs text-fg-muted">{value.length}/2000</span>
      </label>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Attach file" className="grid size-6 place-items-center text-fg-muted hover:text-fg">
          <Icon icon={Attachment01Icon} size={16} />
        </button>
        <p className="flex-1 text-2xs text-fg-secondary">COGNNA AI can make mistakes, kindly check important details.</p>
        <button
          type="submit"
          aria-label={busy ? 'Stop generating' : 'Send'}
          disabled={!busy && !value.trim()}
          className={cn(
            'grid size-8 place-items-center rounded-md transition-colors',
            busy ? 'border border-primary text-fg hover:bg-control-hover' : 'bg-primary hover:bg-primary-hover disabled:bg-control disabled:text-fg-disabled',
          )}
        >
          {busy ? <span className="size-3 rounded-[2px] bg-fg" /> : <Icon icon={SentIcon} size={16} />}
        </button>
      </div>
    </form>
  )
}

function HistoryView({ titleId, onBack, onClose, onNew }: { titleId: string; onBack: () => void; onClose: () => void; onNew: () => void }) {
  const q = useMockQuery(api.getChatHistory)
  const [term, setTerm] = useState('')
  return (
    <>
      <header className="flex items-center gap-2 border-b border-line px-3 py-3">
        <HeaderAction icon={ArrowLeft01Icon} label="Back to chat" onClick={onBack} />
        <div className="flex flex-1 flex-col">
          <h2 id={titleId} className="text-sm font-medium">
            Conversation history
          </h2>
          <span className="text-2xs text-fg-muted">12 conversations · kept 30 days</span>
        </div>
        <HeaderAction icon={BubbleChatAddIcon} label="New chat" onClick={onNew} />
        <HeaderAction icon={Cancel01Icon} label="Close Cognna AI" onClick={onClose} />
      </header>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        <label className="flex h-8 items-center gap-2 rounded-md border border-line bg-alpha-50 px-2.5 text-fg-muted focus-within:border-line-focus">
          <Icon icon={Search01Icon} size={16} />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search chat history" aria-label="Search chat history" className="flex-1 bg-transparent text-xs text-fg outline-none placeholder:text-fg-muted" />
        </label>
        {q.status === 'loading' && <span className="skeleton h-40 w-full rounded-lg" />}
        {q.status === 'error' && (
          <p role="alert" className="text-sm text-error">
            Couldn’t load your history. <button type="button" className="underline" onClick={q.refetch}>Retry</button>
          </p>
        )}
        {q.status === 'success' && (
          <div className="animate-enter rounded-lg bg-[var(--surface-hover-wash)] p-2">
            {q.data.map((g) => {
              const items = g.items.filter((i) => `${i.title} ${i.preview}`.toLowerCase().includes(term.toLowerCase()))
              if (!items.length) return null
              return (
                <div key={g.group}>
                  <p className="px-2 pt-2 pb-1 text-2xs font-medium text-fg-secondary">{g.group}</p>
                  {items.map((i) => (
                    <button key={i.id} type="button" onClick={onBack} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-control-hover">
                      <Icon icon={Message01Icon} size={16} className="shrink-0" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-xs">{i.title}</span>
                        <span className="truncate text-2xs text-fg-muted">{i.preview}</span>
                      </span>
                      {'unread' in i && i.unread ? <span className="rounded-md bg-control-hover px-1.5 text-2xs">{i.unread}</span> : null}
                      <span className="text-2xs text-fg-muted">{i.time}</span>
                    </button>
                  ))}
                </div>
              )
            })}
            <button type="button" className="w-full py-2 text-center text-2xs font-medium text-link hover:underline">
              Load older conversations
            </button>
          </div>
        )}
      </div>
    </>
  )
}
