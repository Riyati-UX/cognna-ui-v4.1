/** Date helpers shared by the Detect › Custom / Vulnerability / Threat Intel patterns ("26 Sep 2026", "03:40 PM"). */
const day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })

export const fmtDay = (iso: string) => day.format(new Date(iso))
export const fmtTime = (iso: string) => time.format(new Date(iso))
export const fmtDayTime = (iso: string) => `${fmtDay(iso)}  ${fmtTime(iso)}`
