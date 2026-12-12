/** Dummy data — Detect › Vulnerability detections (CVEs found on assets). Hosts are fictional. */
import type { Severity } from '../types'
import { assetsSeed } from '../discover/assetsData'

export type CvePatchStatus = 'Patched' | 'Unpatched'

export interface CveDetection {
  /** Detection id (URL) — the CVE id; one detection per CVE + asset. */
  id: string
  cve: string
  summary: string
  description: string
  /** ISO */
  timestamp: string
  severity: Exclude<Severity, 'info'>
  cvss: number
  software: string
  assetId: string
  assetName: string
  status: CvePatchStatus
  /** ISO */
  lastSeen: string
  /** ISO, Patched only */
  patchDate?: string
  packageName: string
  source: string
}

type Seed = [cve: string, summary: string, description: string, sev: CveDetection['severity'], cvss: number, pkg: string]

const seeds: Seed[] = [
  ['CVE-2023-38949', 'Path traversal in Zoho ManageEngine', 'Path traversal in the ManageEngine admin console lets a remote attacker read arbitrary files, including configuration files that store service credentials. Patch to build 7203 or later.', 'low', 3.7, 'manageengine-adselfservice 6.1'],
  ['CVE-2024-3400', 'PAN-OS GlobalProtect command injection', 'Unauthenticated command injection in the GlobalProtect feature lets an attacker run code with root privileges on the firewall. Upgrade PAN-OS to a fixed hotfix release.', 'critical', 10, 'pan-os 10.2.9'],
  ['CVE-2023-4966', 'Citrix Bleed session token leak', 'Sensitive session tokens leak from NetScaler ADC and Gateway appliances configured as a gateway, allowing session hijacking without MFA. Update and kill all active sessions.', 'high', 7.5, 'netscaler-adc 13.1'],
  ['CVE-2024-21762', 'FortiOS SSL-VPN out-of-bounds write', 'Out-of-bounds write in the FortiOS SSL-VPN daemon lets a remote unauthenticated attacker run arbitrary code through crafted HTTP requests.', 'critical', 9.6, 'fortios 7.2.6'],
  ['CVE-2023-34362', 'MOVEit Transfer SQL injection', 'SQL injection in the MOVEit Transfer web application lets an unauthenticated attacker access the database and deploy a web shell.', 'critical', 9.8, 'moveit-transfer 2023.0.1'],
  ['CVE-2024-1709', 'ScreenConnect authentication bypass', 'Authentication bypass in the ScreenConnect setup wizard lets an attacker create an admin account on an already configured server.', 'critical', 10, 'screenconnect 23.9.7'],
  ['CVE-2023-46805', 'Ivanti Connect Secure auth bypass', 'Authentication bypass in the web component of Ivanti Connect Secure lets a remote attacker reach restricted resources by bypassing control checks.', 'high', 8.2, 'ivanti-connect-secure 22.6'],
  ['CVE-2024-23897', 'Jenkins arbitrary file read', 'The CLI parser lets an unauthenticated attacker read the first lines of arbitrary files on the controller file system.', 'medium', 6.5, 'jenkins 2.441'],
  ['CVE-2023-44487', 'HTTP/2 Rapid Reset DoS', 'HTTP/2 servers can be overwhelmed by rapid stream resets, causing denial of service. Apply vendor patches and rate limits.', 'high', 7.5, 'nginx 1.25.2'],
  ['CVE-2024-6387', 'OpenSSH regreSSHion race condition', 'Signal handler race condition in sshd lets an unauthenticated attacker run code as root on glibc-based Linux systems.', 'high', 8.1, 'openssh 9.6p1'],
  ['CVE-2023-22515', 'Confluence broken access control', 'Broken access control lets an attacker create admin accounts on publicly reachable Confluence Data Center and Server instances.', 'critical', 10, 'confluence 8.3.2'],
  ['CVE-2024-27198', 'TeamCity authentication bypass', 'Authentication bypass in the TeamCity web component lets an attacker take admin control of the server.', 'critical', 9.8, 'teamcity 2023.11.3'],
  ['CVE-2023-4863', 'libwebp heap buffer overflow', 'Heap buffer overflow in libwebp lets a crafted WebP image run code in apps that render images, including browsers.', 'high', 8.8, 'libwebp 1.3.1'],
  ['CVE-2024-21413', 'Outlook MonikerLink RCE', 'Improper input validation in Outlook lets a crafted link bypass Protected View and leak NTLM credentials or run code.', 'critical', 9.8, 'outlook 16.0.17126'],
  ['CVE-2023-36884', 'Office HTML remote code execution', 'Crafted Office documents can run code when opened, through HTML rendering in Windows search.', 'high', 8.8, 'office-click-to-run 16.0'],
  ['CVE-2024-3094', 'XZ Utils backdoor', 'Malicious code in the xz upstream tarballs lets an attacker bypass sshd authentication on affected Linux distributions.', 'critical', 10, 'xz-utils 5.6.0'],
  ['CVE-2023-20198', 'IOS XE web UI privilege escalation', 'The web UI feature lets a remote unauthenticated attacker create a privilege-15 account on the device.', 'critical', 10, 'ios-xe 17.9.3'],
  ['CVE-2024-4577', 'PHP-CGI argument injection', 'Argument injection in PHP-CGI on Windows lets an attacker run code through best-fit character mapping.', 'critical', 9.8, 'php 8.2.19'],
  ['CVE-2023-27997', 'FortiGate SSL-VPN heap overflow', 'Heap-based buffer overflow in the SSL-VPN pre-authentication path lets a remote attacker run code.', 'critical', 9.8, 'fortios 7.0.11'],
  ['CVE-2024-0012', 'PAN-OS management web auth bypass', 'Missing authentication in the management web interface lets an attacker gain admin privileges.', 'critical', 9.3, 'pan-os 11.1.2'],
  ['CVE-2023-48795', 'SSH Terrapin prefix truncation', 'Prefix truncation in the SSH transport protocol lets an attacker downgrade connection security.', 'medium', 5.9, 'openssh 9.5p1'],
  ['CVE-2024-38063', 'Windows TCP/IP IPv6 RCE', 'Integer underflow in IPv6 packet handling lets a remote attacker run code by sending crafted packets.', 'critical', 9.8, 'windows-tcpip 10.0.22621'],
  ['CVE-2023-35078', 'Ivanti EPMM API auth bypass', 'Authentication bypass lets an unauthenticated attacker reach restricted API paths and personal data.', 'critical', 10, 'ivanti-epmm 11.10'],
  ['CVE-2024-20353', 'ASA web services denial of service', 'Improper input validation in the web services lets an attacker reload the device.', 'high', 8.6, 'cisco-asa 9.18.4'],
  ['CVE-2023-29357', 'SharePoint privilege escalation', 'Spoofed JWT tokens let an attacker gain the privileges of an authenticated user.', 'critical', 9.8, 'sharepoint-server 16.0.10'],
  ['CVE-2024-30088', 'Windows kernel TOCTOU race', 'Time-of-check time-of-use race in the kernel lets a local user gain SYSTEM privileges.', 'high', 7, 'windows-kernel 10.0.19045'],
  ['CVE-2023-42793', 'TeamCity RCE via auth bypass', 'Authentication bypass lets an unauthenticated attacker run code on the TeamCity server.', 'critical', 9.8, 'teamcity 2023.05.3'],
  ['CVE-2024-21893', 'Ivanti SSRF in SAML component', 'Server-side request forgery in the SAML component lets an attacker reach restricted resources.', 'high', 8.2, 'ivanti-connect-secure 22.5'],
  ['CVE-2023-24932', 'Secure Boot bypass (BlackLotus)', 'A Secure Boot bypass lets an attacker with admin rights install a bootkit.', 'medium', 6.7, 'windows-boot-manager 10.0'],
  ['CVE-2024-26169', 'Windows Error Reporting EoP', 'Improper privilege management in Windows Error Reporting lets a local user gain SYSTEM.', 'high', 7.8, 'windows-wer 10.0.17763'],
  ['CVE-2023-38831', 'WinRAR spoofed archive execution', 'Crafted archives run code when a user opens a benign-looking file inside them.', 'high', 7.8, 'winrar 6.22'],
  ['CVE-2024-24919', 'Check Point gateway information disclosure', 'Arbitrary file read on gateways with remote access VPN or mobile access enabled.', 'high', 8.6, 'checkpoint-gaia r81.20'],
  ['CVE-2023-40044', 'WS_FTP Ad Hoc Transfer deserialization', '.NET deserialization in the Ad Hoc Transfer module lets an attacker run commands on the server.', 'critical', 10, 'ws_ftp-server 8.7.3'],
  ['CVE-2024-1086', 'Linux netfilter use-after-free', 'Use-after-free in nf_tables lets a local user escalate to root.', 'high', 7.8, 'linux-kernel 6.1.0'],
  ['CVE-2023-3519', 'NetScaler unauthenticated RCE', 'Code injection lets an unauthenticated attacker run code on appliances configured as a gateway.', 'critical', 9.8, 'netscaler-adc 13.0'],
  ['CVE-2024-29988', 'SmartScreen prompt bypass', 'Crafted files bypass the Mark of the Web protection and open without a SmartScreen warning.', 'medium', 6.5, 'windows-smartscreen 10.0'],
  ['CVE-2023-21716', 'Word RTF heap corruption', 'Heap corruption in the RTF parser lets a crafted document run code in the preview pane.', 'critical', 9.8, 'word 16.0.16026'],
  ['CVE-2024-28995', 'Serv-U directory traversal', 'Directory traversal lets an unauthenticated attacker read sensitive files on the host.', 'high', 7.5, 'serv-u 15.4.1'],
  ['CVE-2023-49103', 'ownCloud graphapi information leak', 'The graphapi app exposes PHP environment variables, including admin credentials.', 'critical', 10, 'owncloud-graphapi 0.3.0'],
  ['CVE-2024-23113', 'FortiOS fgfmd format string', 'Format string bug in the fgfmd daemon lets a remote attacker run code.', 'critical', 9.8, 'fortios 7.4.2'],
  ['CVE-2023-36025', 'SmartScreen internet shortcut bypass', 'Crafted internet shortcut files bypass SmartScreen checks.', 'medium', 6.8, 'windows-smartscreen 10.0.22000'],
  ['CVE-2024-21887', 'Ivanti command injection', 'Command injection in web components lets an authenticated admin run arbitrary commands.', 'critical', 9.1, 'ivanti-connect-secure 9.1'],
  ['CVE-2023-28252', 'CLFS driver privilege escalation', 'Out-of-bounds write in the Common Log File System driver lets a local user gain SYSTEM.', 'high', 7.8, 'windows-clfs 10.0.19044'],
  ['CVE-2024-5806', 'MOVEit Transfer SFTP auth bypass', 'Improper authentication in the SFTP module lets an attacker impersonate any user.', 'critical', 9.1, 'moveit-transfer 2024.0.1'],
  ['CVE-2023-34048', 'vCenter DCERPC out-of-bounds write', 'Out-of-bounds write in the DCERPC protocol lets a network attacker run code.', 'critical', 9.8, 'vcenter-server 8.0u1'],
  ['CVE-2024-37085', 'ESXi AD group admin bypass', 'Hosts joined to AD grant full admin to members of a re-created "ESX Admins" group.', 'medium', 6.8, 'esxi 8.0u2'],
  ['CVE-2023-41064', 'ImageIO buffer overflow (BLASTPASS)', 'Buffer overflow in ImageIO lets crafted images run code.', 'high', 7.8, 'macos-imageio 13.5'],
  ['CVE-2024-38112', 'MSHTML spoofing', 'Crafted .url files open in the legacy MSHTML engine and run code.', 'high', 7.5, 'windows-mshtml 11.0'],
  ['CVE-2023-2868', 'Barracuda ESG command injection', 'Incomplete input validation of attachments lets an attacker run commands on the appliance.', 'critical', 9.4, 'barracuda-esg 9.2'],
  ['CVE-2024-43451', 'NTLM hash disclosure spoofing', 'Minimal interaction with a crafted file discloses the NTLMv2 hash of the user.', 'medium', 6.5, 'windows-mshtml 11.0.22621'],
]

