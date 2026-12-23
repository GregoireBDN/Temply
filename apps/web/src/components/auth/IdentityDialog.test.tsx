import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { checkIdentity } from '#/lib/identity-check'
import { IdentityDialog } from './IdentityDialog'

const mocks = vi.hoisted(() => ({
  confirmControllerWays: vi.fn(),
  confirmControllerWithPassword: vi.fn(),
  confirmControllerSendCode: vi.fn(),
  confirmControllerWithCode: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const answer = (status: number) => ({
  response: new Response(null, { status }),
  error: status < 400 ? undefined : {},
})
const press = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.clearAllMocks()
  render(<IdentityDialog />)
})

it('asks the password until it is the right one', async () => {
  mocks.confirmControllerWays.mockResolvedValue({ data: { password: true } })
  mocks.confirmControllerWithPassword
    .mockResolvedValueOnce(answer(400))
    .mockResolvedValueOnce(answer(204))
  const confirmed = checkIdentity()

  await userEvent.type(await screen.findByLabelText('Mot de passe'), 'secret')
  await press('Valider')
  expect(mocks.error).toHaveBeenCalledWith('Mot de passe incorrect.')
  await press('Valider')
  expect(await confirmed).toBe(true)
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('sends a code to an account without a password', async () => {
  mocks.confirmControllerWays.mockResolvedValue({ data: { password: false } })
  mocks.confirmControllerSendCode.mockResolvedValue(answer(204))
  mocks.confirmControllerWithCode.mockResolvedValue(answer(204))
  const confirmed = checkIdentity()

  await screen.findByRole('dialog')
  expect(screen.queryByLabelText('Mot de passe')).toBeNull()
  await press('Recevoir un code par email')
  await userEvent.type(await screen.findByLabelText('Code'), '123456')
  await press('Valider')
  expect(await confirmed).toBe(true)
})

it('gives up when closed', async () => {
  mocks.confirmControllerWays.mockResolvedValue({ data: { password: true } })
  const confirmed = checkIdentity()
  await screen.findByRole('dialog')
  await userEvent.keyboard('{Escape}')
  expect(await confirmed).toBe(false)
})
