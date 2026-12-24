import { expect, it } from 'vitest'
import { byDay, dayName } from './days'

const now = new Date(2026, 11, 24, 0, 30)
const day = (...at: [number, number, number, number, number]) =>
  dayName(new Date(...at).toISOString(), now)

it('names the day, not the hours since', () => {
  expect(day(2026, 11, 24, 0, 5)).toBe('Aujourd’hui')
  expect(day(2026, 11, 23, 23, 50)).toBe('Hier')
  expect(day(2026, 11, 22, 23, 50)).toBe('22 décembre')
  expect(day(2025, 11, 31, 12, 0)).toBe('31 décembre 2025')
})

it('puts the rows of a day together, and keeps their order', () => {
  const rows = ['2020-01-02T12:00', '2020-01-02T10:00', '2020-01-01T12:00']
  expect(byDay(rows, (row) => row)).toEqual([
    { title: '2 janvier 2020', rows: rows.slice(0, 2) },
    { title: '1 janvier 2020', rows: rows.slice(2) },
  ])
})
