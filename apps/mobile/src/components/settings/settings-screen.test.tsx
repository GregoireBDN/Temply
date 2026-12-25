import {
  notificationControllerSettings,
  oAuthControllerProviders,
  passkeysControllerList,
  passkeysControllerRemove,
  profileControllerUpdate,
  secondFactorControllerSetUp,
  secondFactorControllerStatus,
  secondFactorControllerTurnOn,
  sessionsControllerEnd,
  sessionsControllerList,
} from '@temply/api-client'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert } from 'react-native'
import SettingsScreen from '@/app/(app)/settings'
import SecondFactorScreen from '@/app/(app)/settings/second-factor'

const mockRouter = { push: jest.fn(), back: jest.fn() }
const mockSession = {
  user: {
    name: 'Camille',
    email: 'camille@temply.test',
    emailVerifiedAt: null as string | null,
    theme: 'auto',
    createdAt: '2026-01-05T10:00:00Z',
  },
  reload: jest.fn(async () => undefined),
  signOut: jest.fn(),
}
jest.mock('@/lib/session', () => ({ useSession: () => mockSession }))
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }))
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => mockRouter,
  useFocusEffect: (effect: () => void) =>
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(effect, [effect]),
  usePreventRemove: jest.fn(),
}))
jest.mock('@temply/api-client', () => ({
  ...jest.requireActual('@temply/api-client'),
  notificationControllerSettings: jest.fn(),
  oAuthControllerProviders: jest.fn(),
  passkeysControllerList: jest.fn(),
  passkeysControllerRemove: jest.fn(),
  profileControllerUpdate: jest.fn(),
  secondFactorControllerSetUp: jest.fn(),
  secondFactorControllerStatus: jest.fn(),
  secondFactorControllerTurnOn: jest.fn(),
  sessionsControllerEnd: jest.fn(),
  sessionsControllerList: jest.fn(),
}))

const answer = (data: unknown, status = 200) =>
  ({ data, response: { ok: status < 400, status } }) as never
const at = '2026-01-05T10:00:00Z'
const device = (id: string, name: string, current = false) => ({
  id,
  device: name,
  current,
  signedInAt: at,
  lastUsedAt: at,
})
const press = async (name: string) =>
  fireEvent.press(await screen.findByRole('button', { name }))

/** Answers the question asked over the screen with its last button. */
const alert = jest.spyOn(Alert, 'alert')
const agree = () => alert.mock.calls[0][2]?.at(-1)?.onPress?.()

beforeEach(() => {
  jest.clearAllMocks()
  alert.mockImplementation(() => undefined)
  jest
    .mocked(oAuthControllerProviders)
    .mockResolvedValue(answer({ web: [], native: [], passkey: true }))
  jest
    .mocked(notificationControllerSettings)
    .mockResolvedValue(answer({ kinds: [{ push: false, email: true }] }))
  jest
    .mocked(passkeysControllerList)
    .mockResolvedValue(answer([{ id: 'p', device: 'iPhone', createdAt: at }]))
  jest
    .mocked(secondFactorControllerStatus)
    .mockResolvedValue(answer({ enabled: false, recoveryCodesLeft: 0 }))
  jest
    .mocked(sessionsControllerList)
    .mockResolvedValue(
      answer([device('a', 'App · iPhone', true), device('b', 'Safari · Mac')]),
    )
})

it('changes the name where it stands', async () => {
  jest.mocked(profileControllerUpdate).mockResolvedValue(answer({}))
  await render(<SettingsScreen />)
  await press('Modifier le nom')
  await fireEvent.changeText(screen.getByLabelText('Nom'), ' Alix ')
  await press('Enregistrer')
  expect(profileControllerUpdate).toHaveBeenCalledWith({
    body: { name: 'Alix' },
  })
  await screen.findByRole('button', { name: 'Modifier le nom' })
  expect(mockSession.reload).toHaveBeenCalled()
})

it('leads to the code of an email not confirmed yet', async () => {
  await render(<SettingsScreen />)
  await press('Entrer le code')
  expect(mockRouter.push).toHaveBeenCalledWith('/settings/confirm-email')
})

it('signs out another device, never this one', async () => {
  jest.mocked(sessionsControllerEnd).mockResolvedValue(answer(null, 204))
  await render(<SettingsScreen />)
  await press('Déconnecter Safari · Mac')
  expect(sessionsControllerEnd).toHaveBeenCalledWith({ path: { id: 'b' } })
  expect(
    screen.queryByRole('button', { name: 'Déconnecter App · iPhone' }),
  ).toBeNull()
})

it('says why the last way to sign in stays', async () => {
  jest.mocked(passkeysControllerRemove).mockResolvedValue(answer(null, 409))
  await render(<SettingsScreen />)
  await press('Supprimer iPhone')
  expect(passkeysControllerRemove).not.toHaveBeenCalled()
  agree()
  await waitFor(() =>
    expect(alert).toHaveBeenLastCalledWith(
      'C’est votre seul moyen de connexion',
    ),
  )
})

it('offers to read again what could not be', async () => {
  jest.mocked(sessionsControllerList).mockResolvedValueOnce(answer(undefined))
  await render(<SettingsScreen />)
  await press('Réessayer')
  expect(await screen.findByText('Safari · Mac')).toBeTruthy()
})

it('shows the recovery codes once the first code is right', async () => {
  jest
    .mocked(secondFactorControllerSetUp)
    .mockResolvedValue(answer({ secret: 'ABC', uri: 'otpauth://totp/x' }))
  jest
    .mocked(secondFactorControllerTurnOn)
    .mockResolvedValueOnce(answer(undefined, 400))
    .mockResolvedValueOnce(answer({ codes: ['aaaaa-bbbbb'] }))
  await render(<SecondFactorScreen />)

  await fireEvent.changeText(await screen.findByLabelText('Code'), '000000')
  await press('Activer')
  expect(await screen.findByText('Code incorrect.')).toBeTruthy()
  await fireEvent.changeText(screen.getByLabelText('Code'), '123456')
  await press('Activer')
  expect(await screen.findByText('aaaaa-bbbbb')).toBeTruthy()

  expect(mockRouter.back).not.toHaveBeenCalled()
  await press('C’est noté')
  expect(mockRouter.back).toHaveBeenCalledTimes(1)
})

it('goes back without a word when the person gives up', async () => {
  jest
    .mocked(secondFactorControllerSetUp)
    .mockResolvedValue(answer(undefined, 403))
  await render(<SecondFactorScreen />)
  await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1))
  expect(alert).not.toHaveBeenCalled()
})
