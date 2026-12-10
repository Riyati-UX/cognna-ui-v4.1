import { Card } from '@/components/ui'

/** Settings pages not built yet: SettingsLayout already renders the breadcrumb and inner nav. */
export function SettingsPlaceholder() {
  return (
    <Card className="flex-1 text-sm text-fg-muted">
      This settings page hasn’t been implemented yet.
    </Card>
  )
}
