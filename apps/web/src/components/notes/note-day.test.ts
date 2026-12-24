import { expect, it } from 'vitest'
import { noteDay } from './note-day'

const now = new Date(2026, 11, 24, 0, 30)
const day = (...at: [number, number, number, number, number]) =>
  noteDay(new Date(...at).toISOString(), now)

it('names the day, not the hours since', () => {
  expect(day(2026, 11, 24, 0, 5)).toBe('Aujourd’hui')
  expect(day(2026, 11, 23, 23, 50)).toBe('Hier')
  expect(day(2026, 11, 22, 23, 50)).toBe('22 déc.')
  expect(day(2025, 11, 31, 12, 0)).toBe('31 déc. 2025')
})
