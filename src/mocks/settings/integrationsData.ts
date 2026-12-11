/**
 * Dummy data for Settings › Integrations (Figma page 1:15483, catalog section 129:22675).
 * Logos are monogram tiles (vendor initials on the vendor tone) — no external images.
 */
import type { Tone } from '@/components/ui/Badge'

export type IntegrationCategory = 'Security' | 'Cloud Logs' | 'Others'

export interface Vendor {
  id: string
  name: string
  /** 1–3 letters shown on the logo tile. */
  mono: string
  tone: Tone
  /** Label of the account / project field in the Connect panel. */
  accountLabel: string
}

export interface Integration {
  id: string
  name: string
  vendor: Vendor
  category: IntegrationCategory
  description: string
  /** Self-Service = the client connects it alone; otherwise Cognna activates it on request. */
  selfService: boolean
  /** Scopes offered in the Connect panel (Advanced options). */
  scopes: string[]
}

export type ConnectionStatus = 'Connected' | 'Initializing' | 'Warning' | 'Disconnected'

export interface Connection {
  id: string
  integrationId: string
  name: string
  description: string
  accountId: string
  owner: { name: string; email: string }
  sourceType: string
  connectedOn: string
  lastUpdate: string
  status: ConnectionStatus
  scopes: string[]
}

export interface ActivationRequest {
  integrationId: string
  requestedOn: string
}

const V = (
  id: string,
  name: string,
  mono: string,
  tone: Tone,
  accountLabel = 'Project Id',
): Vendor => ({ id, name, mono, tone, accountLabel })

export const vendors = {
  aws: V('aws', 'AWS', 'aws', 'orange', 'Account Id'),
  gcp: V('gcp', 'Google Cloud', 'GC', 'blue', 'Project Id'),
  alibaba: V('alibaba', 'Alibaba Cloud', '[-]', 'orange', 'Account Id'),
  azure: V('azure', 'Microsoft Azure', 'Az', 'blue', 'Tenant Id'),
  m365: V('m365', 'Microsoft 365', 'M', 'orange', 'Tenant Id'),
  oci: V('oci', 'Oracle Cloud', 'OC', 'red', 'Tenancy OCID'),
  paloalto: V('paloalto', 'Palo Alto Networks', 'PA', 'orange', 'Host'),
  fortinet: V('fortinet', 'Fortinet', 'F', 'red', 'Host'),
  cisco: V('cisco', 'Cisco', 'C', 'cyan', 'Host'),
  checkpoint: V('checkpoint', 'Check Point', 'CP', 'violet', 'Host'),
  crowdstrike: V('crowdstrike', 'CrowdStrike', 'CS', 'red', 'Client Id'),
  sentinelone: V('sentinelone', 'SentinelOne', 'S1', 'violet', 'Console URL'),
  defender: V('defender', 'Microsoft Defender', 'MD', 'blue', 'Tenant Id'),
  sophos: V('sophos', 'Sophos', 'S', 'blue', 'Tenant Id'),
  trend: V('trend', 'Trend Micro', 'TM', 'red', 'Region'),
  okta: V('okta', 'Okta', 'O', 'blue', 'Org URL'),
  cloudflare: V('cloudflare', 'Cloudflare', 'CF', 'orange', 'Zone Id'),
  zscaler: V('zscaler', 'Zscaler', 'Z', 'blue', 'Cloud name'),
  gws: V('gws', 'Google Workspace', 'G', 'green', 'Customer Id'),
  github: V('github', 'GitHub', 'GH', 'gray', 'Organization'),
  gitlab: V('gitlab', 'GitLab', 'GL', 'orange', 'Group'),
  atlassian: V('atlassian', 'Atlassian', 'A', 'blue', 'Site URL'),
  slack: V('slack', 'Slack', 'S', 'violet', 'Workspace Id'),
  k8s: V('k8s', 'Kubernetes', 'K8s', 'blue', 'Cluster name'),
  linux: V('linux', 'Linux', 'Lx', 'yellow', 'Host'),
  windows: V('windows', 'Windows', 'Win', 'cyan', 'Host'),
  f5: V('f5', 'F5', 'F5', 'red', 'Host'),
  imperva: V('imperva', 'Imperva', 'Im', 'blue', 'Account Id'),
  proofpoint: V('proofpoint', 'Proofpoint', 'P', 'blue', 'Principal'),
  mimecast: V('mimecast', 'Mimecast', 'Mc', 'blue', 'Region'),
  tenable: V('tenable', 'Tenable', 'T', 'cyan', 'Access key'),
  qualys: V('qualys', 'Qualys', 'Q', 'red', 'Platform URL'),
  duo: V('duo', 'Cisco Duo', 'D', 'green', 'API hostname'),
  cyberark: V('cyberark', 'CyberArk', 'CA', 'blue', 'Tenant URL'),
  servicenow: V('servicenow', 'ServiceNow', 'SN', 'green', 'Instance URL'),
  vmware: V('vmware', 'VMware', 'VM', 'gray', 'vCenter host'),
  netskope: V('netskope', 'Netskope', 'N', 'blue', 'Tenant URL'),
  jamf: V('jamf', 'Jamf', 'J', 'gray', 'Instance URL'),
} satisfies Record<string, Vendor>

