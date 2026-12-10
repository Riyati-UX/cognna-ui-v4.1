import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui'

/** Copy this file to start a new screen from Figma. */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} breadcrumb={[{ label: 'Home', to: '/' }, { label: title }]} />
      <Card className="text-sm text-fg-muted">
        This screen hasn’t been implemented yet. Paste its Figma frame link into the ticket and
        build it here.
      </Card>
    </>
  )
}
