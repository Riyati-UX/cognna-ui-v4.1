/** Dummy data for Discover › Attack Surface (fictional organisations, domains and documentation IP ranges). */
import type { Severity } from '../types'

export const workflows = ['External Discovery & Assessment', 'Authenticated Cloud Discovery & Assessment'] as const
export type Workflow = (typeof workflows)[number]

export const seedTypes = ['Domain', 'IP address', 'Netblock', 'URL', 'DNS record'] as const
export type SeedType = (typeof seedTypes)[number]

export interface Seed {
  id: string
  name: string
  type: SeedType
  addedAt: string
  updatedAt: string
  port: number
  network: string
}

export type ScanStatus = 'Running' | 'Completed' | 'Failed'
export interface Scan {
  id: string
  engine: 'Nuclei' | 'Amass' | 'Nmap'
  seed: string
  status: ScanStatus
  entities: number
  startedAt: string
  finishedAt?: string
}

export interface Issue {
  id: string
  name: string
  entity: string
  severity: Severity
  category: 'Network' | 'Web' | 'DNS' | 'Certificate'
  firstSeen: string
  lastSeen: string
  description: string
  remediation: string
}

export interface Entity {
  id: string
  name: string
  type: 'Domain' | 'IP address'
  country: string
  firstSeen: string
  lastSeen: string
  statusCode: number
  networkName: string
  cloudProvider: string
  responseHeader: string
}

export interface Technology {
  id: string
  name: string
  cpeType: 'Application' | 'Library' | 'Service' | 'Operating system'
  labels: string[]
  firstSeen: string
  lastSeen: string
}

export interface Collection {
  id: string
  name: string
  workflow: Workflow
  lastScan: string
  seeds: Seed[]
  scans: Scan[]
  issues: Issue[]
  entities: Entity[]
  technologies: Technology[]
}

const now = Date.now()
const ago = (h: number) => new Date(now - h * 3_600_000).toISOString()

const seedNames: [string, SeedType][] = [
  ['192.168.12.23', 'IP address'],
  ['almathali.example', 'URL'],
  ['https://portal.fintechksa.example/login', 'Domain'],
  ['internaltools.example', 'URL'],
  ['198.51.100.23', 'IP address'],
  ['https://pay.fintechksa.example/login', 'Netblock'],
  ['192.168.1.0/24', 'Netblock'],
  ['names.w1212.example', 'DNS record'],
  ['mydomain.example', 'Domain'],
  ['203.0.113.0/28', 'Netblock'],
  ['vpn.internaltools.example', 'Domain'],
]

const mkSeeds = (n: number, pre: string): Seed[] =>
  Array.from({ length: n }, (_, i) => {
    const [name, type] = seedNames[i % seedNames.length]
    return {
      id: `${pre}-seed-${i + 1}`,
      name: i < seedNames.length ? name : name.replace('.example', `-${i}.example`),
      type,
      addedAt: ago(24 * 40 - i * 13),
      updatedAt: ago(30 - i),
      port: [445, 443, 80, 8443, 22][i % 5],
      network: i % 2 ? 'Corporate WAN' : 'Fintech DMZ',
    }
  })

const engines: Scan['engine'][] = ['Nuclei', 'Amass', 'Nmap']
const statuses: ScanStatus[] = ['Running', 'Completed', 'Running', 'Running', 'Running', 'Failed', 'Completed', 'Completed']
const mkScans = (seeds: Seed[], n: number, pre: string): Scan[] =>
  Array.from({ length: n }, (_, i) => {
    const status = i < 8 ? statuses[i] : i % 5 === 0 ? 'Failed' : 'Completed'
    return {
      id: `${pre}-scan-${i + 1}`,
      engine: engines[i % 3],
      seed: seeds[(i * 3) % seeds.length].name,
      status,
      entities: [123, 456, 555, 134, 457, 234, 876, 456][i % 8] + i,
      startedAt: ago(i * 6 + 1),
      finishedAt: status === 'Running' ? undefined : ago(i * 6),
    }
  })

