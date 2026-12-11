/** Dummy data for Settings › Manage Sensors (Figma section 87:3016). Read through `api.sensors` only. */

export type SensorTypeId = 'windows-endpoint' | 'mac-linux-endpoint' | 'kubernetes' | 'log-forwarder' | 'windows-server' | 'linux-server'

export type InstallTypeId = 'manual' | 'mass' | 'node' | 'cluster' | 'cluster-node'

export interface SensorVersion {
  id: string
  version: string
  status: 'active' | 'inactive'
  isDefault: boolean
  installType: InstallTypeId
  guide: string
  guideFile: { name: string; size: number } | null
  guideUrl: string
  scriptUrl: string
  scriptFile: { name: string; size: number } | null
  /** GPO file (mass installation) or manifest file (Kubernetes cluster). */
  extraUrl: string
  extraFile: { name: string; size: number } | null
  createdAt: string
}

/** One install row a MSSP / client user sees (Figma "Pattern / Sensors / Windows Endpoint" 87:5444). */
export interface InstallItem {
  id: string
  label: string
  kind: 'secret' | 'download'
  /** Secret value (copy) or file name (download). */
  value: string
}

export interface InstallSection {
  id: InstallTypeId
  title: string
  description: string
  videoUrl?: string
  items: InstallItem[]
}

export interface SensorType {
  id: SensorTypeId
  label: string
  /** Super user left column ("Manual installation", "Mass installation"…). */
  installTypes: { id: InstallTypeId; label: string; description?: string }[]
  /** MSSP / client view. */
  sections: InstallSection[]
}

const guideText = [
  'Download the installer that matches your operating system and copy it to the target machine.',
  'Open an elevated PowerShell (Run as administrator) and move to the folder that holds the installer.',
  'Run the script with your enrollment token: .\\install-cognna.ps1 -Token <your token>. The script checks the prerequisites, installs the agent service and registers it with your organization.',
  'Wait until the script prints "Sensor registered". The machine shows up under Assets within 5 minutes.',
  'To install on many machines at once, use the mass installation package with a Group Policy Object (GPO) and the configuration file from this page.',
  'If the sensor does not register, check that outbound HTTPS (443) to the Cognna ingestion endpoint is allowed and that the system clock is in sync.',
].join('\n\n')

const mass = {
  id: 'mass' as const,
  label: 'Mass installation',
  description: 'Deploy sensors at scale using Group Policy Objects (GPO). For more information, check out our Video Tutorial.',
}

