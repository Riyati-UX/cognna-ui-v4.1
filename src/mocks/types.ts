export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type Status = 'open' | 'in_progress' | 'pending' | 'on_hold' | 'completed' | 'closed'

export interface Case {
  id: string
  title: string
  severity: Severity
  status: Status
  alerts: number
  owner: string
  updatedAt: string
}

export interface User {
  id: string
  name: string
  email: string
  role: 'Admin' | 'Analyst' | 'Viewer'
  active: boolean
  lastSeen: string
}

export interface Kpi {
  id: string
  label: string
  value: number
  delta: number // % vs previous period, signed
  unit?: string
}

export interface Organization {
  id: string
  name: string
  type: 'MSSP' | 'Client'
  clientCount?: number // MSSP only: client orgs under it
  expired: boolean
  sector: string
  tags: string[]
  addedBy: { name: string; email: string }
  assets: number
}
