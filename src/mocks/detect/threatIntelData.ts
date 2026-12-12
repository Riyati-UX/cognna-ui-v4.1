/** Dummy data — Detect › Threat Intelligence (MITRE ATT&CK coverage). Technique names follow MITRE ATT&CK; rules are fictional. */
import type { Severity } from '../types'

export interface Tactic {
  id: string
  name: string
}
export type Coverage = 'covered' | 'partial' | 'none'

export interface Technique {
  id: string
  name: string
  tacticId: string
  /** Rules covering it, out of `total` (6). */
  covered: number
  total: number
  severity: Severity
  subTechniques: string[]
  /** ISO — last detection that mapped to this technique. */
  lastSeen: string
  ruleIds: string[]
}

export interface IntelRule {
  id: string
  name: string
  description: string
  techniqueIds: string[]
}

export const coverageOf = (t: Pick<Technique, 'covered' | 'total'>): Coverage =>
  t.covered === 0 ? 'none' : t.covered >= t.total ? 'covered' : 'partial'

export const tactics: Tactic[] = [
  { id: 'TA0043', name: 'Reconnaissance' },
  { id: 'TA0001', name: 'Initial Access' },
  { id: 'TA0003', name: 'Persistence' },
  { id: 'TA0004', name: 'Privilege Escalation' },
  { id: 'TA0005', name: 'Defense Evasion' },
  { id: 'TA0006', name: 'Credential Access' },
  { id: 'TA0007', name: 'Discovery' },
  { id: 'TA0008', name: 'Lateral Movement' },
  { id: 'TA0009', name: 'Collection' },
  { id: 'TA0011', name: 'Command and Control' },
  { id: 'TA0010', name: 'Exfiltration' },
  { id: 'TA0040', name: 'Impact' },
  { id: 'TA0002', name: 'Execution' },
  { id: 'TA0042', name: 'Resource Development' },
]

