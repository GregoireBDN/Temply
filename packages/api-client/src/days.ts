const DAY = 24 * 60 * 60 * 1000

const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

/** « Aujourd’hui », « Hier », then the date, on the clock of this device. */
export function dayName(iso: string, now = new Date()): string {
  const date = new Date(iso)
  // Rounded: a day of 23 or 25 hours is still one day.
  const days = Math.round((midnight(now) - midnight(date)) / DAY)
  if (days <= 0) return 'Aujourd’hui'
  if (days === 1) return 'Hier'
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

/** The rows of each day together, in the order they come. */
export function byDay<T>(rows: readonly T[], date: (row: T) => string) {
  const days = new Map<string, T[]>()
  for (const row of rows) {
    const title = dayName(date(row))
    const day = days.get(title)
    if (day) day.push(row)
    else days.set(title, [row])
  }
  return [...days].map(([title, items]) => ({ title, rows: items }))
}
