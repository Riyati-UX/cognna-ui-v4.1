import type { HuntSchedule } from '@/mocks/investigate/huntBuilder'

export const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : xs.length === 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]}`)

export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm
  const ap = h >= 12 ? 'PM' : 'AM'
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`
}

export function formatDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`

/** "Weekly, on Mon, Tue, and Fri at 10:25 AM" — the Schedule row badge and the toasts. */
export function describeSchedule(s: HuntSchedule) {
  const at = `at ${formatTime(s.startTime)}`
  const days = [...s.weekdays].sort().map((d) => weekdayShort[d])
  const until = s.endDate ? `, until ${formatDate(s.endDate)}` : ''
  switch (s.repeat) {
    case 'never':
      return `Once, on ${formatDate(s.startDate)} ${at}`
    case 'daily':
      return `Daily ${at}${until}`
    case 'weekly':
      return `Weekly, on ${list(days)} ${at}${until}`
    case 'monthly': {
      const day = ord(Number(s.startDate.slice(8, 10)))
      const months = [...s.monthDays].sort((a, b) => a - b).map((m) => monthShort[m])
      return `Monthly, on the ${day}${months.length && months.length < 12 ? ` of ${list(months)}` : ''} ${at}${until}`
    }
    case 'custom': {
      const unit = s.every === 1 ? s.unit : `${s.every} ${s.unit}s`
      const on = s.unit === 'week' && days.length ? ` on ${list(days)}` : ''
      return `Every ${unit}${on} ${at}${until}`
    }
  }
}
