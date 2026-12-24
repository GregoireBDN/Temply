import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { HabitBoard } from './HabitBoard'

const api = vi.hoisted(() => ({
  habitControllerBoard: vi.fn(),
  habitControllerCreate: vi.fn(),
  habitControllerForget: vi.fn(),
  habitControllerKeep: vi.fn(),
  habitControllerRemove: vi.fn(),
  habitControllerRename: vi.fn(),
}))
const error = vi.hoisted(() => vi.fn())
vi.mock('@temply/api-client', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}))
vi.mock('sonner', () => ({ toast: { error } }))

const days = Array.from({ length: 7 }, (_, i) => `2026-01-0${5 + i}`)
const month = Array.from({ length: 31 }, (_, i) =>
  i === 7 ? 1 : i === 6 ? 2 : 0,
)
const habit = (id: string, name: string, kept: number[], streak = 0) => ({
  id,
  name,
  week: days.map((_, day) => kept.includes(day)),
  streak,
  best: streak,
})
const answer = (...habits: object[]) =>
  api.habitControllerBoard.mockResolvedValue({
    data: { days, today: 3, month, habits },
  })
const ok = { response: { ok: true } }
const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.resetAllMocks()
  answer(habit('a', 'Lire', [1, 2], 2), habit('b', 'Marcher', [2, 3], 12))
})

it('shows the streaks and the month', async () => {
  render(<HabitBoard />)
  expect(await screen.findByText('12 jours de suite')).toBeInTheDocument()
  expect(screen.getByText('Record : 12 jours')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'janvier' })).toBeInTheDocument()
  const week = screen.getByRole('row', { name: /^5/ })
  expect(
    within(week)
      .getAllByRole('cell')
      .map((day) => day.textContent),
  ).toEqual(['5 : 0', '6 : 0', '7 : 2', '8 : 1', '9', '10', '11'])
  expect(screen.getByText('8')).toHaveAttribute('aria-current', 'date')
})

it('keeps today with the circle', async () => {
  api.habitControllerKeep.mockResolvedValue(ok)
  render(<HabitBoard />)
  const circle = await screen.findByRole('checkbox', {
    name: 'Faite aujourd’hui : Lire',
  })
  answer(habit('a', 'Lire', [1, 2, 3], 3))
  await userEvent.click(circle)
  expect(circle).toBeChecked()
  expect(await screen.findByText('3 jours de suite')).toBeInTheDocument()
  expect(api.habitControllerKeep.mock.calls[0]?.[0].path).toEqual({
    id: 'a',
    day: '2026-01-08',
  })
})

it('takes the circle back when it was not saved', async () => {
  api.habitControllerForget.mockResolvedValue({})
  render(<HabitBoard />)
  const circle = await screen.findByRole('checkbox', {
    name: 'Faite aujourd’hui : Marcher',
  })
  await userEvent.click(circle)
  await waitFor(() => expect(error).toHaveBeenCalled())
  expect(circle).toBeChecked()
})

it('opens a habit on its days, without the keyboard', async () => {
  api.habitControllerKeep.mockResolvedValue(ok)
  render(<HabitBoard />)
  await userEvent.click(
    await screen.findByRole('button', {
      name: 'Ouvrir, Lire, 2 jours de suite',
    }),
  )
  expect(screen.getByRole('textbox')).not.toHaveFocus()
  expect(button('Vendredi')).toBeDisabled()
  answer(habit('a', 'Lire', [0, 1, 2], 3))
  await userEvent.click(button('Lundi'))
  expect(button('Lundi')).toHaveAttribute('aria-pressed', 'true')
  expect(api.habitControllerKeep.mock.calls[0]?.[0].path.day).toBe('2026-01-05')
})

it('invites to add the first habit, and adds it', async () => {
  answer()
  api.habitControllerCreate.mockResolvedValue(ok)
  render(<HabitBoard />)
  await userEvent.click(
    await screen.findByRole('button', { name: 'Ajouter une habitude' }),
  )
  expect(screen.getByRole('textbox')).toHaveFocus()
  await userEvent.type(screen.getByRole('textbox'), ' Lire ')
  answer(habit('a', 'Lire', []))
  await userEvent.click(button('Ajouter'))
  expect(await screen.findByText('Lire')).toBeInTheDocument()
  expect(api.habitControllerCreate.mock.calls[0]?.[0].body).toEqual({
    name: 'Lire',
  })
})

it('asks before it erases', async () => {
  api.habitControllerRemove.mockResolvedValue(ok)
  render(<HabitBoard />)
  await userEvent.click(await screen.findByRole('button', { name: /Lire/ }))
  await userEvent.click(button('Effacer'))
  expect(api.habitControllerRemove).not.toHaveBeenCalled()
  answer(habit('b', 'Marcher', []))
  await userEvent.click(button('Effacer'))
  await waitFor(() => expect(screen.queryByText('Lire')).toBeNull())
  expect(api.habitControllerRemove.mock.calls[0]?.[0].path).toEqual({ id: 'a' })
})

it('offers to try again', async () => {
  api.habitControllerBoard.mockResolvedValue({})
  render(<HabitBoard />)
  answer(habit('a', 'Lire', []))
  await userEvent.click(
    await screen.findByRole('button', { name: 'Réessayer' }),
  )
  expect(await screen.findByText('Lire')).toBeInTheDocument()
})
