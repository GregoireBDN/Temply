import { expect, it } from 'vitest'
import { readNoteSearch } from './note-search'

it('keeps what the API knows', () => {
  expect(readNoteSearch({ search: ' train ', state: 'done' })).toEqual({
    search: 'train',
    state: 'done',
  })
  expect(readNoteSearch({ search: 2026 }).search).toBe('2026')
})

it('leaves out what makes no sense, and what is the start', () => {
  const nothing = { search: undefined, state: undefined }
  expect(readNoteSearch({ search: ' ', state: 'open' })).toEqual(nothing)
  expect(readNoteSearch({ search: ['a'] })).toEqual(nothing)
  expect(readNoteSearch({ search: 'a'.repeat(200) }).search).toHaveLength(100)
})
