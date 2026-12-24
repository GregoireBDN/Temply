import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { SecondFactorLines } from './SecondFactorLines'

const mocks = vi.hoisted(() => ({
  secondFactorControllerStatus: vi.fn(),
  secondFactorControllerSetUp: vi.fn(),
  secondFactorControllerTurnOn: vi.fn(),
  secondFactorControllerTurnOff: vi.fn(),
  secondFactorControllerRenewRecoveryCodes: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('#/lib/auth-context', () => ({ useAuth: vi.fn() }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: vi.fn() }))

const off = { data: { enabled: false, recoveryCodesLeft: 0 } }
const on = { data: { enabled: true, recoveryCodesLeft: 1 } }

beforeEach(() => vi.clearAllMocks())

it('turns on with a code, then shows the recovery codes', async () => {
  mocks.secondFactorControllerStatus.mockResolvedValue(off)
  mocks.secondFactorControllerSetUp.mockResolvedValue({
    data: { secret: 'ABC', uri: 'otpauth://totp/x?secret=ABC' },
  })
  mocks.secondFactorControllerTurnOn.mockImplementation(() => {
    mocks.secondFactorControllerStatus.mockResolvedValue(on)
    return Promise.resolve({ data: { codes: ['abcde-fghjk'] } })
  })
  render(<SecondFactorLines />)

  await userEvent.click(await screen.findByRole('button', { name: 'Activer' }))
  expect(await screen.findByRole('img')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Code'), '123456')
  await userEvent.click(screen.getByRole('button', { name: 'Activer' }))
  expect(await screen.findByText('abcde-fghjk')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'C’est noté' }))
  expect(await screen.findByText('1 restant')).toBeInTheDocument()
})

it('turns off after a confirmation', async () => {
  mocks.secondFactorControllerStatus.mockResolvedValue(on)
  mocks.secondFactorControllerTurnOff.mockImplementation(() => {
    mocks.secondFactorControllerStatus.mockResolvedValue(off)
    return Promise.resolve({ response: new Response(null, { status: 204 }) })
  })
  render(<SecondFactorLines />)

  await userEvent.click(
    await screen.findByRole('button', { name: 'Désactiver' }),
  )
  await userEvent.click(
    await screen.findByRole('button', { name: 'Désactiver' }),
  )
  expect(
    await screen.findByRole('button', { name: 'Activer' }),
  ).toBeInTheDocument()
})
