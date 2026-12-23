export const DAY_MINUTES = 24 * 60
const MINUTE_MS = 60_000

/** Times are minutes after midnight, on the user's clock. */
export interface QuietHours {
  enabled: boolean
  startMinute: number
  endMinute: number
  timeZone: string
}

/** 22:00 to 08:00, until the user chooses. */
export const DEFAULT_QUIET_HOURS: QuietHours = {
  enabled: true,
  startMinute: 22 * 60,
  endMinute: 8 * 60,
  timeZone: 'Europe/Paris',
}

function minuteOfDay(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at)
  const part = (type: 'hour' | 'minute') =>
    Number(parts.find((p) => p.type === type)?.value)
  return part('hour') * 60 + part('minute')
}

function isQuiet(minute: number, { startMinute, endMinute }: QuietHours) {
  return startMinute < endMinute
    ? minute >= startMinute && minute < endMinute
    : minute >= startMinute || minute < endMinute
}

/** `now`, or the end of the quiet hours when it falls in them. */
export function deliveryTime(now: Date, quiet: QuietHours): Date {
  if (!quiet.enabled) return now
  let at = now
  let minute = minuteOfDay(at, quiet.timeZone)
  // Once is enough, except the night the clocks go back: it lasts longer.
  while (isQuiet(minute, quiet)) {
    const wait = (quiet.endMinute - minute + DAY_MINUTES) % DAY_MINUTES
    const end = at.getTime() + wait * MINUTE_MS
    at = new Date(end - (end % MINUTE_MS))
    minute = minuteOfDay(at, quiet.timeZone)
  }
  return at
}
