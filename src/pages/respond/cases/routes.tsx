/**
 * Respond › Case Management. Mounted at /respond/cases/*.
 *
 * Routes
 *   /respond/cases                         list: KPIs, SLA summary, Cases table
 *   /respond/cases?case=CASE-311&tab=…     case drawer (tab = overview|alerts|attachments|comments|timeline|reasoning)
 *   /respond/cases/new                     Start new case (see CreateCasePage for flags)
 *   /respond/cases/:id                     case page · Comments
 *   /respond/cases/:id/attachments | /timeline | /audit-trail | /reasoning-trail
 *
 * URL flags
 *   ?state=loading|empty|error   every query (list, case, tabs) · ?delay=ms
 *   ?tabState=loading|empty|error  case page / drawer tab contents only (Timeline loading [3.1],
 *                                  Audit trail empty [4.1] / loading [4.2], Attachments empty [2.1])
 *   ?kpi=open|in_progress|on_hold|closed   KPI filter [1.3] · ?sla=Breached|Near-Breach|On-Track  SLA filter [1.2]
 *   ?range=7d|30d|60d|90d        date range (default Last 7 days)
 *   ?f_status=Open,Closed&f_severity=Critical&f_org=Najd%20Energy&f_sla=Breached   column filters
 *   ?action=edit|severity|hold|close|delete|delete-resolution|false-positive|unmark-false-positive|quarantine|command|add-threats
 *       (&id=CASE-311 on the list) opens that modal
 *   ?panel=summary               Full Summary side panel [7] · ?ai=export  Export as PDF with Cognna AI [17]
 *   ?modal=add-to-case&threats=THR-1004,THR-1005   Add to existing case [6] (Detect bulk action)
 *   ?save=error                  every case write fails · ?generate=error AI summary / description fails
 *   ?create=error  create fails · ?upload=error uploads fail · ?pdf=error PDF export fails · ?ai=error AI chat fails
 *   ?role=super|mssp|client      Organization column / org picker / "Show MSSP Only" for MSSP + Super users;
 *                                client sees Nexus Financial cases only
 *   Case SLA states (drawer [3.x]): CASE-311 on-track, CASE-310 breached, CASE-304 near-breach, CASE-309 on hold,
 *   CASE-308 reopened, CASE-307 closed met, CASE-306 / CASE-298 closed breached, CASE-299 not tracked,
 *   CASE-301 manual case (no linked alerts [4.1]), CASE-306 closed + false positive ([5] page).
 */
import { Route, Routes } from 'react-router-dom'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { CaseDetailsPage } from './CaseDetailsPage'
import { CasesListPage } from './CasesListPage'
import { CreateCasePage } from './CreateCasePage'

export function CasesRoutes() {
  return (
    <Routes>
      <Route index element={<CasesListPage />} />
      <Route path="new" element={<CreateCasePage />} />
      <Route path=":id" element={<CaseDetailsPage tab="comments" />} />
      <Route path=":id/attachments" element={<CaseDetailsPage tab="attachments" />} />
      <Route path=":id/timeline" element={<CaseDetailsPage tab="timeline" />} />
      <Route path=":id/audit-trail" element={<CaseDetailsPage tab="audit" />} />
      <Route path=":id/reasoning-trail" element={<CaseDetailsPage tab="reasoning" />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
