/** Time helpers shared by the Discover areas (Data Stream, Unmanaged IPs, Attack Surface). */
export function timeAgo(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000))
  if (m < 1) return 'just now'
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`
  const d = Math.round(h / 24)
  return `${d} day${d === 1 ? '' : 's'} ago`
}

const pad = (n: number) => String(n).padStart(2, '0')
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "28 Oct 2026, 03:40 PM" */
export function stamp(iso: string) {
  const d = new Date(iso)
  const h = d.getHours() % 12 || 12
  return `${pad(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}, ${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

/** "Apr 09, 2026  17:19" (Attack Surface tables). */
export function shortStamp(iso: string) {
  const d = new Date(iso)
  return `${months[d.getMonth()]} ${pad(d.getDate())}, ${d.getFullYear()}  ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "Aug 27, 2026, 18:45:12" (Activity tooltip). */
export function longStamp(iso: string) {
  const d = new Date(iso)
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
