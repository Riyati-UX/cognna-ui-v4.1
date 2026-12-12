import type { ReactNode } from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

/**
 * Figma: "Pattern / Investigate / Hunt action bar" (1668×90): Cancel on the left, the step's actions on
 * the right (Delete · Start Hunting on Hunting details; Edit / Back · Next · Save · Hunt now on a scheduled hunt).
 */
export function HuntActionBar({ onCancel, children, cancelDisabled }: { onCancel: () => void; children: ReactNode; cancelDisabled?: boolean }) {
  return (
    <div className="flex min-h-[90px] items-center gap-4 rounded-[var(--card-radius)] border border-line bg-card px-6">
      <Button variant="secondary" size="lg" className="!border-primary" onClick={onCancel} disabled={cancelDisabled} leftIcon={<Icon icon={Cancel01Icon} size={20} />}>
        Cancel
      </Button>
      <div className="ml-auto flex items-center gap-4">{children}</div>
    </div>
  )
}
