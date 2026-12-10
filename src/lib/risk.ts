/** Cognna risk score helpers (DS "Chart / Gauge" score policy). */
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'

/** Thresholds from the DS score policy ("Chart / Gauge"). */
export function riskLevel(score: number): RiskLevel {
  if (score >= 80) return 'critical'
  if (score >= 60) return 'high'
  if (score >= 30) return 'medium'
  return 'low'
}

export const riskLabel: Record<RiskLevel, string> = {
  low: 'Low Risk',
  medium: 'Mid Risk',
  high: 'High Risk',
  critical: 'Critical Risk',
}