const AWS_SCOPES = [
  'Collect CloudTrail logs',
  'Collect VPC Flow logs',
  'Collect ELB logs',
  'Collect WAF logs',
  'Collect GuardDuty findings',
]
const GCP_SCOPES = [
  'Collect audit logs',
  'Collect firewall logs',
  'Collect VPC Flow logs',
  'Collect DNS logs',
  'Collect load balancing logs',
]
const GENERIC = ['Collect security events', 'Collect audit logs', 'Collect alerts']

type Row = [
  name: string,
  vendor: Vendor,
  category: IntegrationCategory,
  description: string,
  selfService?: boolean,
  scopes?: string[],
]

const rows: Row[] = [
  [
    'AWS ELB Logs',
    vendors.aws,
    'Cloud Logs',
    'AWS Elastic Load Balancer access logs capturing every request routed through your ALB/ELB, useful for detecting scanning, DDoS patterns, and backend errors. (Receive logs via TCP)',
    true,
    AWS_SCOPES,
  ],
  [
    'GCP DNS Logs',
    vendors.gcp,
    'Cloud Logs',
    'Google Cloud DNS query logs rehydrated from Cloud Storage, for spotting DNS tunneling, malware beaconing, and suspicious domain lookups.',
    false,
    GCP_SCOPES,
  ],
  [
    'Alibaba Audit Logs',
    vendors.alibaba,
    'Cloud Logs',
    'Alibaba Cloud ActionTrail audit logs — track every API call and console action across your Alibaba Cloud account to spot unauthorized changes and policy violations. (Receive logs via TCP)',
    true,
  ],
  [
    'GCP K8S Container Logs',
    vendors.gcp,
    'Cloud Logs',
    'Container-level logs from GKE workloads, giving visibility into application behavior and errors running inside your Kubernetes containers. (Receive telemetry data from Google Cloud Pub/Sub subscriptions)',
    false,
    GCP_SCOPES,
  ],
  [
    'AWS WAF Logs',
    vendors.aws,
    'Cloud Logs',
    'AWS WAF logs showing which requests were allowed, blocked, or rate-limited at the edge, helping you tune rules and catch web application attacks. (Receive logs via TCP)',
    false,
    AWS_SCOPES,
  ],
  [
    'GCP Firewall Logs',
    vendors.gcp,
    'Cloud Logs',
    'Google Cloud VPC Firewall logs showing allowed and denied connections, so you can detect scanning, misconfigured rules, and unexpected access paths. (Receive telemetry data from Google Cloud Pub/Sub subscriptions)',
    true,
    GCP_SCOPES,
  ],
  [
    'Alibaba WAF Logs',
    vendors.alibaba,
    'Cloud Logs',
    'Alibaba Cloud WAF logs showing blocked and flagged web requests, helping you catch SQL injection, XSS, and other application-layer attacks against your Alibaba-hosted apps. (Receive logs via TCP)',
    false,
  ],
  [
    'GCP K8S Node Logs',
    vendors.gcp,
    'Cloud Logs',
    'Node-level logs from GKE worker nodes, useful for spotting host-level issues, resource exhaustion, and node compromise. (Receive telemetry data from Google Cloud Pub/Sub subscriptions)',
    false,
    GCP_SCOPES,
  ],
  [
    'AWS CloudTrail',
    vendors.aws,
    'Cloud Logs',
    'Every API call made in your AWS accounts, including the identity, source IP and parameters — the base for detecting privilege escalation and unusual console access.',
    true,
    AWS_SCOPES,
  ],
  [
    'AWS VPC Flow Logs',
    vendors.aws,
    'Cloud Logs',
    'Accepted and rejected IP traffic for your VPC network interfaces, used to spot lateral movement, data exfiltration and port scans.',
    true,
    AWS_SCOPES,
  ],
  [
    'AWS GuardDuty',
    vendors.aws,
    'Security',
    'Threat findings from Amazon GuardDuty enriched and correlated with your other telemetry, so you can triage cloud threats in one place.',
    true,
    AWS_SCOPES,
  ],
  [
    'AWS Security Hub',
    vendors.aws,
    'Security',
    'Aggregated security findings and compliance checks from AWS Security Hub across all your linked accounts and regions.',
    false,
    AWS_SCOPES,
  ],
  [
    'AWS S3 Access Logs',
    vendors.aws,
    'Cloud Logs',
    'Server access logs for your S3 buckets — detect public exposure, mass downloads and access from unexpected locations. (Receive logs via TCP)',
    true,
    AWS_SCOPES,
  ],
  [
    'AWS Route 53 Resolver Logs',
    vendors.aws,
    'Cloud Logs',
    'DNS queries made by resources in your VPCs, used to catch DNS tunneling and connections to known-malicious domains.',
    false,
    AWS_SCOPES,
  ],
  [
    'AWS EKS Audit Logs',
    vendors.aws,
    'Cloud Logs',
    'Kubernetes control-plane audit logs from Amazon EKS clusters, for spotting risky RBAC changes and exec into pods.',
    false,
    AWS_SCOPES,
  ],
  [
    'GCP Audit Logs',
    vendors.gcp,
    'Cloud Logs',
    'Admin activity and data access audit logs from Google Cloud, exported from Cloud Logging to a Pub/Sub topic sink.',
    true,
    GCP_SCOPES,
  ],
  [
    'GCP VPC Flow Logs',
    vendors.gcp,
    'Cloud Logs',
    'Sampled network flows to and from VM instances, used to detect lateral movement and unusual egress. (Receive telemetry data from Google Cloud Pub/Sub subscriptions)',
    true,
    GCP_SCOPES,
  ],
  [
    'GCP Load Balancing Logs',
    vendors.gcp,
    'Cloud Logs',
    'HTTP(S) load balancer request logs for spotting scanning, credential stuffing and backend errors.',
    false,
    GCP_SCOPES,
  ],
  [
    'GCP Security Command Center',
    vendors.gcp,
    'Security',
    'Findings from Security Command Center, including misconfigurations, vulnerabilities and active threats in your projects.',
    false,
    GCP_SCOPES,
  ],
  [
    'Alibaba VPC Flow Logs',
    vendors.alibaba,
    'Cloud Logs',
    'Traffic records for Alibaba Cloud elastic network interfaces, for detecting scans and unexpected connections. (Receive logs via TCP)',
    false,
  ],
  [
    'Alibaba SLB Logs',
    vendors.alibaba,
    'Cloud Logs',
    'Server Load Balancer access logs for spotting abusive clients, scanning and error spikes. (Receive logs via TCP)',
    true,
  ],
  [
    'Alibaba Security Center',
    vendors.alibaba,
    'Security',
    'Alerts and vulnerability findings from Alibaba Cloud Security Center, correlated with your other sources.',
    false,
  ],
  [
    'Azure Activity Logs',
    vendors.azure,
    'Cloud Logs',
    'Subscription-level events in Azure — resource changes, role assignments and service health — streamed through Event Hubs.',
    true,
  ],
  [
    'Azure Entra ID Sign-in Logs',
    vendors.azure,
    'Cloud Logs',
    'Interactive and non-interactive sign-ins with risk details, used to detect impossible travel, MFA fatigue and password spraying.',
    true,
  ],
  [
    'Azure Entra ID Audit Logs',
    vendors.azure,
    'Cloud Logs',
    'Directory changes such as user, group and application updates, for spotting persistence and privilege escalation.',
    true,
  ],
  [
    'Azure NSG Flow Logs',
    vendors.azure,
    'Cloud Logs',
    'Network Security Group flow logs showing allowed and denied traffic across your virtual networks.',
    false,
  ],
  [
    'Azure Key Vault Logs',
    vendors.azure,
    'Cloud Logs',
    'Access to secrets, keys and certificates in Key Vault — catch unusual reads and deletions.',
    false,
  ],
  [
    'Azure Firewall Logs',
    vendors.azure,
    'Cloud Logs',
    'Application and network rule hits from Azure Firewall, including threat-intelligence based filtering.',
    false,
  ],
  [
    'Azure AKS Audit Logs',
    vendors.azure,
    'Cloud Logs',
    'Kubernetes audit logs from Azure Kubernetes Service clusters for detecting risky API activity.',
    false,
  ],
  [
    'Microsoft 365 Audit Logs',
    vendors.m365,
    'Cloud Logs',
    'Unified audit log from Exchange, SharePoint, OneDrive and Teams — mailbox rules, file sharing and admin actions.',
    true,
  ],
  [
    'Microsoft Defender for Endpoint',
    vendors.defender,
    'Security',
    'Alerts and device events from Defender for Endpoint, including process, network and file activity.',
    true,
  ],
  [
    'Microsoft Defender for Office 365',
    vendors.defender,
    'Security',
    'Phishing, malware and impersonation detections on email and collaboration content.',
    false,
  ],
  [
    'Microsoft Defender for Cloud',
    vendors.defender,
    'Security',
    'Security alerts and recommendations across Azure, AWS and GCP workloads.',
    false,
  ],
  [
    'Microsoft Sentinel Incidents',
    vendors.defender,
    'Security',
    'Incidents and alerts raised in Microsoft Sentinel, synced both ways with Cognna cases.',
    false,
  ],
  [
    'Oracle Cloud Audit Logs',
    vendors.oci,
    'Cloud Logs',
    'API calls made against your OCI tenancy, for detecting unauthorized changes and risky console actions.',
    false,
  ],
  [
    'Oracle Cloud VCN Flow Logs',
    vendors.oci,
    'Cloud Logs',
    'Virtual Cloud Network flow logs for detecting scanning and unexpected egress.',
    false,
  ],
  [
    'Palo Alto - Panorama',
    vendors.paloalto,
    'Security',
    'The Panorama integration collects traffic, threat, URL and system logs from every managed firewall through one syslog forwarder.',
    true,
  ],
  [
    'Palo Alto - NGFW',
    vendors.paloalto,
    'Security',
    'Traffic, threat and WildFire logs from Palo Alto Networks next-generation firewalls. (Receive logs via TCP)',
    true,
  ],
  [
    'Palo Alto - Cortex XDR',
    vendors.paloalto,
    'Security',
    'Incidents and alerts from Cortex XDR with endpoint, network and cloud context.',
    false,
  ],
  [
    'Palo Alto - Prisma Access',
    vendors.paloalto,
    'Security',
    'SASE traffic and threat logs from remote networks and mobile users.',
    false,
  ],
  [
    'Fortinet FortiGate',
    vendors.fortinet,
    'Security',
    'Traffic, UTM and event logs from FortiGate firewalls for intrusion, malware and policy violation detection. (Receive logs via TCP)',
    true,
  ],
  [
    'Fortinet FortiWeb',
    vendors.fortinet,
    'Security',
    'Web application firewall attack and traffic logs from FortiWeb.',
    false,
  ],
  [
    'Fortinet FortiMail',
    vendors.fortinet,
    'Security',
    'Email security logs covering spam, phishing and malware verdicts.',
    false,
  ],
  [
    'Fortinet FortiEDR',
    vendors.fortinet,
    'Security',
    'Endpoint detections and blocked events from FortiEDR.',
    false,
  ],
  [
    'Cisco ASA',
    vendors.cisco,
    'Security',
    'Connection, VPN and threat logs from Cisco ASA firewalls. (Receive logs via TCP)',
    true,
  ],
  [
    'Cisco Firepower',
    vendors.cisco,
    'Security',
    'Intrusion, file and malware events from Cisco Secure Firewall (Firepower) via eStreamer.',
    false,
  ],
  [
    'Cisco Umbrella',
    vendors.cisco,
    'Security',
    'DNS, proxy and firewall logs from Cisco Umbrella exported to an S3 bucket.',
    true,
  ],
  [
    'Cisco Meraki',
    vendors.cisco,
    'Others',
    'Security events and flow logs from Meraki MX appliances and access points.',
    false,
  ],
  [
    'Cisco ISE',
    vendors.cisco,
    'Others',
    'Authentication and posture events from Identity Services Engine for network access monitoring.',
    false,
  ],
  [
    'Check Point Quantum',
    vendors.checkpoint,
    'Security',
    'Firewall, IPS and Threat Prevention logs from Check Point gateways via Log Exporter.',
    false,
  ],
  [
    'Check Point Harmony Email',
    vendors.checkpoint,
    'Security',
    'Phishing and malware detections on cloud email and collaboration apps.',
    false,
  ],
  [
    'CrowdStrike Falcon',
    vendors.crowdstrike,
    'Security',
    'Detections, incidents and host details from CrowdStrike Falcon through the Event Streams API.',
    true,
  ],
  [
    'CrowdStrike Falcon Data Replicator',
    vendors.crowdstrike,
    'Security',
    'Raw endpoint telemetry from Falcon Data Replicator, delivered through an S3 queue.',
    false,
  ],
  [
    'CrowdStrike Identity Protection',
    vendors.crowdstrike,
    'Security',
    'Identity-based detections such as lateral movement and credential abuse in Active Directory.',
    false,
  ],
  [
    'SentinelOne Singularity',
    vendors.sentinelone,
    'Security',
    'Threats, alerts and agent activity from SentinelOne Singularity Endpoint.',
    true,
  ],
  [
    'SentinelOne Cloud Funnel',
    vendors.sentinelone,
    'Security',
    'Deep visibility telemetry streamed from SentinelOne Cloud Funnel.',
    false,
  ],
  [
    'Sophos Central',
    vendors.sophos,
    'Security',
    'Alerts and events from Sophos Central-managed endpoints, servers and firewalls.',
    true,
  ],
  [
    'Sophos XG Firewall',
    vendors.sophos,
    'Security',
    'Firewall, IPS and web filtering logs from Sophos XG / XGS. (Receive logs via TCP)',
    false,
  ],
  [
    'Trend Micro Vision One',
    vendors.trend,
    'Security',
    'Workbench alerts and observed attack techniques from Trend Vision One.',
    false,
  ],
  [
    'Trend Micro Deep Security',
    vendors.trend,
    'Security',
    'Anti-malware, IPS and integrity monitoring events from Deep Security agents.',
    false,
  ],
  [
    'Okta System Log',
    vendors.okta,
    'Others',
    'Authentication, MFA and admin events from Okta, for detecting account takeover and risky policy changes.',
    true,
  ],
  [
    'Cloudflare Logpush',
    vendors.cloudflare,
    'Cloud Logs',
    'HTTP requests, firewall events and DNS logs pushed from Cloudflare to an S3 bucket.',
    true,
  ],
  [
    'Cloudflare Zero Trust',
    vendors.cloudflare,
    'Security',
    'Gateway, Access and device posture logs from Cloudflare Zero Trust.',
    false,
  ],
  [
    'Zscaler Internet Access',
    vendors.zscaler,
    'Security',
    'Web, firewall and DNS logs from ZIA through Nanolog Streaming Service.',
    false,
  ],
  [
    'Zscaler Private Access',
    vendors.zscaler,
    'Security',
    'User activity and connector status logs from ZPA.',
    false,
  ],
  [
    'Google Workspace',
    vendors.gws,
    'Others',
    'Login, admin, Drive and Gmail audit events from Google Workspace reports API.',
    true,
  ],
  [
    'GitHub Audit Log',
    vendors.github,
    'Others',
    'Organization and enterprise audit events — repository changes, permission grants and token use.',
    true,
  ],
  [
    'GitHub Advanced Security',
    vendors.github,
    'Security',
    'Code scanning, secret scanning and Dependabot alerts across your repositories.',
    false,
  ],
  [
    'GitLab Audit Events',
    vendors.gitlab,
    'Others',
    'Group and project audit events from GitLab, including access and settings changes.',
    false,
  ],
  [
    'Atlassian Jira',
    vendors.atlassian,
    'Others',
    'Create and sync Jira issues from Cognna cases, and collect Atlassian organization audit logs.',
    true,
  ],
  [
    'Atlassian Confluence Audit',
    vendors.atlassian,
    'Others',
    'Space and page permission changes and exports from Confluence Cloud.',
    false,
  ],
  [
    'Slack Audit Logs',
    vendors.slack,
    'Others',
    'Workspace audit events such as app installs, file sharing and session changes.',
    true,
  ],
  [
    'Slack Notifications',
    vendors.slack,
    'Others',
    'Send case and alert notifications to Slack channels.',
    true,
  ],
  [
    'Kubernetes Audit Logs',
    vendors.k8s,
    'Cloud Logs',
    'API server audit logs from self-managed Kubernetes clusters, via the Cognna collector.',
    false,
  ],
  [
    'Linux Syslog',
    vendors.linux,
    'Others',
    'Syslog and auth logs from Linux hosts collected by the Cognna agent. (Receive logs via TCP)',
    true,
  ],
  [
    'Linux Auditd',
    vendors.linux,
    'Others',
    'Kernel audit events from auditd for process execution and file access monitoring.',
    false,
  ],
  [
    'Windows Event Logs',
    vendors.windows,
    'Others',
    'Security, System and Sysmon event channels from Windows hosts through the Cognna agent.',
    true,
  ],
  [
    'Windows DNS Server',
    vendors.windows,
    'Others',
    'Analytical DNS logs from Windows DNS servers for query-level visibility.',
    false,
  ],
  [
    'Active Directory',
    vendors.windows,
    'Others',
    'Domain controller events for account changes, Kerberos activity and group membership.',
    true,
  ],
  [
    'F5 BIG-IP ASM',
    vendors.f5,
    'Security',
    'Web application firewall violations and request logs from BIG-IP ASM / Advanced WAF.',
    false,
  ],
  [
    'F5 BIG-IP LTM',
    vendors.f5,
    'Others',
    'Load balancer traffic and health logs from BIG-IP LTM. (Receive logs via TCP)',
    false,
  ],
  [
    'Imperva Cloud WAF',
    vendors.imperva,
    'Security',
    'Security events and access logs from Imperva Cloud WAF.',
    false,
  ],
  [
    'Proofpoint TAP',
    vendors.proofpoint,
    'Security',
    'Clicks permitted, messages delivered and blocked threats from Proofpoint Targeted Attack Protection.',
    true,
  ],
  [
    'Mimecast Email Security',
    vendors.mimecast,
    'Security',
    'Message tracking, URL protect and attachment protect logs from Mimecast.',
    false,
  ],
  [
    'Tenable Vulnerability Management',
    vendors.tenable,
    'Security',
    'Assets and vulnerability findings from Tenable, prioritised against active threats.',
    false,
  ],
  [
    'Qualys VMDR',
    vendors.qualys,
    'Security',
    'Host detections and asset inventory from Qualys VMDR.',
    false,
  ],
  [
    'Cisco Duo',
    vendors.duo,
    'Others',
    'Authentication and admin logs from Duo for spotting MFA fatigue and bypass.',
    true,
  ],
  [
    'CyberArk Privilege Cloud',
    vendors.cyberark,
    'Security',
    'Privileged session and vault activity from CyberArk.',
    false,
  ],
  [
    'ServiceNow ITSM',
    vendors.servicenow,
    'Others',
    'Open and sync ServiceNow incidents from Cognna cases.',
    false,
  ],
  [
    'VMware vCenter',
    vendors.vmware,
    'Others',
    'vCenter events and tasks for detecting risky VM operations.',
    false,
  ],
  [
    'VMware Carbon Black',
    vendors.vmware,
    'Security',
    'Alerts and endpoint events from Carbon Black Cloud.',
    false,
  ],
  [
    'Netskope SSE',
    vendors.netskope,
    'Security',
    'Application, page and alert events from Netskope Security Cloud.',
    false,
  ],
  [
    'Jamf Pro',
    vendors.jamf,
    'Others',
    'Device inventory and compliance events for managed Apple devices.',
    false,
  ],
  [
    'Jamf Protect',
    vendors.jamf,
    'Security',
    'Threat detections and unified logs from macOS endpoints.',
    false,
  ],
  [
    'Microsoft Intune',
    vendors.m365,
    'Others',
    'Device compliance and configuration events from Intune.',
    false,
  ],
  [
    'Microsoft Exchange Online Message Trace',
    vendors.m365,
    'Cloud Logs',
    'Message trace data for investigating phishing campaigns and mail flow.',
    false,
  ],
  [
    'Microsoft Teams Activity',
    vendors.m365,
    'Others',
    'Team, channel and external access activity from Microsoft Teams.',
    false,
  ],
  [
    'Oracle Cloud Guard',
    vendors.oci,
    'Security',
    'Problems and detector findings from Oracle Cloud Guard.',
    false,
  ],
  [
    'Generic Syslog (CEF)',
    vendors.linux,
    'Others',
    'Any CEF-formatted syslog source, parsed with a custom mapping. (Receive logs via TCP)',
    true,
  ],
  [
    'Generic Webhook',
    vendors.github,
    'Others',
    'Push JSON events to Cognna through an authenticated HTTPS endpoint.',
    true,
  ],
  [
    'Generic S3 Bucket',
    vendors.aws,
    'Cloud Logs',
    'Read newline-delimited JSON logs from any S3 bucket with an SQS notification queue.',
    true,
    AWS_SCOPES,
  ],
]

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export const catalog: Integration[] = rows.map(
  ([name, vendor, category, description, selfService = false, scopes = GENERIC]) => ({
    id: slug(name),
    name,
    vendor,
    category,
    description,
    selfService,
    scopes,
  }),
)

