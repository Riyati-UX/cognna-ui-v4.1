import { Building06Icon, FileSearchIcon, FlashIcon } from '@hugeicons/core-free-icons'
import type { Tone } from '@/components/ui/Badge'
import type { IconSvgElement } from '@/components/ui/Icon'
import type { TierId } from '@/mocks/settings/myOrganization'

/** Escalation tiers (Figma "Pattern / Organizations / Escalation matrix" 94:4215). */
export const escalationTiers: { id: TierId; name: string; focus: string; body: string; tone: Tone; icon: IconSvgElement }[] = [
  {
    id: 1,
    name: 'First Responders',
    focus: 'Tactical / immediate action',
    body: 'Contacted first. Can isolate hosts, block accounts and act within minutes.',
    tone: 'blue',
    icon: FlashIcon,
  },
  {
    id: 2,
    name: 'Experts',
    focus: 'Technical investigation / deep dive',
    body: 'System and application owners who support root-cause analysis.',
    tone: 'violet',
    icon: FileSearchIcon,
  },
  {
    id: 3,
    name: 'Management',
    focus: 'High-level notification / business impact',
    body: 'Informed of critical incidents and accountable for business decisions.',
    tone: 'yellow',
    icon: Building06Icon,
  },
]

export const tierLabel = (id: TierId) => `Tier ${id} · ${escalationTiers[id - 1].name}`

/** "20 Oct 2026, 16:10 (yesterday)" */
export function fmtUpdated(iso: string) {
  const d = new Date(iso)
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const days = Math.floor((Date.now() - d.getTime()) / 864e5)
  const rel = days <= 0 ? 'today' : days === 1 ? 'yesterday' : null
  return `${day}, ${time}${rel ? ` (${rel})` : ''}`
}

export const fmtShort = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
}

/** Valid email; also catches common TLD typos (".con", ".cmo"). */
export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) && !/\.(con|cmo|cpm|comm|vom)$/i.test(v.trim())
