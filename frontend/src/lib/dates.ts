const dateTime = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
const shortDate = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' })

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))

/** First instant of a local calendar day, as a UTC timestamp. */
export const startOfDay = (day: string) => new Date(`${day}T00:00`).toISOString()

/** First instant of the following local day, because the API treats the end date as exclusive. */
export function endOfDay(day: string): string {
  const date = new Date(`${day}T00:00`)
  date.setDate(date.getDate() + 1)
  return date.toISOString()
}