/** [id, name, covered (0 | 3 | 6), sub-techniques] per tactic, in matrix order. */
type T = [string, string, number, string[]?]
const matrix: Record<string, T[]> = {
  TA0043: [
    ['T1595', 'Active Scanning', 3, ['Scanning IP Blocks', 'Vulnerability Scanning', 'Wordlist Scanning']],
    ['T1592', 'Gather Victim Host Information', 0, ['Hardware', 'Software', 'Firmware', 'Client Configurations']],
    ['T1589', 'Gather Victim Identity Information', 6, ['Credentials', 'Email Addresses', 'Employee Names']],
    ['T1590', 'Gather Victim Network Information', 3, ['Domain Properties', 'DNS', 'Network Trust Dependencies']],
    ['T1591', 'Gather Victim Org Information', 0, ['Determine Physical Locations', 'Business Relationships']],
    ['T1598', 'Phishing for Information', 6, ['Spearphishing Service', 'Spearphishing Attachment', 'Spearphishing Link']],
    ['T1597', 'Search Closed Sources', 3, ['Threat Intel Vendors', 'Purchase Technical Data']],
    ['T1596', 'Search Open Technical Databases', 0, ['DNS/Passive DNS', 'WHOIS', 'Digital Certificates']],
    ['T1593', 'Search Open Websites/Domains', 6, ['Social Media', 'Search Engines', 'Code Repositories']],
    ['T1594', 'Search Victim-Owned Websites', 3],
  ],
  TA0001: [
    ['T1189', 'Drive-by Compromise', 0],
    ['T1190', 'Exploit Public-Facing Application', 3],
    ['T1133', 'External Remote Services', 3],
    ['T1200', 'Hardware Additions', 0],
    ['T1566', 'Phishing', 0, ['Spearphishing Attachment', 'Spearphishing Link', 'Spearphishing via Service', 'Spearphishing Voice']],
    ['T1091', 'Replication Through Removable Media', 6],
    ['T1195', 'Supply Chain Compromise', 6, ['Compromise Software Dependencies', 'Compromise Software Supply Chain', 'Compromise Hardware Supply Chain']],
    ['T1199', 'Trusted Relationship', 6],
    ['T1078', 'Valid Accounts', 3, ['Default Accounts', 'Domain Accounts', 'Local Accounts', 'Cloud Accounts']],
    ['T1659', 'Content Injection', 6],
  ],
  TA0003: [
    ['T1098', 'Account Manipulation', 3, ['Additional Cloud Credentials', 'Additional Email Delegate Permissions', 'SSH Authorized Keys']],
    ['T1197', 'BITS Jobs', 3],
    ['T1547', 'Boot or Logon Autostart Execution', 6, ['Registry Run Keys / Startup Folder', 'Authentication Package', 'Kernel Modules and Extensions']],
    ['T1176', 'Browser Extensions', 6],
    ['T1136', 'Create Account', 0, ['Local Account', 'Domain Account', 'Cloud Account']],
    ['T1543', 'Create or Modify System Process', 3, ['Launch Agent', 'Systemd Service', 'Windows Service']],
    ['T1546', 'Event Triggered Execution', 6, ['Change Default File Association', 'Screensaver', 'Windows Management Instrumentation Event Subscription']],
    ['T1133.P', 'External Remote Services', 6],
    ['T1574', 'Hijack Execution Flow', 6, ['DLL Search Order Hijacking', 'DLL Side-Loading', 'Path Interception by PATH Environment Variable']],
    ['T1053', 'Scheduled Task/Job', 0, ['At', 'Cron', 'Scheduled Task', 'Systemd Timers']],
    ['T1505', 'Server Software Component', 3, ['SQL Stored Procedures', 'Transport Agent', 'Web Shell']],
    ['T1137', 'Office Application Startup', 0, ['Office Template Macros', 'Outlook Forms', 'Outlook Rules']],
  ],
  TA0004: [
    ['T1548', 'Abuse Elevation Control Mechanism', 6, ['Bypass User Account Control', 'Elevated Execution with Prompt', 'Setuid and Setgid', 'Sudo and Sudo Caching', 'TCC Manipulation', 'Temporary Elevated Cloud Access']],
    ['T1134', 'Access Token Manipulation', 3, ['Token Impersonation/Theft', 'Create Process with Token', 'Make and Impersonate Token', 'Parent PID Spoofing']],
    ['T1098.E', 'Account Manipulation', 3],
    ['T1547.E', 'Boot or Logon Autostart Execution', 6],
    ['T1484', 'Domain or Tenant Policy Modification', 0, ['Group Policy Modification', 'Trust Modification']],
    ['T1611', 'Escape to Host', 3],
    ['T1546.E', 'Event Triggered Execution', 0],
    ['T1068', 'Exploitation for Privilege Escalation', 3],
    ['T1055', 'Process Injection', 3, ['Dynamic-link Library Injection', 'Portable Executable Injection', 'Thread Execution Hijacking', 'Process Hollowing']],
    ['T1078.E', 'Valid Accounts', 3],
    ['T1053.E', 'Scheduled Task/Job', 6],
    ['T1543.E', 'Create or Modify System Process', 6],
    ['T1574.E', 'Hijack Execution Flow', 0],
    ['T1037', 'Boot or Logon Initialization Scripts', 3, ['Logon Script (Windows)', 'Login Hook', 'RC Scripts']],
  ],
  TA0005: [
    ['T1622', 'Debugger Evasion', 3],
    ['T1140', 'Deobfuscate/Decode Files or Information', 3],
    ['T1006', 'Direct Volume Access', 0],
    ['T1480', 'Execution Guardrails', 3, ['Environmental Keying', 'Mutual Exclusion']],
    ['T1222', 'File and Directory Permissions Modification', 0, ['Windows File and Directory Permissions Modification', 'Linux and Mac File and Directory Permissions Modification']],
    ['T1564', 'Hide Artifacts', 3, ['Hidden Files and Directories', 'Hidden Users', 'Hidden Window', 'NTFS File Attributes']],
    ['T1562', 'Impair Defenses', 3, ['Disable or Modify Tools', 'Disable Windows Event Logging', 'Disable or Modify System Firewall']],
    ['T1070', 'Indicator Removal', 3, ['Clear Windows Event Logs', 'Clear Linux or Mac System Logs', 'File Deletion', 'Timestomp']],
    ['T1036', 'Masquerading', 0, ['Invalid Code Signature', 'Rename System Utilities', 'Match Legitimate Name or Location']],
    ['T1112', 'Modify Registry', 6],
    ['T1027', 'Obfuscated Files or Information', 6, ['Binary Padding', 'Software Packing', 'Steganography', 'Command Obfuscation']],
    ['T1218', 'System Binary Proxy Execution', 3, ['Mshta', 'Rundll32', 'Regsvr32', 'MSBuild']],
  ],
  TA0006: [
    ['T1557', 'Adversary-in-the-Middle', 6, ['LLMNR/NBT-NS Poisoning and SMB Relay', 'ARP Cache Poisoning', 'DHCP Spoofing']],
    ['T1110', 'Brute Force', 6, ['Password Guessing', 'Password Cracking', 'Password Spraying', 'Credential Stuffing']],
    ['T1555', 'Credentials from Password Stores', 3, ['Keychain', 'Credentials from Web Browsers', 'Windows Credential Manager', 'Password Managers']],
    ['T1212', 'Exploitation for Credential Access', 0],
    ['T1187', 'Forced Authentication', 0],
    ['T1606', 'Forge Web Credentials', 3, ['Web Cookies', 'SAML Tokens']],
    ['T1056', 'Input Capture', 6, ['Keylogging', 'GUI Input Capture', 'Web Portal Capture', 'Credential API Hooking']],
    ['T1556', 'Modify Authentication Process', 0, ['Domain Controller Authentication', 'Password Filter DLL', 'Multi-Factor Authentication']],
    ['T1003', 'OS Credential Dumping', 6, ['LSASS Memory', 'Security Account Manager', 'NTDS', 'DCSync']],
    ['T1539', 'Steal Web Session Cookie', 0],
    ['T1558', 'Steal or Forge Kerberos Tickets', 3, ['Golden Ticket', 'Silver Ticket', 'Kerberoasting', 'AS-REP Roasting']],
  ],
  TA0007: [
    ['T1087', 'Account Discovery', 3, ['Local Account', 'Domain Account', 'Email Account', 'Cloud Account']],
    ['T1010', 'Application Window Discovery', 6],
    ['T1217', 'Browser Information Discovery', 0],
    ['T1580', 'Cloud Infrastructure Discovery', 6],
    ['T1482', 'Domain Trust Discovery', 0],
    ['T1083', 'File and Directory Discovery', 0],
    ['T1046', 'Network Service Discovery', 0],
    ['T1135', 'Network Share Discovery', 6],
    ['T1057', 'Process Discovery', 3],
    ['T1082', 'System Information Discovery', 3],
    ['T1016', 'System Network Configuration Discovery', 6, ['Internet Connection Discovery', 'Wi-Fi Discovery']],
    ['T1033', 'System Owner/User Discovery', 3],
  ],
  TA0008: [
    ['T1210', 'Exploitation of Remote Services', 3],
    ['T1534', 'Internal Spearphishing', 0],
    ['T1570', 'Lateral Tool Transfer', 6],
    ['T1563', 'Remote Service Session Hijacking', 0, ['SSH Hijacking', 'RDP Hijacking']],
    ['T1021', 'Remote Services', 6, ['Remote Desktop Protocol', 'SMB/Windows Admin Shares', 'SSH', 'Windows Remote Management']],
    ['T1080', 'Taint Shared Content', 3],
    ['T1550', 'Use Alternate Authentication Material', 3, ['Pass the Hash', 'Pass the Ticket', 'Application Access Token']],
  ],
  TA0009: [
    ['T1560', 'Archive Collected Data', 6, ['Archive via Utility', 'Archive via Library']],
    ['T1123', 'Audio Capture', 0],
    ['T1119', 'Automated Collection', 3],
    ['T1115', 'Clipboard Data', 3],
    ['T1530', 'Data from Cloud Storage', 6],
    ['T1005', 'Data from Local System', 6],
    ['T1039', 'Data from Network Shared Drive', 3],
    ['T1114', 'Email Collection', 6, ['Local Email Collection', 'Remote Email Collection', 'Email Forwarding Rule']],
    ['T1113', 'Screen Capture', 0],
  ],
  TA0011: [
    ['T1071', 'Application Layer Protocol', 6, ['Web Protocols', 'File Transfer Protocols', 'Mail Protocols', 'DNS']],
    ['T1132', 'Data Encoding', 3],
    ['T1568', 'Dynamic Resolution', 3, ['Fast Flux DNS', 'Domain Generation Algorithms']],
    ['T1573', 'Encrypted Channel', 0],
    ['T1105', 'Ingress Tool Transfer', 6],
    ['T1090', 'Proxy', 3, ['Internal Proxy', 'External Proxy', 'Domain Fronting']],
    ['T1219', 'Remote Access Software', 6],
    ['T1102', 'Web Service', 0],
  ],
  TA0010: [
    ['T1020', 'Automated Exfiltration', 3],
    ['T1048', 'Exfiltration Over Alternative Protocol', 3],
    ['T1041', 'Exfiltration Over C2 Channel', 6],
    ['T1052', 'Exfiltration Over Physical Medium', 0],
    ['T1567', 'Exfiltration Over Web Service', 6, ['Exfiltration to Code Repository', 'Exfiltration to Cloud Storage']],
    ['T1029', 'Scheduled Transfer', 0],
  ],
  TA0040: [
    ['T1531', 'Account Access Removal', 3],
    ['T1485', 'Data Destruction', 6],
    ['T1486', 'Data Encrypted for Impact', 6],
    ['T1491', 'Defacement', 0],
    ['T1499', 'Endpoint Denial of Service', 3],
    ['T1490', 'Inhibit System Recovery', 6],
    ['T1498', 'Network Denial of Service', 0],
    ['T1496', 'Resource Hijacking', 3],
    ['T1489', 'Service Stop', 3],
  ],
  TA0002: [
    ['T1059', 'Command and Scripting Interpreter', 6, ['PowerShell', 'Windows Command Shell', 'Unix Shell', 'Python']],
    ['T1203', 'Exploitation for Client Execution', 3],
    ['T1559', 'Inter-Process Communication', 0],
    ['T1106', 'Native API', 3],
    ['T1053.X', 'Scheduled Task/Job', 6],
    ['T1129', 'Shared Modules', 0],
    ['T1204', 'User Execution', 6, ['Malicious Link', 'Malicious File', 'Malicious Image']],
    ['T1047', 'Windows Management Instrumentation', 6],
  ],
  TA0042: [
    ['T1583', 'Acquire Infrastructure', 0, ['Domains', 'Virtual Private Server', 'Web Services']],
    ['T1586', 'Compromise Accounts', 3],
    ['T1584', 'Compromise Infrastructure', 0],
    ['T1587', 'Develop Capabilities', 3, ['Malware', 'Code Signing Certificates', 'Exploits']],
    ['T1585', 'Establish Accounts', 0],
    ['T1588', 'Obtain Capabilities', 3],
    ['T1608', 'Stage Capabilities', 6],
  ],
}

