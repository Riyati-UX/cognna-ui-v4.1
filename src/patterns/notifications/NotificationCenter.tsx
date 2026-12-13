import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Notification03Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { notificationStore, useNotifications } from '@/mocks/notifications'
import { NotificationList } from './NotificationList'

/**
 * Figma: "Notification / Bell" (2894:4061) + "Notification / Center" Layout=Dropdown (418:217592,
 * frames 234:779 … 234:4735). The bell shows a red dot while anything is unread; the 420 px
 * dropdown is anchored under it (top-right). Esc / outside click / Close return focus to the bell.
 * Opening doesn't mark items read. A live critical alert (?live=1) arrives as a Toast + new row.
 */
export function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()
  const { unread, status } = useNotifications()
  const ref = useRef<HTMLDivElement>(null)
  const bell = useRef<HTMLButtonElement>(null)
  const [refs] = useState(() => [ref])
  const close = useCallback(() => {
    setOpen(false)
    bell.current?.focus()
  }, [])
  useDismiss(open, refs, close)

  useEffect(() => {
    notificationStore.startLive((n) =>
      toast({
        tone: 'error',
        title: n.title,
        body: n.body,
        action: { label: 'View', onClick: () => navigate(withFlags('/detect/threats')) },
      }),
    )
  }, [toast, navigate])

  const count = status === 'ready' ? unread() : 0
  return (
    <div ref={ref} className="relative">
      <button
        ref={bell}
        type="button"
        aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
        title="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn('relative grid size-8 place-items-center rounded-md text-fg hover:bg-control-hover', open && 'bg-control-hover')}
      >
        <Icon icon={Notification03Icon} size={20} className={cn(count > 0 && 'origin-top animate-[bell-swing_1.2s_var(--ease-out-expo)_600ms_both]')} />
        {count > 0 && <span className="animate-pop absolute top-[3px] left-[21px] size-2 rounded-full border border-page bg-[var(--tone-red-solid)]" />}
      </button>
      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="animate-pop absolute top-full right-[-120px] z-50 mt-2 flex max-h-[calc(100vh-96px)] w-[420px] origin-top-right flex-col overflow-hidden rounded-[var(--popover-radius)] border border-line-brand bg-raised p-1 shadow-overlay"
        >
          <NotificationList
            layout="dropdown"
            onClose={close}
            footerExtra={
              <Button
                onClick={() => {
                  setOpen(false)
                  navigate(withFlags('/notifications'))
                }}
              >
                View all
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}
