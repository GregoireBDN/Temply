import { fireEvent, render, screen } from '@testing-library/react-native'
import SignInScreen from '@/app/(auth)/index'
import { demoAvailable, otherWays } from '@/lib/api'
import { appleSheetAvailable } from '@/lib/apple'

const mockSignIn = jest.fn()
const mockSignInDemo = jest.fn()
const mockPush = jest.fn()
jest.mock('@/lib/api', () => ({
  demoAvailable: jest.fn(),
  otherWays: jest.fn(),
}))
jest.mock('@/lib/apple', () => ({ appleSheetAvailable: jest.fn() }))
jest.mock('@/lib/session', () => ({
  useSession: () => ({ signIn: mockSignIn, signInDemo: mockSignInDemo }),
}))
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }))

function offer({ demo, passkey }: { demo: boolean; passkey: boolean }) {
  jest.mocked(demoAvailable).mockResolvedValue(demo)
  jest.mocked(otherWays).mockResolvedValue({ web: [], native: [], passkey })
  jest.mocked(appleSheetAvailable).mockResolvedValue(true)
}

beforeEach(() => jest.clearAllMocks())

it('opens the demo with one tap, and says when it fails', async () => {
  offer({ demo: true, passkey: true })
  await render(<SignInScreen />)
  const demo = await screen.findByLabelText('Démo')
  expect(screen.getByLabelText('Continuer avec une passkey')).toBeTruthy()

  mockSignInDemo.mockResolvedValueOnce({ ok: true })
  await fireEvent.press(demo)
  expect(mockSignInDemo).toHaveBeenCalledTimes(1)

  mockSignInDemo.mockResolvedValueOnce({ ok: false, message: 'x' })
  await fireEvent.press(demo)
  expect(screen.getByText('La démo ne répond pas. Réessayez.')).toBeTruthy()
})

it('shows only the form when the server offers nothing else', async () => {
  offer({ demo: false, passkey: false })
  await render(<SignInScreen />)
  expect(await screen.findByText('Connexion')).toBeTruthy()
  expect(screen.queryByLabelText('Démo')).toBeNull()
  expect(screen.queryByLabelText('Continuer avec une passkey')).toBeNull()
})

it('says in the field what is missing, then signs in', async () => {
  offer({ demo: false, passkey: false })
  await render(<SignInScreen />)
  await screen.findByText('Connexion')
  const submit = screen.getByLabelText('Se connecter')
  const email = screen.getByLabelText('Email')

  await fireEvent.changeText(email, 'camille')
  await fireEvent.press(submit)
  expect(screen.getByText('Email invalide')).toBeTruthy()
  expect(screen.getByText('Obligatoire')).toBeTruthy()
  expect(mockSignIn).not.toHaveBeenCalled()

  await fireEvent.changeText(email, ' camille@example.com ')
  expect(screen.queryByText('Email invalide')).toBeNull()
  await fireEvent.changeText(screen.getByLabelText('Mot de passe'), 'secret')
  mockSignIn.mockResolvedValueOnce({ ok: false, message: 'Incorrect.' })
  await fireEvent.press(submit)
  expect(mockSignIn).toHaveBeenCalledWith({
    email: 'camille@example.com',
    password: 'secret',
  })
  expect(screen.getByText('Incorrect.')).toBeTruthy()

  mockSignIn.mockResolvedValueOnce({ ok: false, challenge: 'abc' })
  await fireEvent.press(submit)
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/second-step',
    params: { challenge: 'abc' },
  })
})
