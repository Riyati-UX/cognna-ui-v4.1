import type { Organization } from '../types'

// Deterministic dummy data for "Manage Organizations" (Figma Pattern / Organizations / *).
export const sectors = ['Bank', 'Education', 'Healthcare', 'Arts', 'Restaurant', 'Electric', 'Finance', 'Academia', 'Activates']
export const tags = ['GPO', 'Intune', 'Existing', 'Manual', 'Patch manager', 'Benign', 'Incident']
export const addedByUsers = [
  { name: 'Mohammed Adam', email: 'mohammed@cognna.com' },
  { name: 'Khalil hashem', email: 'khalil@cognna.com' },
  { name: 'Sara Aymen', email: 'sara@cognna.com' },
  { name: 'Ahmed yaser', email: 'ahmed@cognna.com' },
  { name: 'Dai Saad', email: 'dales@cognna.com' },
]

const names = [
  'Aramco Saudi Company', 'Mamlaka-Corp', 'Futureminds academy of science and technology', 'Riyadh Health Cluster',
  'Najd Logistics', 'Gulf Retail Group', 'Desert Energy', 'Al Noor Bank', 'Tihama Telecom', 'Red Sea Hospitality',
  'Qassim University', 'Jeddah Port Authority', 'Hijaz Insurance', 'Eastern Grid Co.', 'Asir Water',
  'Tabuk Manufacturing', 'Al Ula Heritage', 'Dammam Fintech', 'Makkah Transit', 'Madinah Clinics',
  'Yanbu Petrochem', 'Abha Schools', 'Hail Foods', 'Jazan Agritech', 'Najran Mining',
  'Al Khobar Media', 'Taif Roses Co.', 'Neom Labs', 'Kafd Capital', 'Diriyah Arts',
  'Sudair Solar', 'Al Jouf Farms', 'Rabigh Refining', 'Unaizah Trading', 'Khamis Defense Supply',
  'Baha Tourism', 'Hofuf Textiles', 'Arar Cement', 'Sakaka Retail', 'Qatif Seafood',
  'Jubail Steel', 'Al Wajh Resorts', 'Duba Shipping', 'Umluj Marine', 'Bisha Dates',
  'Rafha Pharma', 'Turaif Phosphate', 'Zulfi Automotive', 'Majmaah Software', 'Shaqra Ceramics',
]

export const organizations: Organization[] = names.map((name, i) => {
  const mssp = i % 3 !== 2
  return {
    id: `org-${i + 1}`,
    name,
    type: mssp ? 'MSSP' : 'Client',
    clientCount: mssp ? (i % 4) + 1 : undefined,
    expired: i % 7 === 1,
    sector: sectors[(i * 5) % sectors.length],
    tags: [tags[i % tags.length], tags[(i + 2) % tags.length], tags[(i + 4) % tags.length], tags[(i + 5) % tags.length]],
    addedBy: addedByUsers[(i * 3) % addedByUsers.length],
    assets: 12 + ((i * 37) % 180),
  }
})