const people = [
  { name: 'Ahmed Sami', email: 'ahmed.sami@northwind.io' },
  { name: 'Omar Ziyad', email: 'omar.ziyad@northwind.io' },
  { name: 'Nader Yaser', email: 'nader.yaser@northwind.io' },
  { name: 'Lina Haddad', email: 'lina.haddad@northwind.io' },
]
const statuses: ConnectionStatus[] = ['Connected', 'Initializing', 'Warning', 'Disconnected']
const sources = ['Windows', 'Linux', 'Cloud API', 'Syslog']

function seedConnections(
  integrationId: string,
  prefix: string,
  n: number,
  offset = 0,
): Connection[] {
  const integ = catalog.find((c) => c.id === integrationId)!
  return Array.from({ length: n }, (_, i) => ({
    id: `${integrationId}-${i + 1}`,
    integrationId,
    name: `${prefix}-0${i + 1}`,
    description: `${integ.name} for ${prefix.toLowerCase()} workloads`,
    accountId: `northwind-prod-${2741 + i}`,
    owner: people[(i + offset) % people.length],
    sourceType: sources[(i + offset) % sources.length],
    connectedOn: `2026-0${(i % 8) + 1}-1${i}, 0${(i % 9) + 1}:40 PM`,
    lastUpdate: `2026-11-2${i}, 0${(i % 9) + 1}:15 AM`,
    status: statuses[(i + offset) % statuses.length],
    scopes: integ.scopes.slice(0, 3 + (i % 3)),
  }))
}

