import { useCallback, useState } from 'react'
import { Alert02Icon, ArrowLeft02Icon, ArrowRight02Icon, CheckmarkCircle02Icon, Delete02Icon, Download04Icon, File02Icon, Image01Icon, InboxIcon, Pdf01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Tooltip } from '@/components/ui/Tooltip'
import { Pagination } from '@/components/blocks/Pagination'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import type { CaseFile } from '@/mocks/respond/cases'

const fileIcon = (f: CaseFile) => (f.type === 'PDF' ? Pdf01Icon : f.type === 'PNG' || f.type === 'JPG' ? Image01Icon : File02Icon)
const isImage = (f: CaseFile) => f.type === 'PNG' || f.type === 'JPG'

/** Figma: "Modal · Do you want to download file?" [8.4] (password-protected archive notice). */
export function DownloadModal({ file, onClose }: { file: CaseFile; onClose: () => void }) {
  const toast = useToast()
  return (
    <Modal
      icon={Alert02Icon}
      tone="warning"
      title="Do you want to download file?"
      description="File is compressed and password encrypted for security reason, Use password “infected” to uncompress the file."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="lg"
            onClick={() => {
              toast({ tone: 'success', title: 'Download started', body: `${file.name}.zip is in your downloads.` })
              onClose()
            }}
          >
            Download
          </Button>
        </>
      }
    />
  )
}

/** Figma: "Gap / Image viewer" [8.5] — browse image attachments with Previous / Download / Next and thumbnails. */
export function ImageViewer({ files, start, onClose }: { files: CaseFile[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start)
  const [dl, setDl] = useState<CaseFile | null>(null)
  const f = files[i]
  return (
    <Modal title={f.name} description={`${f.type} · ${f.size} · ${f.uploader}`} width={768} onClose={onClose} footer={null}>
      <div className="flex flex-col items-center gap-4 pb-4">
        <div className="grid aspect-[16/9] w-full place-items-center rounded-xl bg-page text-fg-muted" role="img" aria-label={`Preview of ${f.name}`}>
          <Icon icon={Image01Icon} size={48} />
        </div>
        <div className="flex items-center gap-3">
          <Button size="lg" disabled={i === 0} onClick={() => setI(i - 1)} rightIcon={<Icon icon={ArrowLeft02Icon} size={18} />}>
            Previous
          </Button>
          <Button variant="secondary" leftIcon={<Icon icon={Download04Icon} size={18} />} onClick={() => setDl(f)}>
            Download
          </Button>
          <Button size="lg" disabled={i === files.length - 1} onClick={() => setI(i + 1)} rightIcon={<Icon icon={ArrowRight02Icon} size={18} />}>
            Next
          </Button>
        </div>
        <div className="flex gap-2">
          {files.map((x, k) => (
            <button
              key={x.id}
              type="button"
              aria-label={`Show ${x.name}`}
              aria-current={k === i || undefined}
              onClick={() => setI(k)}
              className={cn('grid h-10 w-14 place-items-center rounded-md bg-page text-fg-muted', k === i && 'ring-2 ring-line-focus')}
            >
              <Icon icon={Image01Icon} size={16} />
            </button>
          ))}
        </div>
      </div>
      {dl && <DownloadModal file={dl} onClose={() => setDl(null)} />}
    </Modal>
  )
}

/** Attachment row: type icon, name, meta, scanned ✓, download, delete. */
export function FileRow({ f, onOpen, onDownload, onDelete, compact }: { f: CaseFile; onOpen?: () => void; onDownload: () => void; onDelete?: () => void; compact?: boolean }) {
  return (
    <div className={cn('animate-enter flex items-center gap-3 rounded-lg border border-line bg-alpha-50', compact ? 'px-3 py-2' : 'px-4 py-3')}>
      <Icon icon={fileIcon(f)} size={22} className="shrink-0 text-fg-secondary" />
      <div className="flex min-w-0 flex-1 flex-col">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="truncate text-left text-sm font-medium hover:text-link hover:underline">
            {f.name}
          </button>
        ) : (
          <span className="truncate text-sm font-medium">{f.name}</span>
        )}
        <span className="truncate text-xs text-fg-muted">
          {f.type} · {f.size} · {f.pages ? `${f.pages} pages` : `${f.uploader} · ${f.at}`}
        </span>
      </div>
      <Tooltip content="Scanned · no threats found">
        {(t) => (
          <span {...t} tabIndex={0} className="text-success" aria-label="Scanned, no threats found">
            <Icon icon={CheckmarkCircle02Icon} size={18} />
          </span>
        )}
      </Tooltip>
      <button type="button" aria-label={`Download ${f.name}`} onClick={onDownload} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover hover:text-fg">
        <Icon icon={Download04Icon} size={18} />
      </button>
      {onDelete && (
        <button type="button" aria-label={`Delete ${f.name}`} onClick={onDelete} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-error-bg hover:text-error">
          <Icon icon={Delete02Icon} size={18} />
        </button>
      )}
    </div>
  )
}