const issueTpl: Omit<Issue, 'id' | 'entity' | 'firstSeen' | 'lastSeen'>[] = [
  {
    name: 'TLS certificate expired',
    severity: 'medium',
    category: 'Network',
    description: 'The TLS certificate served on {e}:443 expired on 02 Apr 2026. Browsers and API clients reject the connection or show a warning.',
    remediation: 'Renew the certificate with your CA, deploy it to the load balancer and enable automatic renewal. Re-run the scan to confirm the issue is closed.',
  },
  {
    name: 'Exposed SMB service (445/tcp)',
    severity: 'high',
    category: 'Network',
    description: 'SMB is reachable from the internet on {e}. Exposed SMB is a common entry point for ransomware and credential relay attacks.',
    remediation: 'Block 445/tcp at the perimeter firewall and allow SMB only over VPN or from known management subnets.',
  },
  {
    name: 'Admin login page exposed',
    severity: 'critical',
    category: 'Web',
    description: 'An administrative login page on {e} is publicly reachable without IP restriction or MFA.',
    remediation: 'Put the admin portal behind SSO with MFA and restrict access to the corporate IP ranges.',
  },
  {
    name: 'Outdated Apache httpd 2.4.49',
    severity: 'low',
    category: 'Web',
    description: '{e} reports Apache httpd 2.4.49, which has known path traversal vulnerabilities.',
    remediation: 'Upgrade Apache httpd to the latest 2.4 release and hide the version banner.',
  },
  {
    name: 'Open DNS resolver',
    severity: 'info',
    category: 'DNS',
    description: '{e} answers recursive DNS queries from any source, which can be abused for amplification attacks.',
    remediation: 'Restrict recursion to internal clients or disable it on the public interface.',
  },
  {
    name: 'Missing HSTS header',
    severity: 'high',
    category: 'Web',
    description: 'Responses from {e} don’t include Strict-Transport-Security, so clients can be downgraded to HTTP.',
    remediation: 'Add “Strict-Transport-Security: max-age=31536000; includeSubDomains” to every HTTPS response.',
  },
  {
    name: 'SSH password authentication enabled',
    severity: 'medium',
    category: 'Network',
    description: 'SSH on {e} accepts password logins, exposing it to brute-force attempts.',
    remediation: 'Disable PasswordAuthentication in sshd_config and use key-based authentication only.',
  },
  {
    name: 'Subdomain takeover risk',
    severity: 'critical',
    category: 'DNS',
    description: 'A CNAME on {e} points to a deprovisioned cloud resource that anyone could claim.',
    remediation: 'Remove the dangling DNS record or re-claim the cloud resource it points to.',
  },
]
const issueEntities = ['192.168.12.23', 'almathali.example', 'https://po.fintechksa.example/login', 'internaltools.example', '198.51.100.23', 'https://po.fintechksa.example/login', '192.168.1.0/24', 'names.w1212.example']

const mkIssues = (n: number, pre: string): Issue[] =>
  Array.from({ length: n }, (_, i) => {
    const t = issueTpl[i % issueTpl.length]
    const entity = issueEntities[i % issueEntities.length]
    return { ...t, id: `${pre}-iss-${i + 1}`, entity, description: t.description.replace('{e}', entity), firstSeen: ago(72 + i * 5), lastSeen: ago(i * 3 + 1) }
  })