/* ---------------- rules ---------------- */

const ruleSeeds: [string, string][] = [
  ['Ransomware Attack Simulation - Initial Detection', 'Failed password for invalid user ubuntu from 203.0.113.23 port 59346 ssh2'],
  ['Sudo Privilege Escalation Attempt', 'User d.aldrees ran sudo with an unexpected command on a finance laptop'],
  ['UAC Bypass via Fodhelper', 'Registry key change under HKCU\\Software\\Classes\\ms-settings'],
  ['Setuid Binary Executed by Non-Root User', '/usr/bin/sudo executed with elevated rights by a service account'],
  ['Token Impersonation Detected', 'Process AnyDesk.exe duplicated a SYSTEM token'],
  ['Elevated Execution with Prompt', 'osascript requested administrator privileges'],
  ['Brute Force Against SSH', 'More than 20 failed SSH logins from one source in 5 minutes'],
  ['Phishing Link Clicked', 'User opened a URL listed in Cognna Threat Intelligence'],
  ['Scheduled Task Created via schtasks', 'schtasks.exe /create run by a non-admin user'],
  ['Valid Account Used from New Country', 'Successful sign-in for r.alharbi from an unseen country'],
  ['LSASS Memory Read by Unsigned Process', 'An unsigned binary opened lsass.exe with PROCESS_VM_READ'],
  ['DCSync Replication Request', 'Directory replication requested by a non-domain-controller host'],
  ['Kerberoasting Burst', 'More than 15 TGS requests with RC4 encryption from one account'],
  ['Encoded PowerShell from Office', 'WINWORD.EXE spawned powershell.exe -enc'],
  ['Windows Event Log Cleared', 'Security log cleared by wevtutil cl'],
  ['Shadow Copy Deletion', 'vssadmin delete shadows /all /quiet executed'],
  ['Suspicious DLL Side-Loading', 'Signed binary loaded an unsigned DLL from a user-writable path'],
  ['Mailbox Forwarding Rule to External Domain', 'New inbox rule forwards mail to a domain outside the tenant'],
  ['DNS Query to Newly Registered Domain', 'Host resolved a domain registered within the last 24 hours'],
  ['Remote Access Tool Installed', 'Unapproved remote access software installed on a server'],
  ['Large Upload to Cloud Storage', 'More than 2 GB uploaded to personal cloud storage in one hour'],
  ['Web Shell Written to IIS Root', 'w3wp.exe wrote a .aspx file under inetpub\\wwwroot'],
  ['RDP Session Between Workstations', 'Interactive RDP logon from one workstation to another'],
  ['Pass-the-Hash Logon', 'NTLM network logon with a reused hash from a different host'],
  ['Firewall Service Stopped', 'Local firewall service stopped outside a maintenance window'],
  ['Masqueraded System Binary', 'svchost.exe running from a path outside System32'],
  ['Account Added to Domain Admins', 'Member added to Domain Admins by a non-admin account'],
  ['Container Mounted Host Filesystem', 'Privileged container mounted / from the host'],
  ['Credential Dump via comsvcs.dll', 'rundll32 comsvcs.dll MiniDump executed'],
  ['Data Encrypted at High Rate', 'Over 500 files renamed with a new extension in 2 minutes'],
  ['Network Share Enumeration', 'net view /all executed against more than 30 hosts'],
  ['Browser Credential Store Access', 'Process read Login Data from a Chromium profile'],
  ['Cloud Access Key from Two Countries', 'The same access key used from two countries within 10 minutes'],
  ['Ingress Tool Transfer via certutil', 'certutil -urlcache -f downloaded an executable'],
  ['Suspicious BITS Job', 'bitsadmin /transfer created by a script host'],
  ['MFA Fatigue Pattern', 'More than 10 MFA push denials for one user in 15 minutes'],
]