/** Delete attachment confirm. */
export function DeleteFileModal({ caseId, file, onClose, onDone }: { caseId: string; file: CaseFile; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      icon={Alert02Icon}
      tone="destructive"
      title="Delete attachment"
      description={`${file.name} will be removed from ${caseId} for everyone.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="lg"
            loading={busy}
            onClick={() => {
              setBusy(true)
              api.cases
                .deleteFile(caseId, file.id)
                .then(() => {
                  toast({ tone: 'success', title: 'Attachment deleted', body: `${file.name} was removed from ${caseId}.` })
                  onDone()
                })
                .catch((e: Error) => (toast({ tone: 'error', title: 'Couldn’t delete the attachment', body: e.message }), setBusy(false)))
            }}
          >
            Delete
          </Button>
        </>
      }
    />
  )
}

/**
 * Figma: Attachments tab — case page [2] (two columns, paginated, "Attachments (25)") · empty [2.1];
 * drawer [4.2] (single column).
 */
export function CaseAttachments({ caseId, variant = 'page' }: { caseId: string; variant?: 'page' | 'drawer' }) {
  const fetch = useCallback(() => api.cases.attachments(caseId), [caseId])
  const q = useMockQuery(fetch)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [dl, setDl] = useState<CaseFile | null>(null)
  const [del, setDel] = useState<CaseFile | null>(null)
  const [view, setView] = useState<number | null>(null)
  const files = q.data ?? []
  const images = files.filter(isImage)
  const shown = variant === 'page' ? files.slice((page - 1) * pageSize, page * pageSize) : files

  const body =
    q.status === 'loading' ? (
      <div className={cn('grid gap-3 p-4', variant === 'page' && 'grid-cols-2')}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-14 rounded-lg" />
        ))}
      </div>
    ) : q.status === 'error' ? (
      <TableEmptyState type="error" title="Couldn’t load attachments" body={q.error.message} onAction={q.refetch} />
    ) : !files.length ? (
      <TableEmptyState type="no-records" icon={InboxIcon} title="No attachments yet" body="Files added to the case or to its comments show up here." />
    ) : (
      <div className={cn('grid gap-3', variant === 'page' ? 'grid-cols-2 p-4' : '')}>
        {shown.map((f) => (
          <FileRow key={f.id} f={f} compact={variant === 'page'} onOpen={isImage(f) ? () => setView(images.indexOf(f)) : undefined} onDownload={() => setDl(f)} onDelete={() => setDel(f)} />
        ))}
      </div>
    )

  return (
    <>
      {variant === 'page' ? (
        <section className="overflow-hidden rounded-[20px] border border-[var(--table-border)] bg-alpha-50">
          <h2 className="border-b border-[var(--table-border)] px-5 py-4 text-sm font-medium">Attachments {q.status === 'success' && `(${files.length})`}</h2>
          {body}
          {q.status === 'success' && files.length > 0 && (
            <Pagination bare page={page} pageSize={pageSize} pageSizes={[8, 16]} total={files.length} onPage={setPage} onPageSize={(s) => (setPageSize(s), setPage(1))} />
          )}
        </section>
      ) : (
        body
      )}
      {dl && <DownloadModal file={dl} onClose={() => setDl(null)} />}
      {del && <DeleteFileModal caseId={caseId} file={del} onClose={() => setDel(null)} onDone={() => (setDel(null), q.refetch())} />}
      {view !== null && <ImageViewer files={images} start={view} onClose={() => setView(null)} />}
    </>
  )
}
