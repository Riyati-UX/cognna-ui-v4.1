/** Dummy data for Settings › Plan and Billing. Fictional people and orgs only. */

export type PlanId = 'starter' | 'business' | 'advanced' | 'enterprise'
export type SubStatus = 'active' | 'trial' | 'cancelled' | 'expired'

export interface PlanDef {
  id: PlanId
  name: string
  description: string
  /** Summary / Main details row: [label, value, accent?] */
  meta: [string, string, boolean?][]
  /** Plan card highlights: [label, value, included] */
  highlights: [string, string, boolean][]
}

export const planDefs: Record<PlanId, PlanDef> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    description: 'Designed for small organizations or startups that need essential security monitoring with cost efficiency.',
    meta: [
      ['Delivery Model', 'Automated AI'],
      ['Endpoint Monitoring', 'Basic visibility'],
      ['Log Retention', '3 months', true],
      ['Management & Access', '3 users'],
    ],
    highlights: [
      ['SLAs', 'Default', true],
      ['Threat Hunting', 'Not included', false],
      ['Log Retention', '3 months', true],
      ['AI Assistant', 'None', false],
      ['Custom Detections', 'None', false],
    ],
  },
  business: {
    id: 'business',
    name: 'Business MDR',
    description: 'For organizations needing stronger visibility, proactive hunting, and executive-level reporting.',
    meta: [
      ['Delivery Model', '24/7 Managed SOC'],
      ['Threat Hunting', 'Monthly'],
      ['Custom Detections', '5 requests/year', true],
      ['Management & Access', '5 users'],
    ],
    highlights: [
      ['SLAs', 'Default', true],
      ['Threat Hunting', 'Monthly', true],
      ['Log Retention', '12 months', true],
      ['AI Assistant', 'None', false],
      ['Custom Detections', 'None', false],
    ],
  },
  advanced: {
    id: 'advanced',
    name: 'Advanced MDR',
    description: 'Built for growing mid-market companies requiring managed detection and response with human oversight.',
    meta: [
      ['Delivery Model', '24/7 Managed SOC'],
      ['Incident Response', '15 hrs/year'],
      ['Custom Detections', '15 hours/year', true],
      ['AI Assistant', 'Included'],
    ],
    highlights: [
      ['SLAs', 'Default', true],
      ['Threat Hunting', 'Monthly + Log Discovery', true],
      ['Log Retention', '12 months', true],
      ['AI Assistant', 'Included', true],
      ['Custom Detections', '15 hours/year', true],
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise MDR',
    description: 'For large enterprises, critical infrastructure, banks, & highly regulated sectors requiring full-scale managed cyber defense.',
    meta: [
      ['Delivery Model', 'Designated Guardian'],
      ['Incident Response', '50 hrs/year'],
      ['Custom Detections', '50 hours/year', true],
      ['AI Assistant', 'Included'],
    ],
    highlights: [
      ['SLAs', 'Priority Support', true],
      ['Threat Hunting', 'Advanced', true],
      ['Log Retention', '12 months', true],
      ['AI Assistant', 'Included', true],
      ['Custom Detections', '50 hours/year', true],
    ],
  },
}

export const planOrder: PlanId[] = ['starter', 'business', 'advanced', 'enterprise']

