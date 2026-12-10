import type { User } from '../types'

export const users: User[] = [
  {
    id: 'u1',
    name: 'Sara Al-Qahtani',
    email: 'sara@example.com',
    role: 'Admin',
    active: true,
    lastSeen: '2026-12-10T08:55:00Z',
  },
  {
    id: 'u2',
    name: 'Omar Haddad',
    email: 'omar@example.com',
    role: 'Analyst',
    active: true,
    lastSeen: '2026-12-10T08:30:00Z',
  },
  {
    id: 'u3',
    name: 'Lina Mansour',
    email: 'lina@example.com',
    role: 'Analyst',
    active: true,
    lastSeen: '2026-12-09T18:10:00Z',
  },
  {
    id: 'u4',
    name: 'Yousef Nasser',
    email: 'yousef@example.com',
    role: 'Viewer',
    active: false,
    lastSeen: '2026-11-28T12:00:00Z',
  },
]
