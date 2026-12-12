import { useState } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import type { RuleRequest } from '@/mocks/detect/customDetections'
import { RequestRuleModal, emptyRuleRequest, sampleRuleRequest } from '@/patterns/custom-detections/RuleRequestForm'
import { RuleRequestsTable } from '@/patterns/custom-detections/RuleRequestsTable'

/**
 * Figma page "Detect - Custom Detection" (1:15502, section 333:2).
 *   [1]   Custom Detection                         /detect/custom-detections
 *   [1.1] Loading · [1.2] Empty · [1.3] Error      ?state=loading | empty | error
 *   [1.4] Search results · [1.5] No results        type in "Search by rule title"
 *   Filtered                                       ?f_status=Requested,Declined&f_severity=high
 *   [2]   Status menu open → [2.2] toast           click a Status badge; ?status=error → reverts + error toast
 *   [3]   Request custom rule                      "Custom Requests" or ?modal=request
 *   [3.1] Filled · [3.2] Validation                ?modal=request&form=filled · Send with empty fields
 *   [3.3] Submitting → [3.4] toast "Request sent"  Send request (?delay= slows it; ?request=error fails)
 */
export function CustomDetectionsRoutes() {
  return (
    <Routes>
      <Route index element={<CustomDetectionsPage />} />
      <Route path="*" element={<Navigate to={withFlags('/detect/custom-detections')} replace />} />
    </Routes>
  )
}

const filterKeys = ['id', 'name', 'severity', 'requestedBy', 'organization', 'status']

function CustomDetectionsPage() {
  const [params, setParams] = useSearchParams()
  const [added, setAdded] = useState<RuleRequest>()
  const home = moduleById('home')
  const detect = moduleById('detect')

  const initialFilters: Record<string, string[]> = {}
  filterKeys.forEach((k) => {
    const v = params.get(`f_${k}`)
    if (v) initialFilters[k] = v.split(',')
  })

  const modalOpen = params.get('modal') === 'request'
  const setModal = (open: boolean) =>
    setParams(
      (p) => {
        if (open) p.set('modal', 'request')
        else {
          p.delete('modal')
          p.delete('form')
        }
        return p
      },
      { replace: true },
    )

  return (
    <div className="flex flex-col gap-[30px]">
      <PageHeader
        title="Custom Detection"
        breadcrumb={[
          { label: home.label, to: withFlags(home.to) },
          { label: detect.label, to: withFlags(detect.to) },
          { label: detect.pages[2].label },
        ]}
      />
      <RuleRequestsTable onRequest={() => setModal(true)} added={added} initialFilters={initialFilters} />
      {modalOpen && (
        <RequestRuleModal
          initial={params.get('form') === 'filled' ? sampleRuleRequest : emptyRuleRequest}
          onClose={() => setModal(false)}
          onCreated={setAdded}
        />
      )}
    </div>
  )
}
