import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { DeviceLines } from './DeviceLines'

const api = vi.hoisted(() => ({
  sessionsControllerList: vi.fn(),
  sessionsControllerEnd: vi.fn(),
  sessionsControllerEndOthers: vi.fn(),
}))
vi.mock('@temply/api-client', () => api)

const device = (id: string, name: string | null, current = false) => ({
  id,
  device: name,
  current,
  signedInAt: '2026-01-01T10:00:00Z',
  lastUsedAt: '2026-01-01T10:00:00Z',
})

beforeEach(() => vi.clearAllMocks())

it('signs out another device, never this one', async () => {
  api.sessionsControllerList
    .mockResolvedValueOnce({
      data: [device('a', 'Safari · Mac', true), device('b', 'App · iPhone')],
    })
    .mockResolvedValueOnce({ data: [device('a', 'Safari · Mac', true)] })
  api.sessionsControllerEnd.mockResolvedValue({ response: new Response() })
  render(<DeviceLines />)

  expect(await screen.findByText('Cet appareil')).toBeInTheDocument()
  const buttons = screen.getAllByRole('button')
  expect(buttons).toHaveLength(1)
  await userEvent.click(buttons[0])

  expect(api.sessionsControllerEnd).toHaveBeenCalledWith({ path: { id: 'b' } })
  expect(screen.queryByText('App · iPhone')).not.toBeInTheDocument()
})

it('offers to try again when the list cannot be read', async () => {
  api.sessionsControllerList.mockResolvedValue({})
  render(<DeviceLines />)
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})
