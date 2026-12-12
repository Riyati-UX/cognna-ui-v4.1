import type { CaseRecord } from '@/mocks/respond/cases'
import { AuditTrail, CaseTimeline, LinkedAlerts } from './CaseActivity'
import { CaseAttachments } from './CaseFiles'
import { CaseComments } from './CaseComments'
import { ReasoningTrail } from './ReasoningTrail'

export type CaseTab = 'alerts' | 'attachments' | 'comments' | 'timeline' | 'audit' | 'reasoning' | 'overview'

/** Content of one case tab — same building blocks on the drawer and the case page. */
export function CaseActivity({ c, tab, variant, onFullDetails }: { c: CaseRecord; tab: CaseTab; variant: 'drawer' | 'page'; onFullDetails?: () => void }) {
  switch (tab) {
    case 'alerts':
      return <LinkedAlerts c={c} />
    case 'attachments':
      return <CaseAttachments caseId={c.id} variant={variant} />
    case 'comments':
      return <CaseComments caseId={c.id} variant={variant} />
    case 'timeline':
      return <CaseTimeline caseId={c.id} variant={variant} />
    case 'audit':
      return <AuditTrail />
    case 'reasoning':
      return <ReasoningTrail c={c} onFullDetails={onFullDetails} />
    default:
      return null
  }
}
