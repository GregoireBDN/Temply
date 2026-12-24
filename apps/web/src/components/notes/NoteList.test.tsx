import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import type { NoteSearch } from './note-search'
import { NoteList } from './NoteList'

const mocks = vi.hoisted(() => ({
  noteControllerList: vi.fn(),
  noteControllerSummary: vi.fn(),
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
const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.resetAllMocks()
  mocks.noteControllerSummary.mockResolvedValue({
    data: { open: 12, done: 34 },
  })
})

it('adds a note, and shows it', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce(page([]))
    .mockResolvedValueOnce(page([note('a', 'Un vélo')]))
  mocks.noteControllerCreate.mockResolvedValue({ data: note('a', 'Un vélo') })
  show()
  await userEvent.click(button('Nouvelle note'))
  expect(button('Ajouter')).toBeDisabled()
  await userEvent.type(screen.getByRole('textbox'), ' Un vélo ')
  await userEvent.click(button('Ajouter'))
  expect(await screen.findByText('Un vélo')).toBeInTheDocument()
  expect(mocks.noteControllerCreate.mock.calls[0]?.[0].body).toEqual({
    text: 'Un vélo',
  })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('keeps what was typed when it could not be saved', async () => {
  mocks.noteControllerList.mockResolvedValue(page([]))
  mocks.noteControllerCreate.mockResolvedValue({})
  show()
  await userEvent.click(button('Nouvelle note'))
  await userEvent.type(screen.getByRole('textbox'), 'Un vélo')
  await userEvent.click(button('Ajouter'))
  expect(mocks.error).toHaveBeenCalled()
  expect(screen.getByRole('textbox')).toHaveValue('Un vélo')
})

it('writes in a panel from the bottom on a phone, above its keyboard', async () => {
  const view = Object.assign(new EventTarget(), {
    height: window.innerHeight,
    offsetTop: 0,
    scale: 1,
  })
  vi.stubGlobal('visualViewport', view)
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: true }),
  )
  mocks.noteControllerList.mockResolvedValue(page([]))
  show()
  await userEvent.click(button('Nouvelle note'))
  const panel = screen.getByRole('dialog', { name: 'Nouvelle note' })
  expect(panel).toHaveAttribute('data-side', 'bottom')
  expect(panel).toHaveStyle('--keyboard: 0px')
  view.height -= 300
  act(() => void view.dispatchEvent(new Event('resize')))
  expect(panel).toHaveStyle('--keyboard: 300px')
  vi.unstubAllGlobals()
})

it('opens a note to change it', async () => {
  mocks.noteControllerList.mockResolvedValue(page([note('a', 'Un vélo')]))
  mocks.noteControllerUpdate.mockResolvedValue({ data: note('a', 'Deux') })
  show()
  await userEvent.click(
    await screen.findByRole('button', { name: 'Ouvrir : Un vélo' }),
  )
  await userEvent.clear(screen.getByRole('textbox'))
  await userEvent.type(screen.getByRole('textbox'), 'Deux vélos')
  await userEvent.click(button('Enregistrer'))
  expect(mocks.noteControllerUpdate.mock.calls[0]?.[0]).toMatchObject({
    path: { id: 'a' },
    body: { text: 'Deux vélos' },
  })
})

it('erases a note after a confirmation', async () => {
  mocks.noteControllerList
    .mockResolvedValueOnce(page([note('a', 'Un vélo')]))
    .mockResolvedValueOnce(page([]))
  mocks.noteControllerRemove.mockResolvedValue({ response: new Response() })
  show()
  await userEvent.click(
    await screen.findByRole('button', { name: 'Ouvrir : Un vélo' }),
  )
  await userEvent.click(button('Effacer'))
  const question = await screen.findByRole('dialog', {
    name: 'Effacer cette note ?',
  })
  expect(mocks.noteControllerRemove).not.toHaveBeenCalled()
  await userEvent.click(
    within(question).getByRole('button', { name: 'Effacer' }),
  )
  expect(mocks.noteControllerRemove.mock.calls[0]?.[0].path).toEqual({
    id: 'a',
  })
  expect(await screen.findByText('Rien à faire')).toBeInTheDocument()
})

it('ticks a note off, counts again, and unticks it when not saved', async () => {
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
  expect(mocks.noteControllerSummary).toHaveBeenCalledTimes(2)
})

it('offers to try again when the notes cannot be read', async () => {
  mocks.noteControllerList.mockResolvedValue({})
  show()
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})

it('shows how many there are behind each tab', async () => {
  mocks.noteControllerList.mockResolvedValue(page([]))
  const onSearch = vi.fn()
  show({}, onSearch)
  await userEvent.click(await screen.findByRole('radio', { name: 'Faites 34' }))
  expect(onSearch).toHaveBeenCalledWith({ state: 'done' })
  expect(mocks.noteControllerList.mock.calls[0]?.[0].query).toMatchObject({
    state: 'open',
  })
})

it('searches everywhere, once the typing stops', async () => {
  mocks.noteControllerList.mockResolvedValue(page([]))
  const onSearch = vi.fn()
  const { rerender } = show({ state: 'done' }, onSearch)
  await userEvent.click(button('Chercher'))
  await userEvent.type(screen.getByLabelText('Chercher une note'), 'train')
  await waitFor(() =>
    expect(onSearch).toHaveBeenCalledWith({ search: 'train', state: 'done' }),
  )
  expect(onSearch).toHaveBeenCalledOnce()

  rerender(
    <NoteList
      search={{ search: 'train', state: 'done' }}
      onSearch={onSearch}
    />,
  )
  expect(await screen.findByText('Aucune note trouvée')).toBeInTheDocument()
  expect(mocks.noteControllerList.mock.lastCall?.[0].query).toEqual({
    search: 'train',
    offset: 0,
    limit: 30,
  })
  await userEvent.click(button('Fermer la recherche'))
  expect(onSearch).toHaveBeenLastCalledWith({ state: 'done' })
})

it('reads the rest of a long list', async () => {
  const many = Array.from({ length: 30 }, (_, i) => note(`${i}`, `Note ${i}`))
  mocks.noteControllerList
    .mockResolvedValueOnce(page(many, 31))
    .mockResolvedValueOnce(page([note('30', 'La dernière')], 31))
  show()
  await userEvent.click(
    await screen.findByRole('button', { name: 'Afficher la suite' }),
  )
  expect(await screen.findByText('La dernière')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Afficher la suite' }),
  ).not.toBeInTheDocument()
})
