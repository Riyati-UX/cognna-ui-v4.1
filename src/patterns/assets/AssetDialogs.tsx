import { useMemo, useState } from 'react'
import { Alert02Icon, ArrowDown01Icon, ArrowUp01Icon, SquareLock02Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { InputField } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { api } from '@/mocks/api'
import { containActions, containVendors, type Asset, type ContainActionId } from '@/mocks/discover/assets'

/**
 * Figma: "[6.1] Mark as deleted · Confirm" (269:15950), "[6.2] Submitting" (269:16011),
 * "[6.3] Toast · Asset marked as deleted" (269:16094), "[6.4] Bulk · Mark 2 assets as deleted" (269:16149),
 * "[6.5] Toast · 2 assets marked as deleted" (269:16209).
 */
export function MarkDeletedModal({
  assets,
  onClose,
  onDone,
  onUndone,
}: {
  assets: Asset[]
  onClose: () => void
  onDone: (deleted: Asset[]) => void
  onUndone?: (restored: Asset[]) => void
}) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const one = assets.length === 1
  const names =
    assets.length <= 3
      ? assets.map((a) => a.hostname).join(assets.length === 2 ? ' and ' : ', ')
      : `${assets
          .slice(0, 2)
          .map((a) => a.hostname)
          .join(', ')} and ${assets.length - 2} more`
  const cta = one ? 'Mark as deleted' : `Mark ${assets.length} assets as deleted`

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await api.assets.markDeleted(assets.map((a) => a.id))
      onDone(res)
      toast({
        tone: 'success',
        title: one ? 'Asset marked as deleted' : `${assets.length} assets marked as deleted`,
        body: one ? `${assets[0].hostname} moved to Show Deleted Only.` : undefined,
        action: one
          ? {
              label: 'Undo',
              onClick: async () => {
                const back = await api.assets.restore(res.map((a) => a.id))
                onUndone?.(back)
              },
            }
          : undefined,
      })
      onClose()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      tone="destructive"
      icon={Alert02Icon}
      title={one ? `Mark ${assets[0].hostname} as deleted?` : `Mark ${assets.length} assets as deleted?`}
      description={`${names} will no longer appear in the assets list or daily syncs. If ${one ? 'the asset becomes' : 'an asset becomes'} active again, it reappears automatically.`}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button variant="danger" size="lg" loading={busy} onClick={submit}>
            {busy ? 'Marking as deleted…' : cta}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      {error ? <NotificationBanner tone="error" title="Couldn’t mark as deleted">{error}</NotificationBanner> : undefined}
    </Modal>
  )
}

/**
 * Figma: "Pattern / Assets / Containment form" — Contain flow [7]–[7.8] (269:16400 … 269:17845).
 * [7] initial (pick an action) · [7.1] action list open · [7.2] Quarantine with the routed vendor ·
 * [7.3] override routing (several vendors) · [7.4] Block domain (+ domain field) ·
 * [7.5] Shutdown · no vendor available · [7.6] protected target · [7.7] submitting · [7.8] toast.
 */
