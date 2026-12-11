import { PageHeader } from '@/components/layout/PageHeader'
import { withFlags } from '@/lib/url'
import { NotificationList } from '@/patterns/notifications/NotificationList'

/**
 * Figma: Home › Notifications (234:5542 … 234:11410) = "Pattern / Home / Notifications page":
 * the Notification center as a page — tabs All / Alerts / Updates / System, Filter by menu, item
 * More menu (mark read / unread, turn off notifications like this, settings), Mark all as read + Toast,
 * Empty / Loading / Error. Flags: ?notifications=loading|empty|error|many, ?live=1, ?action=error.
 */
export function NotificationsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        breadcrumb={[{ label: 'Home', to: withFlags('/') }, { label: 'Notifications' }]}
        title="Notifications"
        description="Alerts, case updates and system messages for your organization."
      />
      <section className="animate-enter mx-auto flex min-h-[640px] w-[920px] flex-col overflow-hidden border border-line-brand bg-raised shadow-overlay">
        <NotificationList layout="page" />
      </section>
    </div>
  )
}
