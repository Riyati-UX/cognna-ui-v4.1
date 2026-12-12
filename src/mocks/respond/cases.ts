/**
 * Fake API for Respond › Case Management (api.cases). Data in ./casesData.
 * Reads honour ?state=loading|empty|error and ?delay=; writes use mutate() and fail on the flags below.
 *   ?save=error      every case write (status, severity, edit, hold, close, delete, comments, tags …)
 *   ?create=error    Create case fails ("Couldn’t create the case" toast, details kept)
 *   ?generate=error  AI description / summary generation fails
 */
import { mutate, respond, param, wait } from '../respond'
import { currentRole, currentUser } from '../session'
import type { Severity } from '../types'
import {
  CLIENT_ORG,
  allTags,
  analysts,
  casesSeed,
  fullSummary,
  reasoningTrail,
  seedAttachments,
  seedAudit,
  seedComments,
  seedLinkedAlerts,
  seedTimeline,
  threats,
  slaTarget,
  type CaseComment,
  type CaseFile,
  type CaseRecord,
  type CaseStatus,
  type TimelineEvent,
} from './casesData'

export * from './casesData'

let cases: CaseRecord[] = structuredClone(casesSeed)
const comments = new Map<string, CaseComment[]>()
const files = new Map<string, CaseFile[]>()
const timeline = new Map<string, TimelineEvent[]>()
let tags = [...allTags]
let nextId = 5204

const visible = () => (currentRole() === 'client' ? cases.filter((c) => c.org === CLIENT_ORG) : cases)
const find = (id: string) => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(`${id} doesn’t exist or was deleted.`)
  return c
}
const now = () => new Date().toISOString()
const commentsOf = (id: string) => {
  if (!comments.has(id)) comments.set(id, seedComments(id))
  return comments.get(id)!
}
const filesOf = (id: string) => {
  if (!files.has(id)) files.set(id, seedAttachments(id))
  return files.get(id)!
}
const timelineOf = (c: CaseRecord) => {
  if (!timeline.has(c.id)) timeline.set(c.id, seedTimeline(c))
  return timeline.get(c.id)!
}
const log = (c: CaseRecord, e: Omit<TimelineEvent, 'id' | 'at' | 'actor' | 'actorRole'>) => {
  timelineOf(c).unshift({ ...e, id: `t${Date.now()}`, at: 'Just now', actor: currentUser.fullName, actorRole: 'SOC Lead · L3' })
  c.updatedAt = now()
}

export interface NewCaseInput {
  org: string
  title: string
  description: string
  threats: string[]
  assignee?: string
  severity?: Severity
  tags: string[]
  files: string[]
  fromThreat?: string
}