export const sensorTypes: SensorType[] = [
  {
    id: 'windows-endpoint',
    label: 'Windows Endpoint',
    installTypes: [{ id: 'manual', label: 'Manual installation' }, mass],
    sections: [
      {
        id: 'manual',
        title: 'Manual Installation',
        description: 'Install Detect, Respond, or both on individual Windows machines using the provided PowerShell script.',
        videoUrl: 'https://example.com/videos/windows-endpoint-manual',
        items: [],
      },
      {
        id: 'mass',
        title: 'Mass Installation',
        description: '',
        items: [
          { id: 'token', label: 'Enrollment Token', kind: 'secret', value: 'cgn_enr_7f3a9c21b8e44d0f9a6e' },
          { id: 'config', label: 'Configuration file', kind: 'download', value: 'cognna-config.json' },
          { id: 'script', label: 'Script file', kind: 'download', value: 'install-cognna.ps1' },
        ],
      },
    ],
  },
  {
    id: 'mac-linux-endpoint',
    label: 'Mac & Linux Endpoint',
    installTypes: [{ id: 'manual', label: 'Manual installation' }],
    sections: [
      {
        id: 'manual',
        title: 'Manual Installation',
        description: 'Install the agent using the provided shell script to automatically select and install the appropriate package.',
        videoUrl: 'https://example.com/videos/mac-linux-endpoint',
        items: [
          { id: 'secret', label: 'Secret', kind: 'secret', value: 'cgn_sec_51d0e8a7c3f2' },
          { id: 'config', label: 'Configuration', kind: 'secret', value: 'tenant=mamlaka;region=me-central' },
        ],
      },
    ],
  },
  {
    id: 'kubernetes',
    label: 'Kubernetes',
    installTypes: [
      { id: 'node', label: 'Node installation' },
      { id: 'cluster', label: 'Cluster installation' },
    ],
    sections: [
      {
        id: 'node',
        title: 'Node Installation',
        description: 'Run the node agent as a DaemonSet so every node in the cluster reports to Cognna.',
        videoUrl: 'https://example.com/videos/kubernetes-node',
        items: [{ id: 'secret', label: 'Secret', kind: 'secret', value: 'cgn_k8s_0b9d77e1a4c5' }],
      },
      {
        id: 'cluster',
        title: 'Cluster Installation',
        description: 'Apply the manifest to install the cluster collector and its RBAC rules.',
        items: [
          { id: 'manifest', label: 'Manifest file', kind: 'download', value: 'cognna-collector.yaml' },
          { id: 'script', label: 'Script file', kind: 'download', value: 'install-cognna.sh' },
        ],
      },
    ],
  },
  {
    id: 'log-forwarder',
    label: 'Log Forwarder',
    installTypes: [{ id: 'manual', label: 'Manual installation' }],
    sections: [
      {
        id: 'manual',
        title: 'Manual Installation',
        description: 'Install the agent using the provided shell script to automatically select and install the appropriate package.',
        videoUrl: 'https://example.com/videos/log-forwarder',
        items: [
          { id: 'secret', label: 'Secret', kind: 'secret', value: 'cgn_lf_c2e91f06db83' },
          { id: 'config', label: 'Configuration', kind: 'secret', value: 'syslog_port=514;tls=true' },
        ],
      },
    ],
  },
  {
    id: 'windows-server',
    label: 'Windows Server',
    installTypes: [{ id: 'manual', label: 'Manual installation' }, mass],
    sections: [
      {
        id: 'manual',
        title: 'Manual Installation',
        description: 'Install the agent using the provided shell script to automatically select and install the appropriate package.',
        videoUrl: 'https://example.com/videos/windows-server',
        items: [
          { id: 'secret', label: 'Secret', kind: 'secret', value: 'cgn_ws_9a8b7c6d5e4f' },
          { id: 'config', label: 'Configuration', kind: 'secret', value: 'tenant=mamlaka;role=server' },
        ],
      },
    ],
  },
  {
    id: 'linux-server',
    label: 'Linux Server',
    installTypes: [{ id: 'manual', label: 'Manual installation' }],
    sections: [
      {
        id: 'manual',
        title: 'Manual Installation',
        description: 'Install the agent using the provided shell script to automatically select and install the appropriate package.',
        videoUrl: 'https://example.com/videos/linux-server',
        items: [
          { id: 'secret', label: 'Secret', kind: 'secret', value: 'cgn_ls_3f4e5d6c7b8a' },
          { id: 'config', label: 'Configuration', kind: 'secret', value: 'tenant=mamlaka;distro=auto' },
        ],
      },
    ],
  },
]

const statuses: SensorVersion['status'][] = ['active', 'inactive', 'active', 'active', 'inactive', 'inactive', 'active', 'active', 'inactive', 'active', 'active']

function makeVersions(type: SensorType, seed: number): SensorVersion[] {
  return type.installTypes.flatMap((it, j) => {
    const n = type.id === 'log-forwarder' ? 3 : 11 - j * 2 - (seed % 3)
    return Array.from({ length: n }, (_, i) => ({
      id: `${type.id}-${it.id}-${i + 1}`,
      version: i === 0 ? `V1.${(23 - seed).toString().padStart(3, '0')}` : `V1.${(20 - i).toString().padStart(2, '0')}.${(seed * 7 + i * 13) % 90}`,
      status: i === 0 ? 'active' : statuses[(i + seed) % statuses.length],
      isDefault: i === 0,
      installType: it.id,
      guide: guideText,
      guideFile: { name: `Installation Guide ${type.label} V1.${2 + (i % 3)}.pdf`, size: 2_400_000 },
      guideUrl: '',
      scriptUrl: `https://downloads.cognna.example/sensors/${type.id}/v${i + 1}/install.${type.id.includes('windows') ? 'ps1' : 'sh'}`,
      scriptFile: null,
      extraUrl: it.id === 'cluster' ? `https://downloads.cognna.example/sensors/kubernetes/v${i + 1}/collector.yaml` : '',
      extraFile: it.id === 'mass' ? { name: `Cognna-1.0.${i}-Windows.zip`, size: 2_400_000 } : null,
      createdAt: new Date(Date.UTC(2026, 10 - i, 28 - i)).toISOString(),
    }))
  })
}

export const sensorVersions: Record<SensorTypeId, SensorVersion[]> = Object.fromEntries(
  sensorTypes.map((t, i) => [t.id, makeVersions(t, i)]),
) as Record<SensorTypeId, SensorVersion[]>
