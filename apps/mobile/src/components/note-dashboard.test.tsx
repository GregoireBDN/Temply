import { noteControllerSummary } from '@temply/api-client'
import { render, screen } from '@testing-library/react-native'
import { NoteDashboard } from './note-dashboard'

jest.mock('@temply/api-client', () => ({ noteControllerSummary: jest.fn() }))
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: jest.fn() }),
  useFocusEffect: (run: () => void) =>
    jest.requireActual('react').useEffect(run, [run]),
}))

const data = {
  open: 12,
  done: 34,
  waiting: 1,
  week: [4, 7, 3, 9, 0, 0, 0],
  today: 3,
  lastWeek: 25,
}
const answer = (body: object) =>
  jest.mocked(noteControllerSummary).mockResolvedValue(body as never)

it('adds up the week, and says what is left', async () => {
  answer({ data })
  await render(<NoteDashboard />)
  expect(await screen.findByText('23')).toBeTruthy()
  expect(screen.getByText('2 de moins que la semaine dernière')).toBeTruthy()
  expect(screen.getByLabelText('Auj., 9')).toBeTruthy()
  expect(screen.getByText('attend depuis une semaine')).toBeTruthy()
})

it('invites to write the first note', async () => {
  answer({ data: { ...data, open: 0, done: 0 } })
  await render(<NoteDashboard />)
  expect(await screen.findByText('Écrire une note')).toBeTruthy()
})

it('offers to try again', async () => {
  answer({})
  await render(<NoteDashboard />)
  expect(await screen.findByText('Réessayer')).toBeTruthy()
})
