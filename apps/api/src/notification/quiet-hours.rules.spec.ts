import { describe, expect, it } from 'vitest'
import { DEFAULT_QUIET_HOURS, deliveryTime } from './quiet-hours.rules'

/** 22:00 to 08:00 in Paris: UTC+1 in winter, UTC+2 in summer. */
const night = DEFAULT_QUIET_HOURS
const at = (iso: string, quiet = night) =>
  deliveryTime(new Date(iso), quiet).toISOString()

describe('deliveryTime', () => {
  it.each([
    ['during the day', '2026-01-10T12:34:56.000Z', '2026-01-10T12:34:56.000Z'],
    ['a minute before', '2026-01-10T20:59:59.000Z', '2026-01-10T20:59:59.000Z'],
    ['as they start', '2026-01-10T21:00:00.000Z', '2026-01-11T07:00:00.000Z'],
    ['after midnight', '2026-01-10T23:30:30.500Z', '2026-01-11T07:00:00.000Z'],
    [
      'just before the end',
      '2026-01-11T06:59:59.999Z',
      '2026-01-11T07:00:00.000Z',
    ],
    ['as they end', '2026-01-11T07:00:00.000Z', '2026-01-11T07:00:00.000Z'],
    // The clocks go back on October 25, 2026: that night lasts an hour more.
    [
      'the longer night',
      '2026-10-24T21:00:00.000Z',
      '2026-10-25T07:00:00.000Z',
    ],
  ])('%s', (_, now, expected) => expect(at(now)).toBe(expected))

  it('follows hours of the same day, and the time zone', () => {
    const nap = {
      enabled: true,
      startMinute: 13 * 60,
      endMinute: 14 * 60 + 30,
      timeZone: 'America/New_York',
    }
    expect(at('2026-01-10T18:10:00Z', nap)).toBe('2026-01-10T19:30:00.000Z')
    expect(at('2026-01-10T12:10:00Z', nap)).toBe('2026-01-10T12:10:00.000Z')
  })

  it('waits for nothing once turned off', () => {
    const now = '2026-01-10T23:00:00.000Z'
    expect(at(now, { ...night, enabled: false })).toBe(now)
  })
})