export function ContainModal({
  asset,
  onClose,
  onDone,
  initialAction,
}: {
  asset: Asset
  onClose: () => void
  onDone: (a: Asset) => void
  initialAction?: ContainActionId
}) {
  const toast = useToast()
  const [action, setAction] = useState<ContainActionId | null>(initialAction ?? null)
  const [listOpen, setListOpen] = useState(false)
  const vendors = useMemo(() => (action ? api.assets.containOptions(asset, action) : []), [asset, action])
  const [picked, setPicked] = useState<string[]>(() => vendors.slice(0, 1).map((v) => v.id))
  const [domain, setDomain] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const choose = (a: ContainActionId) => {
    setAction(a)
    setListOpen(false)
    setPicked(api.assets.containOptions(asset, a).slice(0, 1).map((v) => v.id))
    setError(null)
  }
  const meta = containActions.find((a) => a.id === action)
  const domainError =
    action === 'block_domain' && touched
      ? !domain.trim()
        ? 'Enter the domain to block.'
        : !/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i.test(domain.trim())
          ? 'Enter a valid domain, e.g. malicious.example'
          : undefined
      : undefined
  const routed = vendors[0]?.id
  const overridden = picked.length !== 1 || picked[0] !== routed
  const policy = containVendors.filter((v) => vendors.some((x) => x.id === v.id)).map((v) => v.name)
  const blocked = asset.protectedTarget
  const canRun = !!action && !blocked && vendors.length > 0 && picked.length > 0

  const submit = async () => {
    setTouched(true)
    if (!action || !canRun) return
    if (action === 'block_domain' && (!domain.trim() || !/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i.test(domain.trim()))) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.assets.contain({ id: asset.id, action, vendorIds: picked, domain: domain.trim() || undefined })
      onDone(res)
      const via = vendors.filter((v) => picked.includes(v.id)).map((v) => v.name)
      toast({
        tone: 'success',
        title: `${meta!.verb} started`,
        body:
          action === 'block_domain'
            ? `${via.join(' and ')} ${via.length > 1 ? 'are' : 'is'} blocking ${domain.trim()} on ${asset.hostname}.`
            : `${via.join(' and ')} ${via.length > 1 ? 'are' : 'is'} running it on ${asset.hostname}. Status updates when it completes.`,
      })
      onClose()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Contain ${asset.hostname}`}
      onClose={onClose}
      busy={busy}
      width={500}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button size="lg" loading={busy} disabled={!canRun} onClick={submit}>
            {busy
              ? 'Executing…'
              : picked.length > 1
                ? `Execute via ${picked.length} vendors`
                : picked.length === 1 && vendors.length
                  ? `Execute via ${vendors.find((v) => v.id === picked[0])?.name}`
                  : 'Execute'}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {blocked && (
          <NotificationBanner tone="error" title={`${asset.hostname} is a protected target`} icon={<Icon icon={SquareLock02Icon} size={20} className="shrink-0 text-error" />}>
            Your tenant policy blocks containment on protected assets (domain controllers, core databases, crown-jewel
            network devices). Ask a Super User to lift the protection first.
          </NotificationBanner>
        )}
        {error && (
          <NotificationBanner tone="error" title="Containment didn’t start">
            {error}
          </NotificationBanner>
        )}

        <div className="flex flex-col gap-2">
          <span id="contain-action" className="text-sm font-medium">
            Containment Action <span className="text-required">*</span>
          </span>
          <button
            type="button"
            aria-labelledby="contain-action"
            aria-expanded={listOpen}
            disabled={busy || blocked}
            onClick={() => setListOpen((o) => !o)}
            className={cn(
              'flex h-12 items-center gap-2 rounded-[var(--input-radius)] border bg-inset px-4 text-left text-base transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              listOpen ? 'border-line-focus' : 'border-line-control hover:border-line-strong',
            )}
          >
            <span className={cn('flex-1', !meta && 'text-fg-muted')}>{meta?.label ?? 'Select an action'}</span>
            <Icon icon={listOpen ? ArrowUp01Icon : ArrowDown01Icon} size={16} className="text-fg-muted" />
          </button>
          {listOpen && (
            <div role="listbox" aria-label="Containment actions" className="animate-pop flex flex-col rounded-md border border-line-brand bg-alpha-70 p-1">
              {containActions.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="option"
                  aria-selected={a.id === action}
                  onClick={() => choose(a.id)}
                  className={cn('flex items-start gap-2 rounded-md px-3 py-2 text-left hover:bg-control-hover', a.id === action && 'bg-selected')}
                >
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-medium">{a.label}</span>
                    <span className="text-xs text-fg-muted">{a.description}</span>
                  </span>
                  {a.id === action && <Icon icon={Tick02Icon} size={16} className="mt-0.5 text-[var(--tone-blue-fg)]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {action === 'block_domain' && !blocked && (
          <InputField
            label="Domain to block"
            required
            placeholder="e.g. malicious.example"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onBlur={() => setTouched(true)}
            error={domainError}
            disabled={busy}
          />
        )}

        {action && !blocked && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              Execute via <span className="text-required">*</span>
            </span>
            {vendors.length === 0 ? (
              <NotificationBanner tone="warning" title={`No vendor can run ${meta!.label} on this host`}>
                None of the vendors that manage {asset.hostname} supports this action. Install the EDR or Threat Hunting
                agent, or pick another containment action.
              </NotificationBanner>
            ) : (
              <>
                <p className="text-xs text-fg-muted">
                  Resolved from the vendors that manage this host. The routing policy picks the first one that can run the
                  action. Switch only if you have a reason to.
                </p>
                <div className="flex flex-col gap-3">
                  {vendors.map((v) => {
                    const on = picked.includes(v.id)
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        disabled={busy}
                        onClick={() => setPicked((p) => (on ? p.filter((x) => x !== v.id) : [...p, v.id]))}
                        className={cn(
                          'flex items-center gap-4 rounded-lg border px-4 py-3 text-left transition-colors',
                          on ? 'border-fg bg-selected-wash' : 'border-line hover:border-line-strong',
                        )}
                      >
                        <Checkbox checked={on} />
                        <span className="flex flex-1 flex-col gap-1">
                          <span className="text-base font-medium">{v.name}</span>
                          <span className="text-sm text-fg-muted">Agent online · Last seen {v.lastSeen}</span>
                        </span>
                        <span className="rounded-md bg-control px-2 py-1 text-xs font-medium">{v.kind}</span>
                      </button>
                    )
                  })}
                </div>
                {touched && picked.length === 0 && <p className="text-xs text-error">Pick at least one vendor.</p>}
                <p className="text-xs text-fg-muted">
                  Routing policy for this tenant: {policy[0]} first{policy[1] ? `. ${policy[1]} as fallback` : ''}.
                  {overridden && picked.length > 0 && ' You overrode the routing.'}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
