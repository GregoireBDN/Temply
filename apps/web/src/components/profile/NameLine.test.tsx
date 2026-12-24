import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { NameLine } from './NameLine'

const mocks = vi.hoisted(() => ({
  profileControllerUpdate: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const onSaved = vi.fn(() => Promise.resolve())
beforeEach(() => vi.clearAllMocks())

async function type(text: string) {
  render(<NameLine name="Camille" onSaved={onSaved} />)
  await userEvent.click(screen.getByRole('button', { name: 'Modifier' }))
  const field = screen.getByRole('textbox', { name: 'Nom' })
  await userEvent.clear(field)
  await userEvent.type(field, text)
  return field
}

it('saves the name with the Enter key', async () => {
  mocks.profileControllerUpdate.mockResolvedValue({})
  await type('Léa {Enter}')
  expect(mocks.profileControllerUpdate.mock.calls[0]?.[0].body).toEqual({
    name: 'Léa',
  })
  expect(onSaved).toHaveBeenCalled()
  expect(screen.queryByRole('textbox')).toBeNull()
})

it('keeps what was typed when it could not be saved', async () => {
  mocks.profileControllerUpdate.mockResolvedValue({ error: {} })
  const field = await type('Léa{Enter}')
  expect(mocks.error).toHaveBeenCalled()
  expect(field).toHaveValue('Léa')
})

it('gives up with the Escape key', async () => {
  await type('Léa{Escape}')
  expect(screen.getByText('Camille')).toBeInTheDocument()
  expect(mocks.profileControllerUpdate).not.toHaveBeenCalled()
})
