/** Detect › Overview dummy data. Values are for "Last 7 days" and scale with the date range. */
export type DetectRangeId = 'today' | '24h' | '7d' | '30d' | 'custom'
export interface DetectRange {
  id: DetectRangeId
  label: string
  /** Custom range (ISO dates). */
  from?: string
  to?: string
}

export const presetRanges: DetectRange[] = [
  { id: 'today', label: 'Today' },
  { id: '24h', label: 'Last 24 hours' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
]

export function rangeDays(r: DetectRange) {
  if (r.id === 'custom' && r.from && r.to) return Math.max(1, Math.round((new Date(r.to).getTime() - new Date(r.from).getTime()) / 86_400_000) + 1)
  return { today: 0.6, '24h': 1, '7d': 7, '30d': 30, custom: 7 }[r.id]
}
export const rangeScale = (r: DetectRange) => rangeDays(r) / 7
/** Start of the range in ms (for filtering threats by timestamp). */
export function rangeStart(r: DetectRange) {
  if (r.id === 'custom' && r.from) return new Date(r.from).getTime()
  const now = Date.now()
  if (r.id === 'today') return new Date(new Date().toDateString()).getTime()
  return now - rangeDays(r) * 86_400_000
}
export function rangeEnd(r: DetectRange) {
  if (r.id === 'custom' && r.to) return new Date(r.to).getTime() + 86_399_999
  return Date.now() + 60_000
}

export const overviewBase = {
  observed: { total: 124, delta: -5.14 },
  bySeverity: [
    { key: 'low', label: 'Low', value: 50 },
    { key: 'medium', label: 'Medium', value: 41 },
    { key: 'high', label: 'High', value: 23 },
    { key: 'critical', label: 'Critical', value: 14 },
    { key: 'custom', label: 'Custom', value: 62 },
  ],
  trend: [44, 52, 71, 66, 78, 74, 92, 63, 81, 95, 88, 101, 97, 89],
  openClosed: { open: 3540, closed: 1401 },
  hostTypeKeys: [
    { key: 'linux', label: 'Linux server', color: 'var(--chart-5)' },
    { key: 'windows', label: 'Windows server', color: 'var(--chart-4)' },
    { key: 'database', label: 'Database', color: 'var(--chart-6)' },
    { key: 'web', label: 'Web server', color: 'var(--chart-7)' },
  ],
  hostTypes: [
    [42, 30, 20, 13],
    [20, 15, 24, 12],
    [58, 26, 14, 6],
    [14, 22, 34, 50],
    [50, 34, 16, 14],
    [14, 10, 20, 32],
    [8, 14, 26, 38],
  ],
  mitre: [
    { label: 'Credential Access', value: 1502 },
    { label: 'Initial Access', value: 1180 },
    { label: 'Execution', value: 921 },
    { label: 'Privilege Escalation', value: 640 },
    { label: 'Defense Evasion', value: 388 },
    { label: 'Command & Control', value: 214 },
  ],
  /** Threat origins for the Threats Intelligence map (country name = world map name). */
  origins: [
    { country: 'Brazil', count: 412 },
    { country: 'Russia', count: 286 },
    { country: 'China', count: 241 },
    { country: 'Iran', count: 133 },
    { country: 'United States of America', count: 97 },
    { country: 'Netherlands', count: 64 },
    { country: 'Nigeria', count: 41 },
    { country: 'Romania', count: 38 },
    { country: 'India', count: 26 },
    { country: 'Germany', count: 19 },
  ],
  relevant: {
    actors: 3540,
    reports: 3540,
    items: [
      { id: 'ti-1', title: 'APT39 credential phishing campaign', severity: 'low' as const },
      { id: 'ti-2', title: 'Emotet loader distribution wave', severity: 'medium' as const },
      { id: 'ti-3', title: 'Log4Shell exploitation attempts', severity: 'info' as const, custom: true },
      { id: 'ti-4', title: 'LockBit 3.0 ransomware activity', severity: 'high' as const },
      { id: 'ti-5', title: 'BlackCat affiliate intrusion set', severity: 'high' as const },
      { id: 'ti-6', title: 'SocGholish fake-update drive-by', severity: 'medium' as const },
      { id: 'ti-7', title: 'Qakbot email thread hijacking', severity: 'medium' as const },
    ],
  },
  feed: [
    { id: 'f1', liked: 'Mohammed R liked', time: '3h', text: 'New IOC set published: 14 C2 domains tied to the APT39 phishing wave now block automatically across your tenants.', comments: 46, reposts: 18, likes: 363 },
    { id: 'f2', liked: 'Mohammed R liked', time: '3h', text: 'LockBit 3.0 affiliates are abusing exposed RDP on finance servers. Check your Unmanaged IPs for open 3389.', comments: 46, reposts: 18, likes: 363 },
    { id: 'f3', liked: 'Mohammed R liked', time: '3h', text: 'Advisory: CVE-2024-3400 exploitation seen in the region. Patch PAN-OS gateways and review VPN logs.', comments: 46, reposts: 18, likes: 363 },
    { id: 'f4', time: '3h', text: 'Weekly threat brief is out — top 5 campaigns targeting GCC banks this week.', comments: 46, reposts: 18, likes: 363 },
  ],
}