const entityTpl: [string, Entity['type'], string, string, string][] = [
  ['portal.fintechksa.example', 'Domain', 'Saudi Arabia', 'Northwind Hosting', 'Microsoft Azure'],
  ['api.almathali.example', 'Domain', 'Saudi Arabia', 'Northwind Hosting', 'Amazon Web Services'],
  ['198.51.100.23', 'IP address', 'Germany', 'Contoso Transit GmbH', 'Hetzner'],
  ['vpn.internaltools.example', 'Domain', 'United Arab Emirates', 'Gulf Datacenters', 'Oracle Cloud'],
  ['mail.almathali.example', 'Domain', 'Saudi Arabia', 'Northwind Hosting', 'Microsoft Azure'],
  ['203.0.113.14', 'IP address', 'Germany', 'Contoso Transit GmbH', 'Hetzner'],
  ['cdn.mydomain.example', 'Domain', 'United States', 'Fabrikam CDN', 'Cloudflare'],
  ['login.sso-portal.example', 'Domain', 'Ireland', 'Litware Networks', 'Google Cloud'],
]
const mkEntities = (n: number, pre: string): Entity[] =>
  Array.from({ length: n }, (_, i) => {
    const [name, type, country, networkName, cloudProvider] = entityTpl[i % entityTpl.length]
    const code = [404, 200, 301, 403, 200, 502, 200, 401][i % 8]
    return {
      id: `${pre}-ent-${i + 1}`,
      name: i < entityTpl.length ? name : name.replace(/^([^.]+)/, `$1-${i}`),
      type,
      country,
      firstSeen: ago(80 + i * 4),
      lastSeen: ago(i * 2 + 1),
      statusCode: code,
      networkName,
      cloudProvider,
      responseHeader: `HTTP/1.1 ${code} ${{ 200: 'OK', 301: 'Moved Permanently', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 502: 'Bad Gateway' }[code]} · Server: Microsoft-IIS/10.0 · Strict-Transport-Security: max-age=31536000`,
    }
  })

const techTpl: [string, Technology['cpeType'], string[]][] = [
  ['Apache httpd 2.4.49', 'Application', ['Production']],
  ['nginx 1.18.0', 'Application', ['Critical']],
  ['OpenSSH 8.2', 'Application', []],
  ['Microsoft IIS 10.0', 'Application', ['First logs', 'Windows', 'Web', 'Legacy']],
  ['WordPress 6.1', 'Application', ['Production', 'CMS', 'Web', 'Plugins']],
  ['jQuery 3.4.1', 'Library', ['Critical', 'Frontend', 'Outdated', 'Web']],
  ['Cloudflare CDN', 'Service', []],
  ['PHP 7.4', 'Application', []],
  ['Ubuntu 20.04', 'Operating system', ['Production']],
  ['OpenSSL 1.1.1k', 'Library', []],
]
const mkTech = (n: number, pre: string): Technology[] =>
  Array.from({ length: n }, (_, i) => {
    const [name, cpeType, labels] = techTpl[i % techTpl.length]
    return { id: `${pre}-tech-${i + 1}`, name: i < techTpl.length ? name : `${name} (${i})`, cpeType, labels, firstSeen: ago(90 + i * 3), lastSeen: ago(i + 1) }
  })

function mk(id: string, name: string, workflow: Workflow, seeds: number, issues: number, entities: number, tech: number): Collection {
  const s = mkSeeds(seeds, id)
  return {
    id,
    name,
    workflow,
    lastScan: ago(5),
    seeds: s,
    scans: mkScans(s, 20, id),
    issues: mkIssues(issues, id),
    entities: mkEntities(entities, id),
    technologies: mkTech(tech, id),
  }
}

export const seedCollections: Collection[] = [
  mk('almathali', 'Almathali', 'External Discovery & Assessment', 20, 43, 34, 85),
  mk('northwind-cloud', 'Northwind Cloud', 'Authenticated Cloud Discovery & Assessment', 5, 22, 12, 18),
]

/** Third collection for the limit-reached state (?limit=reached). */
export const thirdCollection = mk('fintech-ksa', 'Fintech KSA perimeter', 'External Discovery & Assessment', 11, 10, 32, 24)

export const MAX_COLLECTIONS = 3
export const labelPool = ['Production', 'Critical', 'First logs', 'Testing', 'Web', 'Legacy', 'CMS']