export const rules: IntelRule[] = []
const seq = (i: number) => String(5202142 + i * 7 + (i % 3) * 2)

export const techniques: Technique[] = []
const sevs: Severity[] = ['critical', 'high', 'medium', 'low', 'info']
const now = Date.UTC(2026, 9, 30, 12)
let ruleCursor = 0
Object.entries(matrix).forEach(([tacticId, list], ti) => {
  list.forEach(([rawId, name, covered, subs], i) => {
    const id = rawId.split('.')[0] + (rawId.includes('.') ? `-${tacticId}` : '')
    const ruleIds: string[] = []
    for (let k = 0; k < covered; k++) {
      // T1548 uses the six rules shown in Figma; the rest cycle through the pool.
      const seed = id === 'T1548' ? [0, 1, 2, 3, 4, 5][k] : (ruleCursor++ % ruleSeeds.length)
      const rid = id === 'T1548' ? seq(k) : seq(6 + rules.length)
      if (!rules.some((r) => r.id === rid)) {
        rules.push({ id: rid, name: ruleSeeds[seed][0], description: ruleSeeds[seed][1], techniqueIds: [id] })
      } else rules.find((r) => r.id === rid)!.techniqueIds.push(id)
      ruleIds.push(rid)
    }
    techniques.push({
      id,
      name,
      tacticId,
      covered,
      total: 6,
      severity: sevs[(ti + i * 2) % sevs.length],
      subTechniques: subs ?? [],
      lastSeen: new Date(now - ((ti * 7 + i * 5) % 75) * 86_400_000).toISOString(),
      ruleIds,
    })
  })
})

/** Display id: duplicates across tactics share the MITRE id. */
export const techniqueCode = (id: string) => id.split('-')[0]

export interface IntelKpi {
  id: string
  label: string
  value: number
  trend: number[]
}

export const intelKpis = (): IntelKpi[] => [
  { id: 'techniques', label: 'All Techniques', value: techniques.length, trend: [5, 7, 6, 8, 7, 9, 8, 10, 9, 11, 10, 12] },
  { id: 'analytics', label: 'Active Analytics', value: rules.length, trend: [4, 6, 5, 7, 6, 8, 7, 7, 9, 8, 10, 11] },
  { id: 'selection', label: 'Selection Controls', value: 86, trend: [6, 5, 7, 6, 8, 7, 8, 7, 9, 8, 9, 10] },
  { id: 'layer', label: 'Layer Controls', value: 42, trend: [5, 6, 5, 7, 6, 7, 6, 8, 7, 9, 8, 9] },
  { id: 'groups', label: 'Threat Groups', value: 31, trend: [7, 6, 8, 7, 6, 8, 7, 9, 8, 7, 9, 10] },
]
