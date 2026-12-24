/** What the address of the page keeps. Without `state`, the notes to do. */
export interface NoteSearch {
  search?: string
  state?: 'done'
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
    state: raw.state === 'done' ? 'done' : undefined,
  }
}
