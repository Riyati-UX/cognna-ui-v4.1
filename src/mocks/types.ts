export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type Status = 'open' | 'in_progress' | 'pending' | 'on_hold' | 'completed' | 'closed'

export interface Alert {
  id: string
  title: string
  severity: Severity
  status: Status
  source: string
  asset: string
  assignee: string | null
  createdAt: string // ISO
}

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
