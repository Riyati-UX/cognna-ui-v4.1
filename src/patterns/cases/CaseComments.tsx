import { useCallback, useMemo, useRef, useState } from 'react'
import { Alert02Icon, Attachment01Icon, Cancel01Icon, InboxIcon, MoreHorizontalIcon, SortingIcon, ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { CaseComment, CaseFile } from '@/mocks/respond/cases'
import { Avatar, OptionRow } from './caseMeta'
import { FloatingMenu } from './FloatingMenu'
import { DownloadModal, FileRow, ImageViewer } from './CaseFiles'

const stamp = (iso: string) => {
  if (!iso.includes('T')) return iso
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} | ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`
}

/** Renders "@Name" mentions in link colour. */
function Mentions({ text }: { text: string }) {
  const parts = text.split(/(@[A-Z][a-z]+(?: [A-Z][a-z-]+)?)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('@') ? (
          <span key={i} className="text-link">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  )
}

/** Composer: "Type a message… Use @ to mention an analyst", attach files, Comment. */
function Composer({ caseId, onAdded }: { caseId: string; onAdded: () => void }) {
  const toast = useToast()
  const people = useMockQuery(api.cases.analysts)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  const mention = /@(\w*)$/.exec(text)?.[1]
  const suggestions = mention !== undefined ? (people.data ?? []).filter((p) => p.name.toLowerCase().startsWith(mention.toLowerCase())).slice(0, 5) : []
  const send = () => {
    if (!text.trim()) return
    setBusy(true)
    api.cases
      .addComment(caseId, text.trim(), files)
      .then(() => {
        setText('')
        setFiles([])
        toast({ tone: 'success', title: 'Comment added', body: `Your comment was posted on ${caseId}.` })
        onAdded()
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t post your comment', body: e.message }))
      .finally(() => setBusy(false))
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <textarea
          ref={ta}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && send()}
          placeholder="Type a message... Use @ to mention an analyst"
          aria-label="New comment"
          rows={2}
          maxLength={1000}
          className="w-full resize-none rounded-[var(--input-radius)] border border-line-control bg-alpha-50 px-3 py-3 text-sm outline-none placeholder:text-fg-muted focus:border-line-focus"
        />
        {suggestions.length > 0 && (
          <div className="absolute top-full left-0 z-20 mt-1">
            <DropListPanel width={280} label="Mention an analyst">
              {suggestions.map((p) => (
                <DropListItem
                  key={p.id}
                  label={p.name}
                  description={p.title}
                  onSelect={() => {
                    setText((t) => t.replace(/@\w*$/, `@${p.name} `))
                    ta.current?.focus()
                  }}
                />
              ))}
            </DropListPanel>
          </div>
        )}
      </div>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <span key={f} className="animate-pop inline-flex h-7 items-center gap-1.5 rounded-md bg-control px-2 text-xs">
              <Icon icon={Attachment01Icon} size={14} />
              {f}
              <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles((v) => v.filter((x) => x !== f))} className="text-fg-muted hover:text-fg">
                <Icon icon={Cancel01Icon} size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Attach files" onClick={() => input.current?.click()} className="grid size-9 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg">
          <Icon icon={Attachment01Icon} size={20} />
        </button>
        <input ref={input} type="file" multiple hidden onChange={(e) => (setFiles((v) => [...v, ...[...(e.target.files ?? [])].map((f) => f.name)]), (e.target.value = ''))} />
        <Button loading={busy} disabled={!text.trim()} onClick={send}>
          Comment
        </Button>
      </div>
    </div>
  )
}

/** One comment: header, ⋯ menu [8] (Edit / Delete), inline edit [1.1], attached files. */
function CommentItem({
  c,
  onEdit,
  onDelete,
  editing,
  onSaved,
  onCancel,
  onFile,
}: {
  c: CaseComment
  onEdit: () => void
  onDelete: () => void
  editing: boolean
  onSaved: (text: string) => Promise<unknown>
  onCancel: () => void
  onFile: (f: CaseFile, action: 'open' | 'download') => void
}) {
  const [draft, setDraft] = useState(c.text)
  const [busy, setBusy] = useState(false)
  return (
    <article className="animate-enter flex gap-3">
      <Avatar initials={c.initials} size={32} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <header className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{c.author}</span>
            <span className="text-xs text-fg-muted">{c.email}</span>
          </div>
          <time className="pt-0.5 text-xs text-fg-muted">{stamp(c.at)}</time>
          <FloatingMenu
            estimatedHeight={90}
            trigger={({ open, toggle, ref }) => (
              <button ref={ref} type="button" aria-label="Comment actions" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="grid size-6 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
                <Icon icon={MoreHorizontalIcon} size={18} />
              </button>
            )}
          >
            {({ close }) => (
              <DropListPanel width={260} label="Comment actions">
                <DropListItem label="Edit" onSelect={() => (close(), setDraft(c.text), onEdit())} />
                <DropListItem label="Delete" destructive onSelect={() => (close(), onDelete())} />
              </DropListPanel>
            )}
          </FloatingMenu>
        </header>
        {editing ? (
          <div className="flex flex-col gap-3">
            <div className="relative">
              <textarea
                autoFocus
                value={draft}
                maxLength={1000}
                onChange={(e) => setDraft(e.target.value)}
                aria-label="Edit comment"
                rows={2}
                className="w-full resize-none rounded-[var(--input-radius)] border border-line-focus bg-inset px-3 pt-3 pb-6 text-sm outline-none"
              />
              <span className="pointer-events-none absolute right-3 bottom-2 text-2xs text-fg-muted">{draft.length}/1000</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" loading={busy} disabled={!draft.trim()} onClick={() => (setBusy(true), onSaved(draft.trim()).finally(() => setBusy(false)))}>
                Save
              </Button>
              <Button size="sm" variant="secondary" onClick={onCancel} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-fg-secondary">
            <Mentions text={c.text} />
          </p>
        )}
        {c.files?.map((f) => (
          <FileRow key={f.id} f={f} compact onOpen={f.type === 'PNG' ? () => onFile(f, 'open') : undefined} onDownload={() => onFile(f, 'download')} />
        ))}
      </div>
    </article>
  )
}

/**
 * Figma: Comments — case page [1] (composer, "Comments" list, Show more), comment editing [1.1],
 * drawer [4.3]; overlays: Comment actions [8], Delete comment [8.1] → toast [8.2], Sort by [8.3],
 * Confirm Download [8.4], Browse images [8.5].
 */
export function CaseComments({ caseId, variant = 'page' }: { caseId: string; variant?: 'page' | 'drawer' }) {
  const toast = useToast()
  const fetch = useCallback(() => api.cases.comments(caseId), [caseId])
  const q = useMockQuery(fetch)
  const [order, setOrder] = useState<'desc' | 'asc'>('desc')
  const [limit, setLimit] = useState(3)
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CaseComment | null>(null)
  const [delBusy, setDelBusy] = useState(false)
  const [dl, setDl] = useState<CaseFile | null>(null)
  const [view, setView] = useState<{ files: CaseFile[]; i: number } | null>(null)
  const sorted = useMemo(() => [...(q.data ?? [])].sort((a, b) => (order === 'desc' ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at))), [q.data, order])
  const shown = variant === 'drawer' ? sorted : sorted.slice(0, limit)

  const list =
    q.status === 'loading' ? (
      <div className="flex flex-col gap-5" aria-busy>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <span className="skeleton size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <span className="skeleton h-3 w-40 rounded-sm" />
              <span className="skeleton h-3 w-full rounded-sm" />
            </div>
          </div>
        ))}
      </div>
    ) : q.status === 'error' ? (
      <TableEmptyState type="error" title="Couldn’t load comments" body={q.error.message} onAction={q.refetch} />
    ) : !sorted.length ? (
      <TableEmptyState type="no-records" icon={InboxIcon} title="No comments yet" body="Write the first note for your team. Use @ to mention an analyst." />
    ) : (
      <div className="flex flex-col gap-6">
        {shown.map((c) => (
          <CommentItem
            key={c.id}
            c={c}
            editing={editing === c.id}
            onEdit={() => setEditing(c.id)}
            onCancel={() => setEditing(null)}
            onDelete={() => setDeleting(c)}
            onSaved={(text) =>
              api.cases
                .editComment(caseId, c.id, text)
                .then(() => {
                  setEditing(null)
                  toast({ tone: 'success', title: 'Comment updated' })
                  q.refetch()
                })
                .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t save the comment', body: e.message }))
            }
            onFile={(f, a) => (a === 'download' ? setDl(f) : setView({ files: (c.files ?? []).filter((x) => x.type === 'PNG'), i: (c.files ?? []).filter((x) => x.type === 'PNG').indexOf(f) }))}
          />
        ))}
        {variant === 'page' && sorted.length > limit && (
          <Button variant="secondary" className="w-full border-line-focus" rightIcon={<Icon icon={ArrowDown01Icon} size={16} />} onClick={() => setLimit((l) => l + 3)}>
            Show more
          </Button>
        )}
      </div>
    )

  return (
    <div className="flex flex-col gap-6">
      <Composer caseId={caseId} onAdded={q.refetch} />
      {variant === 'page' ? (
        <section className="overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50">
          <header className="flex items-center border-b border-[var(--table-border)] px-4 py-4">
            <h2 className="flex-1 text-sm font-medium">Comments</h2>
            <SortMenu order={order} onChange={setOrder} />
          </header>
          <div className="p-4">{list}</div>
        </section>
      ) : (
        list
      )}
      {deleting && (
        <Modal
          icon={Alert02Icon}
          tone="destructive"
          title="Delete comment"
          description="Are you sure you want to delete comment? it will be deleted permanently"
          onClose={() => setDeleting(null)}
          busy={delBusy}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => setDeleting(null)} disabled={delBusy}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="lg"
                loading={delBusy}
                onClick={() => {
                  setDelBusy(true)
                  api.cases
                    .deleteComment(caseId, deleting.id)
                    .then(() => {
                      toast({ tone: 'success', title: 'Comment deleted', body: `The comment was removed from ${caseId}.` })
                      setDeleting(null)
                      q.refetch()
                    })
                    .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t delete the comment', body: e.message }))
                    .finally(() => setDelBusy(false))
                }}
              >
                Delete comment
              </Button>
            </>
          }
        />
      )}
      {dl && <DownloadModal file={dl} onClose={() => setDl(null)} />}
      {view && <ImageViewer files={view.files} start={Math.max(0, view.i)} onClose={() => setView(null)} />}
    </div>
  )
}

/** Figma: "Sort by" [8.3] — Ascending / Descending Order. */
export function SortMenu({ order, onChange }: { order: 'asc' | 'desc'; onChange: (o: 'asc' | 'desc') => void }) {
  return (
    <FloatingMenu
      estimatedHeight={90}
      trigger={({ open, toggle, ref }) => (
        <button ref={ref} type="button" aria-label="Sort by" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('grid size-8 place-items-center rounded-md border border-line-brand hover:bg-control-hover', open && 'bg-control')}>
          <Icon icon={SortingIcon} size={16} />
        </button>
      )}
    >
      {({ close }) => (
        <DropListPanel width={260} label="Sort by">
          <OptionRow label="Ascending Order" selected={order === 'asc'} onSelect={() => (onChange('asc'), close())} />
          <OptionRow label="Descending Order" selected={order === 'desc'} onSelect={() => (onChange('desc'), close())} />
        </DropListPanel>
      )}
    </FloatingMenu>
  )
}
