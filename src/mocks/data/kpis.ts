import type { Kpi } from '../types'

export const kpis: Kpi[] = [
  { id: 'open-alerts', label: 'Open alerts', value: 128, delta: 12.4 },
  { id: 'critical', label: 'Critical alerts', value: 7, delta: -22.0 },
  { id: 'mttr', label: 'Mean time to respond', value: 42, delta: -8.1, unit: 'min' },
  { id: 'cases', label: 'Active cases', value: 19, delta: 3.0 },
]