/** Asset ids follow the shared ast-001… scheme; names come from Discover › Assets so the link lands on the same host. */
const assetName = (id: string) => assetsSeed.find((a) => a.id === id)?.hostname ?? id
const assets: [id: string, name: string][] = (
  [
    'ast-001', 'ast-002', 'ast-007', 'ast-008', 'ast-009', 'ast-005', 'ast-010', 'ast-011', 'ast-006', 'ast-003', 'ast-004',
  ]
).map((id) => [id, assetName(id)])
const software = ['Windows-23', 'Windows-22', 'Windows-21', 'Windows-20', 'Windows-19', 'Windows-18', 'Windows-17', 'Windows-16', 'Ubuntu-22.04', 'RHEL-9']

const DAY = 86_400_000
const now = Date.now()

export const cveDetections: CveDetection[] = seeds.map(([cve, summary, description, severity, cvss, packageName], i) => {
  const [assetId, assetName] = assets[i % assets.length]
  const patched = i % 3 === 1 || i % 7 === 6
  const ts = now - (i < 40 ? i * 0.14 : 7 + i * 0.6) * DAY - (i % 5) * 3_600_000
  return {
    id: cve,
    cve,
    summary,
    description,
    timestamp: new Date(ts).toISOString(),
    severity,
    cvss,
    software: software[i % software.length],
    assetId,
    assetName,
    status: patched ? 'Patched' : 'Unpatched',
    lastSeen: new Date(now - (i % 4) * DAY).toISOString(),
    patchDate: patched ? new Date(Math.min(ts + (1 + (i % 3)) * DAY, now - 3_600_000)).toISOString() : undefined,
    packageName,
    source: 'Cognna Detect',
  }
})
