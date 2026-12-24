import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { PasskeyLines } from './PasskeyLines'

const mocks = vi.hoisted(() => ({
  passkeysControllerList: vi.fn(),
  passkeysControllerRemove: vi.fn(),
  createPasskey: vi.fn(),
  passkeysSupported: vi.fn(() => true),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('#/lib/passkeys', () => mocks)
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const passkey = {
  id: 'a',
  device: 'Safari · iPhone',
  createdAt: '2026-01-01T10:00:00Z',
  lastUsedAt: null,
}

beforeEach(() => vi.clearAllMocks())

it('adds a passkey, and says nothing when the sheet is closed', async () => {
  mocks.passkeysControllerList
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [passkey] })
  mocks.createPasskey
    .mockResolvedValueOnce('cancelled')
    .mockResolvedValueOnce('done')
  render(<PasskeyLines />)

  const add = await screen.findByRole('button', { name: /Ajouter/ })
  await userEvent.click(add)
  expect(mocks.error).not.toHaveBeenCalled()
  await userEvent.click(add)
  expect(await screen.findByText('Safari · iPhone')).toBeInTheDocument()
})

it('explains why the last way to sign in stays', async () => {
  mocks.passkeysControllerList.mockResolvedValue({ data: [passkey] })
  mocks.passkeysControllerRemove.mockResolvedValue({
    response: new Response(null, { status: 409 }),
  })
  render(<PasskeyLines />)

  await userEvent.click(
    await screen.findByRole('button', { name: 'Supprimer Safari · iPhone' }),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(mocks.passkeysControllerRemove).toHaveBeenCalledWith({
    path: { id: 'a' },
  })
  expect(mocks.error).toHaveBeenCalledWith(
    'C’est votre seul moyen de connexion',
  )
})
