/** Dummy data for Discover › Unmanaged IPs (fictional networks, private / documentation IP ranges). */
export type IpProtocol = 'TCP' | 'UDP' | 'ICMP'

export interface UnmanagedIp {
  id: string
  ip: string
  /** ISO time the IP was last seen on the network. */
  lastSeen: string
  port: number | null
  network: string
  protocol: IpProtocol
  tags: string[]
  detectionSource: string
}

const now = Date.now()
const ago = (min: number) => new Date(now - min * 60_000).toISOString()

const networks = ['HQ-LAN', 'HQ-LAN', 'DC-Riyadh', 'DC-Riyadh', 'Branch-Jeddah', 'Branch-Jeddah', 'Guest-WiFi', 'Guest-WiFi']
const sources = [
  'APT39_develop',
  'APT30_develop',
  'APT35_develop',
  'Rule system binary proxy execution: Regsvr32',
  'Network sensor · span-02',
  'DHCP lease monitor',
]
const tagSets = [['False Positive'], ['True Positive'], ['False Positive'], ['False Positive'], ['True Positive'], ['Penetration Testing'], ['False Positive'], ['False Positive', 'Lab']]
const ports = [445, 3389, 22, 443, 445, 139, 80, 8080, 53, 161, 3306, 5900]
const minutes = [11, 120, 180, 300, 420, 1440, 2880, 4320]

const first: [string, IpProtocol][] = [
  ['10.20.14.37', 'TCP'],
  ['10.20.31.118', 'TCP'],
  ['172.16.4.52', 'TCP'],
  ['172.16.9.201', 'TCP'],
  ['192.168.10.44', 'UDP'],
  ['192.168.12.7', 'TCP'],
  ['10.40.2.19', 'TCP'],
  ['10.40.8.230', 'TCP'],
]

export const seedUnmanagedIps: UnmanagedIp[] = Array.from({ length: 46 }, (_, i) => {
  const [ip, protocol] =
    first[i] ??
    ([
      `${['10.20', '172.16', '192.168', '10.40'][i % 4]}.${(i * 7) % 60}.${(i * 37) % 250 + 2}`,
      (['TCP', 'TCP', 'UDP', 'ICMP'] as IpProtocol[])[i % 4],
    ] as [string, IpProtocol])
  return {
    id: `uip-${String(i + 1).padStart(3, '0')}`,
    ip,
    lastSeen: ago(minutes[i % 8] + Math.floor(i / 8) * 1440),
    port: protocol === 'ICMP' ? null : ports[i % ports.length],
    network: networks[i % 8],
    protocol,
    tags: i % 9 === 8 ? [] : tagSets[i % 8],
    detectionSource: sources[i < 8 ? [0, 1, 2, 3, 0, 1, 2, 0][i] : i % sources.length],
  }
})

export const ipTagPool = ['False Positive', 'True Positive', 'Penetration Testing', 'Lab', 'Printer', 'IoT', 'Shadow IT']

/** Last scan finished (Figma: "Last scanned: 28 Oct 2026, 03:40 PM"). */
export const lastScanned = ago(26)
