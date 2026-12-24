const DAY = 24 * 60 * 60 * 1000

const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

/** « Aujourd’hui », « Hier », then the date, on the clock of this device. */
export function noteDay(iso: string, now = new Date()): string {
  const date = new Date(iso)
  // Rounded: a day of 23 or 25 hours is still one day.
  const days = Math.round((midnight(now) - midnight(date)) / DAY)
  if (days <= 0) return 'Aujourd’hui'
  if (days === 1) return 'Hier'
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}
