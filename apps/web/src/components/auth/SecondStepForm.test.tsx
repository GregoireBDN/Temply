import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { SecondStepForm } from './SecondStepForm'

const mocks = vi.hoisted(() => ({
  authControllerSecondStep: vi.fn(),
  navigate: vi.fn(),
  refresh: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('#/lib/auth-context', () => ({
  useAuth: () => ({ refresh: mocks.refresh }),
}))
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const onExpired = vi.fn()
const submit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Valider' }))
const refuse = (status: number) =>
  mocks.authControllerSecondStep.mockResolvedValueOnce({
    error: {},
    response: new Response(null, { status }),
  })

beforeEach(() => {
  vi.clearAllMocks()
  render(<SecondStepForm challenge="abc" onExpired={onExpired} />)
})

it('opens the session with the code of the app, after a wrong one', async () => {
  refuse(400)
  await userEvent.type(screen.getByLabelText('Code'), '000000')
  await submit()
  expect(mocks.error).toHaveBeenCalledWith('Code incorrect ou expiré.')
  expect(mocks.navigate).not.toHaveBeenCalled()

  mocks.authControllerSecondStep.mockResolvedValueOnce({ data: {} })
  await userEvent.type(screen.getByLabelText('Code'), '123456')
  await submit()
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalled())
  expect(mocks.authControllerSecondStep).toHaveBeenLastCalledWith({
    body: { challenge: 'abc', code: '123456' },
  })
})

it('takes a recovery code, and goes back to the password when it is too late', async () => {
  refuse(401)
  await userEvent.click(
    screen.getByRole('button', { name: 'Utiliser un code de secours' }),
  )
  await userEvent.type(screen.getByLabelText('Code de secours'), 'abcde-fghjk')
  await submit()
  expect(onExpired).toHaveBeenCalled()
})
