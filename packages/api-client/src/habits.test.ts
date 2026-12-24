import { expect, it, vi } from 'vitest'
import { HabitStore, habitFigures, streakName } from './habits'

const board = (...kept: number[]) => ({
  days: ['2026-01-05', '2026-01-06', '2026-01-07'],
  today: 1,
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

it('adds up the week, and names a streak', () => {
  expect(habitFigures(board(0, 1))).toEqual({
    week: [1, 1, 0],
    total: 2,
    best: 4,
  })
  expect(habitFigures({ ...board(), habits: [] }).best).toBe(0)
  expect([0, 1, 12].map(streakName)).toEqual([
    '',
    '1 jour',
    '12 jours de suite',
  ])
})
