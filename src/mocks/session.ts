/**
 * Signed-in user (dummy). Switch role from the URL to review role variants:
 *   ?role=super (default) | mssp | client
 */
export type Role = 'super' | 'mssp' | 'client'

export const roleLabel: Record<Role, string> = {
  super: 'Super User',
  mssp: 'MSSP',
  client: 'Client',
}

export function currentRole(): Role {
  const r = new URLSearchParams(window.location.search).get('role')
  return r === 'mssp' || r === 'client' ? r : 'super'
}

export const currentUser = { name: 'Ahmed S.', fullName: 'Ahmed Sami', initials: 'AS', unreadNotifications: true }
