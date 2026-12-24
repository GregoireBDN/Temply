export const STATES = [
  { value: 'all', label: 'Toutes' },
  { value: 'open', label: 'À faire' },
  { value: 'done', label: 'Faites' },
] as const

export const SORTS = [
  { value: 'newest', label: 'Récentes' },
  { value: 'oldest', label: 'Anciennes' },
  { value: 'text', label: 'De A à Z' },
] as const

export type NoteState = (typeof STATES)[number]['value']
export type NoteSort = (typeof SORTS)[number]['value']

/** What the address of the page keeps: only what differs from the start. */
export interface NoteSearch {
  search?: string
  state?: Exclude<NoteState, 'all'>
  sort?: Exclude<NoteSort, 'newest'>
}

/** The most the API searches for. */
export const SEARCH_MAX_LENGTH = 100

/** An address can be typed by hand: what makes no sense is left out. */
export function readNoteSearch(raw: Record<string, unknown>): NoteSearch {
  // The router reads « ?search=2026 » as a number.
  const search =
    typeof raw.search === 'string' || typeof raw.search === 'number'
      ? String(raw.search).trim().slice(0, SEARCH_MAX_LENGTH)
      : ''
  return {
    search: search || undefined,
    state: raw.state === 'open' || raw.state === 'done' ? raw.state : undefined,
    sort: raw.sort === 'oldest' || raw.sort === 'text' ? raw.sort : undefined,
  }
}
