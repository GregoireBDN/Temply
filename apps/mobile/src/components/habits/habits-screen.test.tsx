import {
  habitControllerBoard,
  habitControllerCreate,
  habitControllerKeep,
  habitControllerRemove,
} from '@temply/api-client'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert } from 'react-native'
import HabitsScreen from '@/app/(app)/habits'
import WriteHabitSheet from '@/app/(app)/habits/write'
import { HabitsProvider } from './habits-provider'

const mockRouter = { push: jest.fn(), back: jest.fn() }
let mockParams: { id?: string } = {}
jest.mock('@temply/api-client', () => ({
  ...jest.requireActual('@temply/api-client'),
  habitControllerBoard: jest.fn(),
  habitControllerCreate: jest.fn(),
  habitControllerKeep: jest.fn(),
  habitControllerRemove: jest.fn(),
}))
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}))

const days = Array.from({ length: 7 }, (_, i) => `2026-01-0${5 + i}`)
const month = Array.from({ length: 31 }, (_, i) => (i === 6 ? 1 : 0))
const habit = (kept: number[], streak: number) => ({
  id: 'a',
  name: 'Lire',
  week: days.map((_, day) => kept.includes(day)),
  streak,
  best: 9,
})
const answer = (...habits: object[]) =>
  jest
    .mocked(habitControllerBoard)
    .mockResolvedValue({ data: { days, today: 3, month, habits } } as never)
const ok = { response: { ok: true } } as never
const show = (sheet = false) =>
  render(
    <HabitsProvider>
      <HabitsScreen />
      {sheet ? <WriteHabitSheet /> : null}
    </HabitsProvider>,
  )

beforeEach(() => {
  jest.clearAllMocks()
  mockParams = {}
  answer(habit([1, 2], 2))
})

it('ticks today, and shows the new streak', async () => {
  jest.mocked(habitControllerKeep).mockResolvedValue(ok)
  await show()
  const circle = await screen.findByRole('checkbox', {
    name: 'Lire, 2 jours de suite',
  })
  expect(screen.getByText('Record : 9 jours')).toBeTruthy()
  expect(screen.getByLabelText('7, 1 faite')).toBeTruthy()
  expect(screen.getByLabelText('8, aujourd’hui, 0 faite')).toBeTruthy()
  answer(habit([1, 2, 3], 3))
  await fireEvent.press(circle)
  expect(await screen.findByText('3 jours de suite')).toBeTruthy()
  expect(jest.mocked(habitControllerKeep).mock.calls[0]?.[0].path).toEqual({
    id: 'a',
    day: '2026-01-08',
  })
})

it('opens a habit', async () => {
  await show()
  await fireEvent.press(await screen.findByLabelText(/^Ouvrir Lire/))
  expect(mockRouter.push).toHaveBeenCalledWith({
    pathname: '/habits/write',
    params: { id: 'a' },
  })
})

it('asks before it erases', async () => {
  jest.mocked(habitControllerRemove).mockResolvedValue(ok)
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
  await show()
  await fireEvent.press(await screen.findByLabelText('Effacer Lire'))
  expect(habitControllerRemove).not.toHaveBeenCalled()
  answer()
  alert.mock.calls[0]?.[2]?.[1]?.onPress?.()
  expect(await screen.findByText('Aucune habitude')).toBeTruthy()
})

it('ticks a forgotten day in the sheet', async () => {
  jest.mocked(habitControllerKeep).mockResolvedValue(ok)
  mockParams = { id: 'a' }
  await show(true)
  const monday = await screen.findByRole('checkbox', { name: 'Lundi' })
  expect(screen.getByRole('checkbox', { name: 'Vendredi' })).toBeDisabled()
  answer(habit([0, 1, 2], 3))
  await fireEvent.press(monday)
  await waitFor(() => expect(monday).toBeChecked())
  expect(jest.mocked(habitControllerKeep).mock.calls[0]?.[0].path.day).toBe(
    '2026-01-05',
  )
})

it('adds a habit in the sheet, and closes it', async () => {
  jest.mocked(habitControllerCreate).mockResolvedValue(ok)
  await show(true)
  await fireEvent.changeText(screen.getByLabelText('Nom'), ' Marcher ')
  await fireEvent.press(screen.getByRole('button', { name: 'Ajouter' }))
  await waitFor(() => expect(mockRouter.back).toHaveBeenCalled())
  expect(jest.mocked(habitControllerCreate).mock.calls[0]?.[0].body).toEqual({
    name: 'Marcher',
  })
})

it('offers to try again', async () => {
  jest.mocked(habitControllerBoard).mockResolvedValue({} as never)
  await show()
  expect(await screen.findByText('Réessayer')).toBeTruthy()
})
