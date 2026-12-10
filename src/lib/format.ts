const dt = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
export const formatDateTime = (iso: string) => dt.format(new Date(iso))
export const formatNumber = (n: number) => new Intl.NumberFormat('en-US').format(n)
