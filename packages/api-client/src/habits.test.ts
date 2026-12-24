import { expect, it, vi } from 'vitest'
import { HabitStore, habitMonth, streakName } from './habits'

const board = (...kept: number[]) => ({
  days: ['2026-01-05', '2026-01-06', '2026-01-07'],
  today: 1,
  month: Array.from({ length: 31 }, (_, i) => (kept.includes(i - 4) ? 1 : 0)),
  habits: [
    {
      id: 'a',
      name: 'Lire',
      week: [0, 1, 2].map((day) => kept.includes(day)),
      streak: kept.length,
      best: 4,
    },
  ],
})
const week = (store: HabitStore) => store.getState().board?.habits[0]?.week

it('ticks at once, then takes the streak of the answer', async () => {
  const read = vi.fn().mockResolvedValue(board(0))
  const save = vi.fn().mockResolvedValue(true)
  const store = new HabitStore({ read, save })
  await store.reload()
  read.mockResolvedValue(board(0, 1))
  const ticked = store.tick('a', 1, true)
  expect(week(store)).toEqual([true, true, false])
  expect(store.getState().board?.habits[0]?.streak).toBe(1)
  expect(await ticked).toBe(true)
  expect(save).toHaveBeenCalledWith('a', '2026-01-06', true)
  expect(store.getState().board?.habits[0]?.streak).toBe(2)
})

it('takes a tick back when it was not saved', async () => {
  const read = vi.fn().mockResolvedValueOnce(board(0))
  const store = new HabitStore({
    read,
    save: () => Promise.reject(new Error('offline')),
  })
  await store.reload()
  read.mockRejectedValue(new Error('offline'))
  expect(await store.tick('a', 1, true)).toBe(false)
  expect(week(store)).toEqual([true, false, false])
  expect(store.getState().failed).toBe(true)
})

it('keeps a tick that an older answer does not know', async () => {
  let answer = (_: ReturnType<typeof board>) => {}
  let saved = (_: boolean) => {}
  const read = vi.fn().mockResolvedValueOnce(board())
  const store = new HabitStore({
    read,
    save: () => new Promise((resolve) => (saved = resolve)),
  })
  await store.reload()
  read.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  const reading = store.reload()
  const ticked = store.tick('a', 1, true)
  answer(board())
  await reading
  expect(week(store)).toEqual([false, true, false])
  read.mockResolvedValue(board(1))
  saved(true)
  await ticked
  expect(week(store)).toEqual([false, true, false])
})

it('lays the month out, from Monday to Sunday', () => {
  const { name, weeks, best } = habitMonth(board(0, 1))
  expect([name, best, weeks.length]).toEqual(['janvier', 4, 5])
  // The 1st of January 2026 is a Thursday.
  expect(weeks[0]?.map((day) => day?.date)).toEqual([
    undefined,
    undefined,
    undefined,
    1,
    2,
    3,
    4,
  ])
  expect(weeks[1]?.slice(0, 3)).toEqual([
    { date: 5, kept: 1, level: 3, state: 'past' },
    { date: 6, kept: 1, level: 3, state: 'today' },
    { date: 7, kept: 0, level: 0, state: 'ahead' },
  ])
  expect(habitMonth({ ...board(), habits: [] }).best).toBe(0)
})

it('tells a few habits from most of them', () => {
  const one = board(0)
  const habits = [1, 2, 3].flatMap(() => one.habits)
  const levels = [0, 1, 2, 3].map(
    (kept) =>
      habitMonth({ ...one, habits, month: [kept] }).weeks[0]?.find(Boolean)
        ?.level,
  )
  expect(levels).toEqual([0, 1, 2, 3])
})

it('colours the month with the tick, and only this month', async () => {
  const start = { ...board(), days: ['2025-12-31', '2026-01-01', '2026-01-02'] }
  const store = new HabitStore({
    read: vi.fn().mockResolvedValue(start),
    save: () => new Promise(() => {}),
  })
  await store.reload()
  void store.tick('a', 0, true)
  expect(store.getState().board?.month).toEqual(start.month)
  void store.tick('a', 1, true)
  expect(store.getState().board?.month[0]).toBe(1)
})

it('names a streak', () => {
  expect([0, 1, 12].map(streakName)).toEqual([
    '',
    '1 jour',
    '12 jours de suite',
  ])
})
