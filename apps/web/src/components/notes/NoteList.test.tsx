import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import type { NoteSearch } from './note-search'
import { NoteList } from './NoteList'

const mocks = vi.hoisted(() => ({
  noteControllerList: vi.fn(),
  noteControllerCreate: vi.fn(),
  noteControllerRemove: vi.fn(),
  noteControllerUpdate: vi.fn(),
  error: vi.fn(),
}))
vi.mock('@temply/api-client', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...mocks,
}))
vi.mock('sonner', () => ({ toast: { error: mocks.error } }))

const note = (id: string, text: string, doneAt: string | null = null) => ({
  id,
  text,
  doneAt,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
})
const page = (items: object[], total = items.length) => ({
  data: { items, total },
})
const show = (search: NoteSearch = {}, onSearch = vi.fn()) =>
  render(<NoteList search={search} onSearch={onSearch} />)

beforeEach(() => vi.resetAllMocks())

it('adds a note, then empties the field', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce(page([]))
    .mockResolvedValueOnce(page([note('a', 'Un vélo')]))
  mocks.noteControllerCreate.mockResolvedValue({ data: note('a', 'Un vélo') })
  show()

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
  mocks.noteControllerList.mockResolvedValue(page([]))
  mocks.noteControllerCreate.mockResolvedValue({})
  show()
  const field = screen.getByRole('textbox', { name: 'Nouvelle note' })
  await userEvent.type(field, 'Un vélo{Enter}')
  expect(mocks.error).toHaveBeenCalled()
  expect(field).toHaveValue('Un vélo')
})

it('erases a note after a confirmation', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce(page([note('a', 'Un vélo')]))
    .mockResolvedValueOnce(page([]))
  mocks.noteControllerRemove.mockResolvedValue({ response: new Response() })
  show()
  await userEvent.click(
    await screen.findByRole('button', { name: 'Effacer « Un vélo »' }),
  )
  expect(mocks.noteControllerRemove).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))
  expect(mocks.noteControllerRemove.mock.calls[0]?.[0].path).toEqual({
    id: 'a',
  })
  await waitFor(() =>
    expect(screen.queryByText('Un vélo')).not.toBeInTheDocument(),
  )
})

it('ticks a note off, and unticks it when that was not saved', async () => {
  mocks.noteControllerList.mockResolvedValue(page([note('a', 'Un vélo')]))
  let answer: (value: object) => void = () => undefined
  mocks.noteControllerUpdate.mockReturnValue(
    new Promise((resolve) => (answer = resolve)),
  )
  show()
  const box = await screen.findByRole('checkbox', { name: 'Faite : Un vélo' })
  await userEvent.click(box)
  expect(box).toBeChecked()
  answer({})
  await waitFor(() => expect(box).not.toBeChecked())
  expect(mocks.error).toHaveBeenCalled()
})

it('offers to try again when the notes cannot be read', async () => {
  mocks.noteControllerList.mockResolvedValue({})
  show()
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})

it('searches once the typing stops, and says when nothing matches', async () => {
  mocks.noteControllerList.mockResolvedValue(page([]))
  const onSearch = vi.fn()
  show({ state: 'open' }, onSearch)
  expect(
    await screen.findByText('Aucune note ne correspond'),
  ).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Chercher une note'), 'train')
  await waitFor(() =>
    expect(onSearch).toHaveBeenCalledWith({ search: 'train' }),
  )
  expect(onSearch).toHaveBeenCalledOnce()
})

it('reads the rest of a long list', async () => {
  const many = Array.from({ length: 30 }, (_, i) => note(`${i}`, `Note ${i}`))
  mocks.noteControllerList
    .mockResolvedValueOnce(page(many, 31))
    .mockResolvedValueOnce(page([note('30', 'La dernière')], 31))
  show({ sort: 'text' })
  await userEvent.click(
    await screen.findByRole('button', { name: 'Afficher la suite' }),
  )
  expect(await screen.findByText('La dernière')).toBeInTheDocument()
  expect(mocks.noteControllerList.mock.calls[1]?.[0].query).toMatchObject({
    sort: 'text',
    offset: 30,
  })
  expect(
    screen.queryByRole('button', { name: 'Afficher la suite' }),
  ).not.toBeInTheDocument()
})
