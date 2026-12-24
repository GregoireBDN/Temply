import {
  noteControllerList,
  noteControllerRemove,
  noteControllerUpdate,
} from '@temply/api-client'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert } from 'react-native'
import NotesScreen from '@/app/(app)/notes'

const mockPush = jest.fn()
jest.mock('@temply/api-client', () => ({
  PagedList: jest.requireActual('@temply/api-client').PagedList,
  byDay: jest.requireActual('@temply/api-client').byDay,
  noteControllerSummary: jest.fn(async () => ({
    data: { open: 12, done: 34 },
  })),
  noteControllerList: jest.fn(),
  noteControllerRemove: jest.fn(),
  noteControllerUpdate: jest.fn(),
}))
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (run: () => void) =>
    jest.requireActual('react').useEffect(run, [run]),
}))

const note = {
  id: 'a',
  text: 'Un vélo',
  doneAt: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
}
const list = jest.mocked(noteControllerList)
const answer = (items: object[]) =>
  list.mockResolvedValue({ data: { items, total: items.length } } as never)

beforeEach(() => jest.clearAllMocks())

it('ticks a note off', async () => {
  answer([note])
  jest.mocked(noteControllerUpdate).mockResolvedValue({ data: note } as never)
  await render(<NotesScreen />)
  await fireEvent.press(await screen.findByRole('checkbox'))
  expect(noteControllerUpdate).toHaveBeenCalledWith({
    path: { id: 'a' },
    body: { done: true },
  })
})

it('erases a note only after the system asked', async () => {
  answer([note])
  jest
    .mocked(noteControllerRemove)
    .mockResolvedValue({ response: { ok: true } } as never)
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined)
  await render(<NotesScreen />)
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Effacer Un vélo' }),
  )
  expect(noteControllerRemove).not.toHaveBeenCalled()
  answer([])
  alert.mock.calls[0]?.[2]?.[1]?.onPress?.()
  expect(await screen.findByText('Rien à faire')).toBeTruthy()
})

it('opens a note to change it', async () => {
  answer([note])
  await render(<NotesScreen />)
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Ouvrir Un vélo' }),
  )
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/notes/write',
    params: { id: 'a', text: 'Un vélo' },
  })
})

it('shows the notes done, by their count', async () => {
  answer([])
  await render(<NotesScreen />)
  await fireEvent.press(
    await screen.findByRole('radio', { name: 'Faites, 34' }),
  )
  await waitFor(() =>
    expect(list.mock.lastCall?.[0]?.query).toMatchObject({ state: 'done' }),
  )
  expect(await screen.findByText('Aucune note faite')).toBeTruthy()
})

it('offers to try again when the notes cannot be read', async () => {
  list.mockResolvedValue({} as never)
  await render(<NotesScreen />)
  expect(await screen.findByText('Réessayer')).toBeTruthy()
})