/** Compare Plans table: group → rows of [capability, starter, business, advanced, enterprise]. */
export const compareGroups: { title: string; rows: [string, string, string, string, string][] }[] = [
  {
    title: 'Service & Operational Model',
    rows: [
      ['Delivery Model', 'Automated AI', '24/7 Managed SOC', '24/7 Managed SOC', 'Designated Guardian'],
      ['Periodic Business Review', 'Not included', 'Quarterly', 'Quarterly', 'Quarterly'],
      ['Tech. Account Manager (TAM)', 'Not included', 'Not included', 'Not included', 'Quarterly reviews'],
      ['Onboarding & Support', 'Self-service', '8 hours', '16 hours', 'Designated engineer'],
      ['SLAs', 'Default', 'Default', 'Default', 'Priority Support'],
    ],
  },
  {
    title: 'Monitoring & Intelligence',
    rows: [
      ['Endpoint Monitoring', 'Basic visibility', 'Full EDR', 'Full EDR', 'Large-scale'],
      ['Threat Intelligence', 'Not included', 'Premium', 'Premium', 'Premium'],
      ['Threat Hunting', 'Not included', 'Monthly', 'Monthly + Log Discovery', 'Advanced'],
      ['Attack Surface Scans', 'Not included', '4 annual scans', '12 annual scans', '50 annual scans'],
    ],
  },
  {
    title: 'Platform & Access',
    rows: [
      ['Log Retention', '3 months', '12 months', '12 months', '12 months'],
      ['Minimum number of billed endpoints', '10', '50', '250', '500'],
      ['Maximum number of allowed endpoints', '49', '249', '499', 'Infinity'],
      ['Management & Access', '3 users', '5 users', '10 users', '50 users'],
      ['Reporting & Dashboards', 'Standard', 'Standard', 'Advanced (Custom)', 'Advanced (Executive)'],
      ['AI Assistant', 'Not included', 'Not included', 'Included', 'Included'],
    ],
  },
  {
    title: 'Response & Remediation',
    rows: [
      ['Custom Detections', 'Not included', '5', '15 hours/year', '100'],
      ['Remote Incident Response', 'Not included', 'Not included', '15 hours/year', '50 hours/year'],
    ],
  },
]

/** "All features" panel of the current plan: group → [label, value, included]. */
export function allFeatures(plan: PlanId): { title: string; items: [string, string, boolean][] }[] {
  const col = planOrder.indexOf(plan) + 1
  const map: Record<string, string> = {
    'Tech. Account Manager (TAM)': 'Tech. Account Manager (TAM)',
    'Minimum number of billed endpoints': 'Min. No. of billed endpoints',
    'Maximum number of allowed endpoints': 'Max. No. of allowed endpoints',
    'Remote Incident Response': 'Remote IR (RIR)',
  }
  return compareGroups.map((g) => ({
    title: g.title,
    items: g.rows.map((r) => [map[r[0]] ?? r[0], r[col], r[col] !== 'Not included' && r[col] !== 'None']),
  }))
}

export interface Consumption {
  id: string
  title: string
  description: string
  used: number
  limit: number
  unit?: string
  /** Requests in review (second, gray segment of the bar). */
  reserved?: number
}

