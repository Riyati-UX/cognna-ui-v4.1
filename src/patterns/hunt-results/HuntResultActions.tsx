import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert02Icon, ComputerTerminal01Icon, MoreHorizontalIcon, Shield01Icon, StopCircleIcon, ViewIcon } from '@hugeicons/core-free-icons'
import { TextAreaField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { api } from '@/mocks/api'
import type { HuntResult } from '@/mocks/investigate/huntResults'
import { AddToExistingCaseModal } from '@/patterns/cases/AddToExistingCaseModal'
import { AnchoredMenu } from '@/patterns/vulnerability/AnchoredMenu'

export type HuntAction = 'download' | 'new-case' | 'add-to-case' | 'quarantine' | 'command' | 'stop'

const threatIdsOf = (r: HuntResult) => [...new Set(r.detections.map((d) => d.threatId).filter(Boolean) as string[])]
const matchedAssets = (r: HuntResult) => r.assets.filter((a) => a.scan === 'Match').length

/** Figma: "Drop list / Panel" · More actions [2] (260 wide). Case / response actions need hit detections. */
export function MoreActionsPanel({ r, onPick, close }: { r: HuntResult; onPick: (a: HuntAction) => void; close: () => void }) {
  const noHits = r.detections.length === 0
  const noThreats = threatIdsOf(r).length === 0
  const pick = (a: HuntAction) => () => {
    close()
    onPick(a)
  }
  return (
    <div className="animate-pop origin-top-right">
      <DropListPanel width={260} label={`Actions for ${r.title}`}>
        <DropListItem label="Download Report" onSelect={pick('download')} />
        <DropListItem label="Start new case" onSelect={pick('new-case')} disabled={noHits} description={noHits ? 'No hit detections to open a case from' : undefined} />
        <DropListItem label="Add to existing case" onSelect={pick('add-to-case')} disabled={noThreats} description={noThreats ? 'No threats raised by this hunt' : undefined} />
        <DropListItem label="Quarantine" onSelect={pick('quarantine')} disabled={noHits} />
        <DropListItem label="Run a command" onSelect={pick('command')} disabled={noHits} />
      </DropListPanel>
    </div>
  )
}

/** Action cell: View (primary eye) + ⋯ More (finished / cancelled / failed) or Stop (in progress). */
export function RowActionButtons({ r, onView, onAction }: { r: HuntResult; onView: () => void; onAction: (a: HuntAction) => void }) {
  return (
    <span className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label={`View ${r.title}`} onClick={onView} className="grid size-10 place-items-center rounded-md bg-primary text-fg transition-colors hover:bg-primary-hover">
        <Icon icon={ViewIcon} size={20} />
      </button>
      {r.status === 'In progress' ? (
        <button type="button" aria-label={`Stop ${r.title}`} onClick={() => onAction('stop')} className="grid size-10 place-items-center rounded-md border border-line-focus transition-colors hover:bg-control-hover">
          <Icon icon={StopCircleIcon} size={20} />
        </button>
      ) : (
        <AnchoredMenu
          align="end"
          trigger={({ open, toggle }) => (
            <button type="button" aria-label={`More actions for ${r.title}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle} className={cn('grid size-10 place-items-center rounded-md border border-line-focus transition-colors hover:bg-control-hover', open && 'bg-control')}>
              <Icon icon={MoreHorizontalIcon} size={18} />
            </button>
          )}
        >
          {({ close }) => <MoreActionsPanel r={r} onPick={onAction} close={close} />}
        </AnchoredMenu>
      )}
    </span>
  )
}

/** Figma: "Modal · Stop hunt" [2.2] confirm · [2.3] submitting (destructive confirm, 400 wide). */
export function StopHuntModal({ r, onClose, onStopped }: { r: HuntResult; onClose: () => void; onStopped: (r: HuntResult) => void }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const left = r.progress ? r.progress.total - r.progress.done : r.assets.filter((a) => a.scan === 'In progress').length
  const total = r.progress?.total ?? r.assets.length
  const stop = () => {
    setBusy(true)
    api.huntResults
      .stop(r.id)
      .then((x) => {
        toast({ tone: 'success', title: 'Hunt stopped', body: `“${x.title}” is now Cancelled. Results for the ${total - left} scanned assets are kept.` })
        onStopped(x)
        onClose()
      })
      .catch((e: Error) => {
        setBusy(false)
        toast({ tone: 'error', title: 'Couldn’t stop the hunt', body: e.message })
      })
  }
  return (
    <Modal
      icon={Alert02Icon}
      tone="destructive"
      title="Stop hunt"
      description={`Stop “${r.title}” now? Assets not yet scanned (${left} of ${total}) will be skipped. This can’t be undone.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
            Keep running
          </Button>
          <Button variant="danger" size="lg" loading={busy} onClick={stop} aria-label={busy ? 'Stopping hunt' : undefined}>
            {busy ? null : 'Stop hunt'}
          </Button>
        </>
      }
    />
  )
}

/** Quarantine / Run a command — reuse Discover › Assets Management [7] (same copy and flow), on the matched assets. */
export function ResponseActionModal({ r, kind, onClose }: { r: HuntResult; kind: 'quarantine' | 'command'; onClose: () => void }) {
  const toast = useToast()
  const [cmd, setCmd] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const n = matchedAssets(r)
  const run = () => {
    if (kind === 'command' && !cmd.trim()) return setErr('Enter a command to run.')
    setBusy(true)
    api.huntResults
      .respondOnAssets(r.id)
      .then(() => {
        toast({
          tone: 'success',
          title: kind === 'quarantine' ? 'Quarantine requested' : 'Command sent',
          body: kind === 'quarantine' ? `${n} matched asset(s) from “${r.title}” will be isolated in a few seconds.` : `“${cmd.trim()}” was sent to ${n} matched asset(s).`,
        })
        onClose()
      })
      .catch((e: Error) => toast({ tone: 'error', title: 'Couldn’t run the action', body: e.message }))
      .finally(() => setBusy(false))
  }
  const footer = (label: string) => (
    <div className="flex w-full gap-3 [&>*]:flex-1">
      <Button variant="secondary" size="lg" onClick={onClose} disabled={busy}>
        Cancel
      </Button>
      <Button size="lg" loading={busy} onClick={run}>
        {label}
      </Button>
    </div>
  )
  return kind === 'quarantine' ? (
    <Modal
      icon={Shield01Icon}
      tone="warning"
      title="Quarantine assets?"
      description={`${n} asset(s) that matched “${r.title}” lose network access except to Cognna until you release them.`}
      onClose={onClose}
      busy={busy}
      footer={footer('Quarantine')}
    />
  ) : (
    <Modal title="Run a command" description={`Runs on the ${n} asset(s) that matched “${r.title}”.`} width={500} onClose={onClose} busy={busy} footer={footer('Run')}>
      <TextAreaField label="Command" required placeholder="e.g. Get-Process | Sort-Object CPU -Descending" value={cmd} error={err ?? undefined} onChange={(e) => (setCmd(e.target.value), setErr(null))} />
      <p className="mt-3 flex items-center gap-2 text-xs text-fg-muted">
        <Icon icon={ComputerTerminal01Icon} size={14} /> Commands run with the sensor’s service account.
      </p>
    </Modal>
  )
}

/** Download Hunt Report: progress toast [2.1]/[6] → downloaded [6.1] or failed [6.2]. */
export function useReportDownload() {
  const toast = useToast()
  const [busyId, setBusyId] = useState<string | null>(null)
  const download = useCallback(
    (r: Pick<HuntResult, 'id' | 'title'>) => {
      setBusyId(r.id)
      toast({ tone: 'info', title: 'Downloading in progress…', body: 'Your hunt report will be ready in a moment.' })
      api.huntResults
        .downloadReport(r.id)
        .then((t) => toast({ tone: 'success', title: 'Hunt report downloaded', body: `${t} report is saved to your downloads.` }))
        .catch(() => toast({ tone: 'error', title: 'Couldn’t download the report', body: 'Something went wrong. Try again in a moment.' }))
        .finally(() => setBusyId(null))
    },
    [toast],
  )
  return { download, busyId }
}

/**
 * Runs a row / page action: download, Start new case (→ Respond › Create case with the hunt's threats),
 * Add to existing case (Respond modal), Quarantine / Run a command, Stop. Render `element` once.
 */
export function useHuntResultActions(onChanged: (r: HuntResult) => void) {
  const navigate = useNavigate()
  const { download, busyId } = useReportDownload()
  const [open, setOpen] = useState<{ a: HuntAction; r: HuntResult } | null>(null)
  const run = useCallback(
    (a: HuntAction, r: HuntResult) => {
      if (a === 'download') return download(r)
      if (a === 'new-case') {
        const t = threatIdsOf(r)
        return navigate(withFlags(`/respond/cases/new${t.length ? `?threats=${t.join(',')}` : ''}`, ['state', 'modal', 'id']))
      }
      setOpen({ a, r })
    },
    [download, navigate],
  )
  const close = () => setOpen(null)
  const element = !open ? null : open.a === 'stop' ? (
    <StopHuntModal r={open.r} onClose={close} onStopped={onChanged} />
  ) : open.a === 'add-to-case' ? (
    <AddToExistingCaseModal threatIds={threatIdsOf(open.r)} org={open.r.org} onClose={close} />
  ) : open.a === 'quarantine' || open.a === 'command' ? (
    <ResponseActionModal r={open.r} kind={open.a} onClose={close} />
  ) : null
  return { run, element, busyId, openAction: open }
}
