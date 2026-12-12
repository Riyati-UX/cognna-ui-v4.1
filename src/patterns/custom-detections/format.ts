/** Date helpers shared by the Detect › Custom / Vulnerability / Threat Intel patterns ("26 Sep 2026", "03:40 PM"). */
const mon = new Intl.DateTimeFormat('en-US', { month: 'short' })
const day = { format: (d: Date) => `${String(d.getDate()).padStart(2, '0')} ${mon.format(d)} ${d.getFullYear()}` }
const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })

export const fmtDay = (iso: string) => day.format(new Date(iso))
export const fmtTime = (iso: string) => time.format(new Date(iso))
export const fmtDayTime = (iso: string) => `${fmtDay(iso)}  ${fmtTime(iso)}`
