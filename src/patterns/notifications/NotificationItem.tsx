import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckmarkCircle02Icon,
  File02Icon,
  Link01Icon,
  MoreHorizontalIcon,
  NotificationOff01Icon,
  PlugSocketIcon,
  Settings01Icon,
  Shield01Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { notificationStore, typeLabel, type AppNotification, type NotificationAction } from '@/mocks/notifications'
import { AiAvatar } from '@/patterns/home/AiAvatar'

const avatarIcons = { shield: Shield01Icon, user: Shield01Icon, plug: PlugSocketIcon, link: Link01Icon }

function Avatar({ a }: { a: AppNotification['avatar'] }) {
  if (a.kind === 'cognna') return <AiAvatar size={32} />
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong bg-inset text-xs font-medium text-[var(--tone-blue-fg)]">
      {a.kind === 'initials' ? a.text : <Icon icon={avatarIcons[a.icon]} size={16} className="text-fg-secondary" />}
    </span>
  )
}

/**
 * Figma: "Notification / Item" (418:217480). Avatar · title (Body/sm/bold) · time · More · unread dot,
 * then body, Severity badge + meta, optional attachment / quote, and up to two actions.
 * Unread rows sit on surface/hover-wash. Clicking the row marks it read; Approve / Decline / Ignore
 * update the row in place ("Approved by you · now") instead of removing it.
 */
export function NotificationItem({ n, layout, index = 0 }: { n: AppNotification; layout: 'dropdown' | 'page'; index?: number }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState<NotificationAction['id'] | null>(null)

  const run = async (a: NotificationAction) => {
    if (a.to) {
      notificationStore.markRead(n.id)
      navigate(withFlags(a.to))
      return
    }
    setBusy(a.id)
    try {
      await notificationStore.act(n.id, a.id)
      if (a.id === 'approve') toast({ tone: 'success', title: 'Request approved', body: `${n.meta?.split(' · ')[0] ?? 'The case'} will be closed as false positive.` })
      if (a.id === 'decline') toast({ tone: 'info', title: 'Request declined', body: 'Omar Haddad has been notified.' })
    } catch (e) {
      toast({ tone: 'error', title: `Couldn’t ${a.label.toLowerCase()}`, body: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  const mute = () => {
    notificationStore.mute(n.type)
    toast({
      tone: 'info',
      title: `${typeLabel[n.type][0].toUpperCase()}${typeLabel[n.type].slice(1)} notifications turned off`,
      body: 'Turn them back on in Notification settings.',
      action: { label: 'Undo', onClick: () => notificationStore.unmute(n.type) },
    })
  }

  const label = `${n.unread ? 'Unread, ' : ''}${n.title}, ${n.time}`

  return (
    <article
      aria-label={label}
      className={cn(
        'animate-enter stagger group/item relative flex gap-3 border-b border-line px-4 py-4 transition-colors last:border-b-0',
        n.unread ? 'bg-hover-wash' : 'hover:bg-[var(--ui-control-wash)]',
        layout === 'page' && 'py-5',
      )}
      style={{ ['--i' as string]: Math.min(index, 8) }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return
        if (n.unread) notificationStore.markRead(n.id)
      }}
    >
      <Avatar a={n.avatar} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-3">
          <h3 className="min-w-0 flex-1 text-sm font-bold">{n.title}</h3>
          <span className="shrink-0 text-xs text-fg-muted">{n.time}</span>
        </div>
        {n.body && <p className={cn('text-sm text-fg-secondary', layout === 'dropdown' && 'text-fg')}>{n.body}</p>}
        {(n.severity || n.meta) && (
          <div className="flex flex-wrap items-center gap-2">
            {n.severity && <SeverityBadge level={n.severity} />}
            {n.meta && <span className="text-xs text-fg-muted">{n.meta}</span>}
          </div>
        )}
        {n.attachment && (
          <button type="button" onClick={() => toast({ tone: 'info', title: `Downloading ${n.attachment!.name}`, body: n.attachment!.size })} className="flex w-fit items-center gap-2 rounded-sm text-xs hover:underline">
            <Icon icon={File02Icon} size={16} className="text-fg-secondary" />
            <span className="font-medium">{n.attachment.name}</span>
            <span className="text-fg-muted">{n.attachment.size}</span>
          </button>
        )}
        {n.quote && <blockquote className="border-l-2 border-line-strong pl-3 text-sm text-fg-secondary">“{n.quote}”</blockquote>}
        {n.outcome ? (
          <p className="animate-pop flex items-center gap-1.5 text-xs font-medium text-success">
            <Icon icon={CheckmarkCircle02Icon} size={16} />
            {n.outcome}
          </p>
        ) : (
          n.actions && (
            <div className="mt-1 flex gap-2">
              {n.actions.map((a) => (
                <Button
                  key={a.id}
                  variant={a.primary ? 'primary' : 'secondary'}
                  className={cn(!a.primary && 'border-primary bg-transparent')}
                  loading={busy === a.id}
                  disabled={!!busy && busy !== a.id}
                  onClick={() => run(a)}
                >
                  {a.label}
                </Button>
              ))}
            </div>
          )
        )}
      </div>
      <div className="flex w-6 shrink-0 flex-col items-center gap-3">
        <Popover
          align="end"
          trigger={({ open, toggle }) => (
            <button
              type="button"
              aria-label={`More actions for ${n.title}`}
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
              className={cn('grid size-6 place-items-center rounded-sm text-fg-secondary hover:bg-control-hover hover:text-fg', open && 'bg-control-hover')}
            >
              <Icon icon={MoreHorizontalIcon} size={16} />
            </button>
          )}
        >
          {({ close }) => (
            <DropListPanel width={260} label="Notification actions" className="animate-pop origin-top-right">
              <DropListItem
                label={n.unread ? 'Mark as read' : 'Mark as unread'}
                icon={n.unread ? ViewIcon : ViewOffSlashIcon}
                onSelect={() => {
                  close()
                  notificationStore.markRead(n.id, !n.unread)
                }}
              />
              <DropListItem
                label="Turn off notifications like this"
                icon={NotificationOff01Icon}
                onSelect={() => {
                  close()
                  mute()
                }}
              />
              <DropListItem
                label="Notification settings"
                icon={Settings01Icon}
                onSelect={() => {
                  close()
                  navigate(withFlags('/settings/notifications'))
                }}
              />
            </DropListPanel>
          )}
        </Popover>
        {n.unread && <span className="animate-pop size-2 rounded-full bg-primary" aria-hidden />}
      </div>
    </article>
  )
}