export const seedConnectionList: Connection[] = [
  ...seedConnections('aws-elb-logs', 'Prod ELB', 1),
  ...seedConnections('gcp-dns-logs', 'GCP Production', 3, 1),
  ...seedConnections('alibaba-audit-logs', 'Alibaba Main', 1, 2),
  ...seedConnections('gcp-k8s-container-logs', 'GKE Cluster', 3),
  ...seedConnections('aws-waf-logs', 'Apache APISIX', 4),
  ...seedConnections('gcp-firewall-logs', 'GCP Firewall', 3, 3),
  ...seedConnections('alibaba-waf-logs', 'Alibaba WAF', 3, 1),
  ...seedConnections('okta-system-log', 'Okta Workforce', 2),
  ...seedConnections('fortinet-fortigate', 'HQ FortiGate', 2, 2),
]

export const seedRequests: ActivationRequest[] = [
  { integrationId: 'palo-alto-cortex-xdr', requestedOn: '12.06.2026' },
  { integrationId: 'aws-security-hub', requestedOn: '12.06.2026' },
  { integrationId: 'microsoft-defender-for-office-365', requestedOn: '28.07.2026' },
  { integrationId: 'cisco-firepower', requestedOn: '03.09.2026' },
  { integrationId: 'zscaler-internet-access', requestedOn: '19.11.2026' },
]
