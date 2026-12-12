import { Route, Routes } from 'react-router-dom'
import { AddHuntPage } from './AddHuntPage'
import { HuntReviewPage } from './HuntReviewPage'
import { HuntRunPage } from './HuntRunPage'
import { HuntStatusPage } from './HuntStatusPage'
import { StartHuntPage } from './StartHuntPage'

/**
 * Hunt builder, mounted at /investigate/hunting/new/* (Figma pages 1:15513 – 1:15516).
 *
 *   /investigate/hunting/new                       Add new hunt · custom [2]
 *       ?type=intel                                Threat Intelligence variant [3]
 *       ?from=HNT-101                              prefill from an existing hunt (copy); &step=start redirects to /start
 *       ?technique=T1548                           prefill from Detect › Threat Intelligence (name, severity, SIGMA rules)
 *       ?modal=rule                                Add New Rule modal open
 *       ?save=error                                Save fails → toast [4.1] (Save → validation [2.1]/[3.1] with empty fields)
 *   /investigate/hunting/new/start?hunt=HNT-101    Start hunt wizard
 *       &step=rules|hosts|config                   [1] Rules · [2]/[3] Hosts · [4]/[5] Configurations
 *       &modal=schedule                            Schedule hunt modal [6]
 *       &start=error                               Finish fails → toast [6.3]
 *       (CPU limit > 50 % → warning [5.1]; Next with no host → error banner; ?state=empty on step hosts → [2] No host)
 *   /investigate/hunting/new/review?hunt=HNT-101   Hunt now review — scheduled [1]
 *       &scheduled=0                               not scheduled yet [2]
 *       &modal=schedule&repeat=never|daily|weekly|monthly|custom   Schedule Hunt modal [3]–[3.5]
 *       &schedule=error                            modal save fails (error banner); success → [3.8]
 *   /investigate/hunting/new/publish?hunt=HNT-101  Hunt Status [1] (?state=loading [1.2] · ?state=empty [3])
 *       &panel=publish                             Publish new Organization panel [2]
 *       &modal=end                                 End Publish confirm [4]
 *       &publish=error                             publish / end publish fail
 *   /investigate/hunting/new/run?hunt=HNT-101      started hunt: progress + results preview
 *   Common: ?delay=2000 (slower network → submitting states), ?state=loading|error
 */
export function HuntBuilderRoutes() {
  return (
    <Routes>
      <Route index element={<AddHuntPage />} />
      <Route path="start" element={<StartHuntPage />} />
      <Route path="review" element={<HuntReviewPage />} />
      <Route path="publish" element={<HuntStatusPage />} />
      <Route path="run" element={<HuntRunPage />} />
      <Route path="*" element={<AddHuntPage />} />
    </Routes>
  )
}
