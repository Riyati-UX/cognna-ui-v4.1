import { useState } from 'react'
import { AiMagicIcon, ArrowDown01Icon, Copy01Icon, RefreshIcon, Share08Icon, ThumbsDownIcon, ThumbsUpIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { SidePanel } from '@/components/layout/SidePanel'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { TextAreaField } from '@/components/forms/Fields'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { CaseRecord } from '@/mocks/respond/cases'

function IconBtn({ icon, label, onClick, active }: { icon: typeof Copy01Icon; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn('grid size-8 place-items-center rounded-md text-fg-secondary transition-colors hover:bg-control-hover hover:text-fg', active && 'text-link')}
    >
      <Icon icon={icon} size={18} />
    </button>
  )
}

/** Feedback body of the AI summary: thumbs, text, copy / share / regenerate, Full summary. */
function SummaryBody({ c, text, onRegenerate, onFull, busy }: { c: CaseRecord; text: string | string[]; onRegenerate?: () => void; onFull?: () => void; busy?: boolean }) {
  const toast = useToast()
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [feedback, setFeedback] = useState(false)
  const paras = Array.isArray(text) ? text : [text]
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-page p-4">
      <div className="flex items-center gap-2">
        <span className="flex-1 text-xs text-fg-muted">Is this accurate and helpful?</span>
        <IconBtn
          icon={ThumbsUpIcon}
          label="Helpful"
          active={vote === 'up'}
          onClick={() => {
            setVote('up')
            toast({ tone: 'success', title: 'Thanks for your feedback!', body: 'It helps Cognna AI write better case summaries.' })
          }}
        />
        <IconBtn icon={ThumbsDownIcon} label="Not helpful" active={vote === 'down'} onClick={() => setFeedback(true)} />
      </div>
      <div className={cn('flex flex-col gap-3 text-sm leading-6', busy && 'opacity-50')}>
        {paras.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <IconBtn
          icon={Copy01Icon}
          label="Copy summary"
          onClick={() => {
            void navigator.clipboard?.writeText(paras.join('\n\n')).catch(() => undefined)
            toast({ tone: 'success', title: 'Summary copied', body: `The ${c.id} summary is on your clipboard.` })
          }}
        />
        <IconBtn
          icon={Share08Icon}
          label="Share summary"
          onClick={() => {
            void navigator.clipboard?.writeText(`${window.location.origin}/respond/cases/${c.id}`).catch(() => undefined)
            toast({ tone: 'success', title: 'Link copied', body: `Anyone with access to ${c.org} can open ${c.id}.` })
          }}
        />
        {onRegenerate && <IconBtn icon={RefreshIcon} label="Regenerate summary" onClick={onRegenerate} />}
        {onFull && (
          <Button variant="secondary" className="ml-auto border-line-focus" leftIcon={<Icon icon={AiMagicIcon} size={18} />} onClick={onFull}>
            Full summary
          </Button>
        )}
      </div>
      {feedback && (
        <FeedbackModal
          onClose={() => setFeedback(false)}
          onSent={() => {
            setVote('down')
            setFeedback(false)
          }}
        />
      )}
    </div>
  )
}

/**
 * Figma: "Respond / Case summary card" — Executive Summary accordion on the drawer and the case page.
 * Not generated → Summarize; generating → skeleton lines; ready → feedback, actions, Full summary [7].
 */
export function ExecutiveSummary({ c, onChange }: { c: CaseRecord; onChange: (c: CaseRecord) => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(true)
  const [busy, setBusy] = useState(false)
  const [full, setFull] = useState(() => new URLSearchParams(window.location.search).get('panel') === 'summary')
  const generate = () => {
    setBusy(true)
    api.cases
      .summarize(c.id)
      .then((u) => {
        onChange(u)
        toast({ tone: 'success', title: 'Summary generated', body: 'Review the AI summary before you share it.' })
      })
      .catch(() => toast({ tone: 'error', title: 'Couldn’t generate the summary', body: 'Cognna AI didn’t respond. Try again in a moment.', action: { label: 'Try again', onClick: generate } }))
      .finally(() => setBusy(false))
  }
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-alpha-50">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 border-b border-line px-4 py-4 text-left">
        <span className="flex-1 text-sm font-medium">Executive Summary</span>
        <Icon icon={ArrowDown01Icon} size={18} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="p-4">
          {busy ? (
            <div className="flex flex-col gap-3 rounded-xl bg-page p-5" aria-busy aria-label="Generating summary">
              <span className="text-xs text-[var(--ai-fg)]">Cognna AI is writing the summary…</span>
              {[92, 100, 84, 60].map((w) => (
                <span key={w} className="skeleton h-3 rounded-sm" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : c.summary ? (
            <SummaryBody c={c} text={c.summary} onRegenerate={generate} onFull={() => setFull(true)} />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-page px-4 py-6 text-center">
              <p className="text-sm text-fg-secondary">AI summary will appear here once it’s generated.</p>
              <Button leftIcon={<Icon icon={AiMagicIcon} size={18} />} onClick={generate}>
                Summarize
              </Button>
            </div>
          )}
        </div>
      )}
      {full && <FullSummaryPanel c={c} onClose={() => setFull(false)} />}
    </section>
  )
}

/** Figma: "Full Summary" side panel [7] (368:31947). */
export function FullSummaryPanel({ c, onClose }: { c: CaseRecord; onClose: () => void }) {
  const q = useMockQuery(api.cases.fullSummary)
  return (
    <SidePanel title={c.id} subtitle="Full Summary" onClose={onClose}>
      {q.status === 'loading' && (
        <div className="flex flex-col gap-3 p-4">
          {[100, 90, 96, 70].map((w) => (
            <span key={w} className="skeleton h-3 rounded-sm" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}
      {q.status === 'error' && (
        <div className="flex flex-col items-start gap-3 p-4 text-sm text-fg-secondary">
          {q.error.message}
          <Button variant="secondary" onClick={q.refetch}>
            Try again
          </Button>
        </div>
      )}
      {q.status === 'success' && <SummaryBody c={c} text={[...(c.summary ? [c.summary] : []), ...q.data]} />}
    </SidePanel>
  )
}

const reasons = ['Case context was incomplete', 'Incorrect conclusions or assumptions', 'Didn’t help with case decision-making']

/** Figma: "Modal · Feedback" [7.1] → toast "Thanks for your feedback!" [7.2]. */
export function FeedbackModal({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const toast = useToast()
  const [picked, setPicked] = useState<string[]>([])
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const submit = () => {
    if (!picked.length && !details.trim()) return setErr(true)
    setBusy(true)
    api.cases
      .feedback()
      .then(() => {
        toast({ tone: 'success', title: 'Thanks for your feedback!', body: 'It helps Cognna AI write better case summaries.' })
        onSent()
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t send your feedback', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <Modal
      title="Feedback"
      width={400}
      onClose={onClose}
      busy={busy}
      footer={
        <Button size="lg" className="w-full" loading={busy} onClick={submit}>
          Submit
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">What went wrong?</legend>
          {reasons.map((r) => (
            <CheckboxField key={r} checked={picked.includes(r)} onChange={(on: boolean) => (setErr(false), setPicked((v) => (on ? [...v, r] : v.filter((x) => x !== r))))} label={r} />
          ))}
        </fieldset>
        <TextAreaField
          label="Additional Details (Optional)"
          placeholder="Briefly explain what was incorrect or missing"
          value={details}
          onChange={(e) => (setErr(false), setDetails(e.target.value))}
          error={err ? 'Pick a reason or add a few words.' : undefined}
        />
      </div>
    </Modal>
  )
}