export const casesApi = {
  list: () => respond(visible(), []),
  get: (id: string) => {
    // Client users only see their own organisation's cases (same rule as the list).
    const c = visible().find((x) => x.id === id)
    return c ? respond(c, c) : wait().then(() => Promise.reject(new Error(`${id} doesn’t exist, was deleted, or isn’t shared with your organization.`)))
  },
  analysts: () => respond(analysts, analysts),
  threats: () => respond(threats, threats),
  tags: () => respond(tags, tags),
  comments: (id: string) => respond(commentsOf(id), []),
  attachments: (id: string) => respond(filesOf(id), []),
  timeline: (id: string) => respond(timelineOf(find(id)), []),
  audit: () => respond(seedAudit(), []),
  linkedAlerts: (id: string) => respond(seedLinkedAlerts(find(id)), []),
  reasoning: () => respond(reasoningTrail, reasoningTrail),
  fullSummary: () => respond(fullSummary, []),

  update: (id: string, patch: Partial<CaseRecord>) =>
    mutate(() => {
      const c = find(id)
      if (patch.severity && patch.severity !== c.severity) log(c, { kind: 'severity', title: 'Severity changed', from: c.severity, to: patch.severity })
      if (patch.status && patch.status !== c.status) log(c, { kind: 'status', title: 'Status changed', body: `${c.status} → ${patch.status}` })
      if (patch.assignee && patch.assignee !== c.assignee) log(c, { kind: 'assigned', title: 'Case assigned', body: `Assigned to ${patch.assignee}` })
      if (patch.threats) log(c, { kind: 'threats', title: 'Threats updated', body: patch.threats.join(', ') })
      if (patch.severity) c.sla.targetMin = slaTarget[patch.severity]
      Object.assign(c, patch)
      return c
    }),
  setStatus: (id: string, status: CaseStatus) =>
    mutate(() => {
      const c = find(id)
      log(c, { kind: 'status', title: 'Status changed', body: `→ ${status}` })
      const wasLocked = c.status === 'on_hold' || c.status === 'closed'
      if (status === 'on_hold' || status === 'closed') c.sla = { ...c.sla, kind: status === 'closed' ? 'met' : 'hold', mttrMin: c.sla.mttrMin ?? c.sla.elapsedMin }
      else if (wasLocked) c.sla = { ...c.sla, kind: c.sla.mttrMin ? 'reopened' : 'on_track' }
      c.status = status
      if (status !== 'closed') c.closedAt = undefined
      return c
    }),
  hold: (id: string, reason: string, assignee?: string) =>
    mutate(() => {
      const c = find(id)
      log(c, { kind: 'status', title: 'Case on hold', body: reason })
      c.status = 'on_hold'
      c.sla = { ...c.sla, kind: 'hold', mttrMin: c.sla.mttrMin ?? c.sla.elapsedMin, holdMin: c.sla.holdMin ?? 0 }
      if (assignee) c.assignee = assignee
      return c
    }),
  close: (id: string, reason: string, root: string, comment?: string) =>
    mutate(() => {
      const c = find(id)
      log(c, { kind: 'status', title: 'Case closed', body: `${reason} · ${root}` })
      c.status = 'closed'
      c.closedAt = now()
      c.close = { reason, root, comment }
      c.resolution = comment || `${reason} · ${root}`
      c.sla = { ...c.sla, kind: c.sla.kind === 'breached' ? 'closed_breached' : c.sla.kind === 'not_tracked' ? 'not_tracked' : 'met', mttrMin: c.sla.mttrMin ?? c.sla.elapsedMin }
      return c
    }),
  deleteResolution: (id: string) =>
    mutate(() => {
      const c = find(id)
      c.resolution = undefined
      c.close = undefined
      c.closedAt = undefined
      c.status = 'in_progress'
      c.sla = { ...c.sla, kind: 'reopened' }
      log(c, { kind: 'status', title: 'Resolution description deleted', body: 'Closed → In progress' })
      return c
    }),
  remove: (id: string) =>
    mutate(() => {
      find(id)
      cases = cases.filter((c) => c.id !== id)
      return true
    }),
  markFalsePositive: (id: string, reason: string, on = true) =>
    mutate(() => {
      const c = find(id)
      c.falsePositive = on ? { by: currentUser.fullName, at: 'Just now', reason } : undefined
      if (on && !c.tags.includes('False Positive')) c.tags = ['False Positive', ...c.tags]
      if (!on) c.tags = c.tags.filter((t) => t !== 'False Positive')
      return c
    }),
  setWatching: (id: string, on: boolean) =>
    mutate(() => {
      const c = find(id)
      c.watching = on
      c.watchers = on ? [currentUser.fullName, ...c.watchers.filter((w) => w !== currentUser.fullName)] : c.watchers.filter((w) => w !== currentUser.fullName)
      return c
    }),
  addWatcher: (id: string, email: string) =>
    mutate(() => {
      const c = find(id)
      const a = analysts.find((x) => x.email === email)
      c.watchers = [a?.name ?? email, ...c.watchers]
      return c
    }),
  createTag: (name: string) =>
    mutate(() => {
      tags = [...tags, name]
      return name
    }),

  addComment: (id: string, text: string, attached: string[]) =>
    mutate(() => {
      const c: CaseComment = {
        id: `${id}-c${Date.now()}`,
        caseId: id,
        author: currentUser.fullName,
        email: 'ahmed.sami@cognna.example',
        initials: currentUser.initials,
        at: now(),
        text,
        files: attached.map((n, i) => ({ id: `nf${Date.now()}${i}`, name: n, type: n.toLowerCase().endsWith('pdf') ? 'PDF' : 'PNG', size: '512 KB', uploader: 'Ahmed.S', at: 'Just now' })),
      }
      commentsOf(id).unshift(c)
      log(find(id), { kind: 'comment', title: 'Comment added', body: text })
      return c
    }),
  editComment: (id: string, commentId: string, text: string) =>
    mutate(() => {
      const c = commentsOf(id).find((x) => x.id === commentId)!
      c.text = text
      return c
    }),
  deleteComment: (id: string, commentId: string) =>
    mutate(() => {
      comments.set(id, commentsOf(id).filter((x) => x.id !== commentId))
      return true
    }),
  deleteFile: (id: string, fileId: string) =>
    mutate(() => {
      files.set(id, filesOf(id).filter((x) => x.id !== fileId))
      comments.set(id, commentsOf(id).map((c) => ({ ...c, files: c.files?.filter((f) => f.id !== fileId) })))
      return true
    }),

  summarize: (id: string) =>
    mutate(() => {
      const c = find(id)
      c.summary = `${c.title}: ${c.threats.length} linked threat(s) on ${c.org}. Cognna AI correlated the alerts to one activity on WIN-FIN-0231 and recommends isolating the host and rotating the svc-fin-app credentials.`
      return c
    }, 'generate', 1600),
  generateDescription: (threatIds: string[]) =>
    mutate(() => {
      const ts = threats.filter((t) => threatIds.includes(t.id))
      return `Cognna AI linked ${ts.length || 'the selected'} threat(s): ${ts.map((t) => `${t.id} (${t.title})`).join('; ') || 'none yet'}. The activity started on a finance workstation and moved to a server within 4 minutes. Recommended: isolate the host, block the C2 IP and reset the affected credentials.`
    }, 'generate', 1600),
  feedback: () => mutate(() => true),

  create: (input: NewCaseInput) =>
    mutate(() => {
      const id = `CASE-${nextId++}`
      const sev = input.severity ?? 'medium'
      const c: CaseRecord = {
        id,
        title: input.title,
        description: input.description,
        status: 'open',
        severity: sev,
        sla: { kind: 'on_track', targetMin: slaTarget[sev], elapsedMin: 0 },
        org: input.org,
        createdBy: currentUser.fullName,
        assignee: input.assignee,
        createdAt: now(),
        updatedAt: now(),
        threats: input.threats,
        assets: ['ast-001'],
        hunts: [],
        tags: input.tags,
        watchers: [currentUser.fullName],
        watching: true,
        manual: input.threats.length === 0,
        summary: null,
        verdict: input.fromThreat
          ? { threat: input.fromThreat, disposition: 'Confirmed Incident', action: 'CREATE CASE', decision: 'Confirmed as proposed', approvedBy: currentUser.fullName, at: 'Just now' }
          : undefined,
      }
      cases = [c, ...cases]
      files.set(id, input.files.map((n, i) => ({ id: `${id}-a${i}`, name: n, type: n.toLowerCase().endsWith('pdf') ? 'PDF' : 'PNG', size: '512 KB', uploader: 'Ahmed.S', at: 'Just now' })))
      return c
    }, 'create'),
  addThreats: (id: string, threatIds: string[]) =>
    mutate(() => {
      const c = find(id)
      c.threats = [...new Set([...c.threats, ...threatIds])]
      log(c, { kind: 'threats', title: 'Threats linked', body: threatIds.join(', ') })
      return c
    }),
  /** Simulates the AI PDF export (?pdf=error fails). */
  exportPdf: async () => {
    await wait(2400)
    if (param('pdf') === 'error') throw new Error('Failed Reason: “The summary service timed out”')
    return true
  },
}
