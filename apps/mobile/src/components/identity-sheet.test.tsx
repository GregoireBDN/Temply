import {
  confirmControllerSendCode,
  confirmControllerWays,
  confirmControllerWithCode,
  confirmControllerWithPassword,
} from '@temply/api-client'
import { fireEvent, render, screen } from '@testing-library/react-native'
import IdentitySheet from '@/app/identity'
import { checkIdentity } from '@/lib/identity-check'

const mockRouter = { push: jest.fn(), back: jest.fn() }
jest.mock('expo-router', () => ({
  get router() {
    return mockRouter
  },
  useRouter: () => mockRouter,
}))
jest.mock('@temply/api-client', () => ({
  ...jest.requireActual('@temply/api-client'),
  confirmControllerWays: jest.fn(),
  confirmControllerSendCode: jest.fn(),
  confirmControllerWithCode: jest.fn(),
  confirmControllerWithPassword: jest.fn(),
}))

const answer = (status: number) =>
  ({ response: { ok: status < 400, status } }) as never
const ways = (password: boolean) =>
  jest
    .mocked(confirmControllerWays)
    .mockResolvedValue({ data: { password } } as never)

beforeEach(() => jest.clearAllMocks())

it('asks the password again until it is right', async () => {
  ways(true)
  jest
    .mocked(confirmControllerWithPassword)
    .mockResolvedValueOnce(answer(400))
    .mockResolvedValueOnce(answer(204))
  const confirmed = checkIdentity()
  expect(mockRouter.push).toHaveBeenCalledWith('/identity')
  await render(<IdentitySheet />)

  await fireEvent.changeText(
    await screen.findByLabelText('Mot de passe'),
    'secret',
  )
  await fireEvent.press(screen.getByRole('button', { name: 'Valider' }))
  expect(await screen.findByText('Mot de passe incorrect.')).toBeTruthy()
  expect(mockRouter.back).not.toHaveBeenCalled()

  await fireEvent.press(screen.getByRole('button', { name: 'Valider' }))
  expect(await confirmed).toBe(true)
  expect(mockRouter.back).toHaveBeenCalledTimes(1)
})

it('sends a code to an account without a password', async () => {
  ways(false)
  jest.mocked(confirmControllerSendCode).mockResolvedValue(answer(204))
  jest.mocked(confirmControllerWithCode).mockResolvedValue(answer(204))
  const confirmed = checkIdentity()
  await render(<IdentitySheet />)

  await fireEvent.press(
    await screen.findByRole('button', { name: 'Recevoir un code par email' }),
  )
  await fireEvent.changeText(await screen.findByLabelText('Code'), '123456')
  await fireEvent.press(screen.getByRole('button', { name: 'Valider' }))
  expect(await confirmed).toBe(true)
})

it('takes a closed sheet for a no, and can ask again', async () => {
  ways(true)
  const confirmed = checkIdentity()
  const sheet = await render(<IdentitySheet />)
  await sheet.unmount()
  expect(await confirmed).toBe(false)
  void checkIdentity()
  expect(mockRouter.push).toHaveBeenCalledTimes(2)
})