const consumptionsByPlan: Record<PlanId, Consumption[]> = {
  starter: [
    { id: 'endpoints', title: 'Number of allowed endpoints', description: 'Includes basic endpoint visibility for up to 49 endpoints.', used: 22, limit: 49 },
    { id: 'users', title: 'Management & Access', description: 'Supports access for up to 3 users.', used: 3, limit: 3 },
  ],
  business: [
    { id: 'endpoints', title: 'Number of allowed endpoints', description: 'Includes comprehensive Endpoint Detection & Response (EDR) with full agent licensing and detections', used: 180, limit: 249 },
    { id: 'users', title: 'Management & Access', description: 'Supports access for up to 5 users.', used: 4, limit: 5 },
    { id: 'asm', title: 'Attack Surface Management', description: 'Includes 4 annual Attack Surface Scans.', used: 2, limit: 4 },
    { id: 'onboarding', title: 'Onboarding & Support', description: 'Provides 8 hours of onboarding and support assistance.', used: 6, limit: 8 },
    { id: 'detections', title: 'Custom Detection Requests', description: 'Allows for 5 custom detection rule requests per annual cycle', used: 2, limit: 5, reserved: 1 },
  ],
  advanced: [
    { id: 'endpoints', title: 'Number of allowed endpoints', description: 'Includes comprehensive Endpoint Detection & Response (EDR) with full agent licensing and detections', used: 220, limit: 499 },
    { id: 'users', title: 'Management & Access', description: 'Supports access for up to 10 users.', used: 9, limit: 10 },
    { id: 'asm', title: 'Attack Surface Management', description: 'Includes 12 annual Attack Surface Scans.', used: 12, limit: 12 },
    { id: 'onboarding', title: 'Onboarding & Support', description: 'Provides 16 hours of onboarding and support assistance.', used: 8, limit: 16 },
    { id: 'detections', title: 'Custom Detection Requests', description: 'Allows for 20 custom detection rule requests per annual cycle', used: 8, limit: 20, reserved: 2 },
    { id: 'rir', title: 'Remote Incident Response (RIR)', description: 'Includes 15 hours of Remote Incident Response services annually', used: 9, limit: 15, reserved: 2, unit: 'hrs' },
  ],
  enterprise: [
    { id: 'endpoints', title: 'Number of allowed endpoints', description: 'Large-scale Endpoint Detection & Response (EDR) with no upper endpoint limit', used: 1840, limit: 5000 },
    { id: 'users', title: 'Management & Access', description: 'Supports access for up to 50 users.', used: 31, limit: 50 },
    { id: 'asm', title: 'Attack Surface Management', description: 'Includes 50 annual Attack Surface Scans.', used: 18, limit: 50 },
    { id: 'onboarding', title: 'Onboarding & Support', description: 'A designated engineer supports onboarding and tuning.', used: 40, limit: 80, unit: 'hrs' },
    { id: 'detections', title: 'Custom Detection Requests', description: 'Allows for 100 custom detection rule requests per annual cycle', used: 37, limit: 100, reserved: 4 },
    { id: 'rir', title: 'Remote Incident Response (RIR)', description: 'Includes 50 hours of Remote Incident Response services annually', used: 12, limit: 50, unit: 'hrs' },
  ],
}

export const consumptionsFor = (p: PlanId) => structuredClone(consumptionsByPlan[p])

export type AddonState = 'available' | 'requested' | 'active'
export interface Addon {
  id: string
  title: string
  description: string
  state: AddonState
  unit: string
  used?: number
  limit?: number
  /** An adjust-volume request is waiting for Customer Success. */
  adjustPending?: number
}

export const addons: Addon[] = [
  {
    id: 'va',
    title: 'Vulnerability Assessment (VA)',
    description:
      'Run native Tenable-powered agent and infrastructure network active scans without leaving Cognna Nexus. Centralize execution and reporting in one place to streamline visibility and focus on remediation.',
    state: 'available',
    unit: 'IPs',
  },
  {
    id: 'asm',
    title: 'Attack Surface Scans',
    description: 'Expand your security coverage by adding Attack Surface Scans to your plan, or increase your current limit to run more frequent scans.',
    state: 'available',
    unit: 'Scans',
  },
]

export interface BillingInfo {
  firstName: string
  lastName: string
  companyName: string
  companyEmail: string
  phone: string
  taxId: string
  country: string
  city: string
  zip: string
  address: string
}

export const billingInfo: BillingInfo = {
  firstName: 'Ahmed',
  lastName: 'Sami',
  companyName: 'Northwind Security Ltd',
  companyEmail: 'billing@northwind-sec.example',
  phone: '+966 11 520 2654',
  taxId: '52142025',
  country: 'Saudi Arabia',
  city: 'Riyadh',
  zip: '12271',
  address: 'Riyadh, Al Olaya district, 5201 King Fahd Rd',
}

export const countries: Record<string, string[]> = {
  'Saudi Arabia': ['Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Mecca', 'Medina'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah'],
  Qatar: ['Doha', 'Al Rayyan'],
  Bahrain: ['Manama', 'Muharraq'],
  Kuwait: ['Kuwait City', 'Hawalli'],
  Egypt: ['Cairo', 'Alexandria', 'Giza'],
  Jordan: ['Amman', 'Irbid'],
}
