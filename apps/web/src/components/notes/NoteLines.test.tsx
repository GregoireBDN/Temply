import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { NoteLines } from './NoteLines'

const mocks = vi.hoisted(() => ({
  noteControllerList: vi.fn(),
  noteControllerCreate: vi.fn(),
  noteControllerRemove: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', () => mocks)
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const note = (id: string, text: string) => ({
  id,
  text,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
})

beforeEach(() => vi.resetAllMocks())

it('adds a note, then empties the field', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [note('a', 'Un vélo')] })
  mocks.noteControllerCreate.mockResolvedValue({ data: note('a', 'Un vélo') })
  render(<NoteLines />)

  const field = screen.getByRole('textbox', { name: 'Nouvelle note' })
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled()
  await userEvent.type(field, ' Un vélo {Enter}')
  expect(await screen.findByText('Un vélo')).toBeInTheDocument()
  expect(mocks.noteControllerCreate.mock.calls[0]?.[0].body).toEqual({
    text: 'Un vélo',
  })
  expect(field).toHaveValue('')
})

it('keeps what was typed when it could not be saved', async () => {
  mocks.noteControllerList.mockResolvedValue({ data: [] })
  mocks.noteControllerCreate.mockResolvedValue({})
  render(<NoteLines />)
  const field = screen.getByRole('textbox', { name: 'Nouvelle note' })
  await userEvent.type(field, 'Un vélo{Enter}')
  expect(mocks.error).toHaveBeenCalled()
  expect(field).toHaveValue('Un vélo')
})

it('erases a note after a confirmation', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce({ data: [note('a', 'Un vélo')] })
    .mockResolvedValueOnce({ data: [] })
  mocks.noteControllerRemove.mockResolvedValue({ response: new Response() })
  render(<NoteLines />)
  await userEvent.click(
    await screen.findByRole('button', { name: 'Effacer « Un vélo »' }),
  )
  expect(mocks.noteControllerRemove).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))
  expect(mocks.noteControllerRemove.mock.calls[0]?.[0].path).toEqual({
    id: 'a',
  })
  expect(screen.queryByText('Un vélo')).not.toBeInTheDocument()
})

it('offers to try again when the notes cannot be read', async () => {
  mocks.noteControllerList.mockResolvedValue({})
  render(<NoteLines />)
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})
