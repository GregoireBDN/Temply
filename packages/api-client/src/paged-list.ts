export interface Page<T> {
  items: T[]
  /** How many there are in all, for the same search. */
  total: number
}

/** Reads a part of the list, or `undefined` when it could not. */
export type ReadPage<T> = (range: {
  offset: number
  limit: number
}) => Promise<Page<T> | undefined>

export interface PagedState<T> {
  /** `undefined` until the first answer. */
  items?: T[]
  total: number
  /** The last read failed; `items` are then those of the read before. */
  failed: boolean
  busy: boolean
}

const PAGE = 30
/** The most the API gives at once. */
const PAGE_MAX = 100

/**
 * A list read page by page, for the web and the mobile app alike: read it with
 * `useSyncExternalStore`. Only the last search asked for is ever shown,
 * whatever the order the answers come in.
 */
export class PagedList<T extends { id: string }> {
  private state: PagedState<T> = { total: 0, failed: false, busy: true }
  private readonly listeners = new Set<() => void>()
  private readPage?: ReadPage<T>
  private latest = 0

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  getState = () => this.state

  /** Another search, filter or order: what is shown stays until the answer. */
  show(readPage: ReadPage<T>): Promise<void> {
    this.readPage = readPage
    return this.read(0, PAGE)
  }

  /** Reads again what is shown, after a change. */
  reload = (): Promise<void> => {
    const shown = this.state.items?.length ?? 0
    return this.read(0, Math.min(Math.max(shown, PAGE), PAGE_MAX))
  }

  /** Shown at once, under the finger; `reload` then tells what was saved. */
  change = (id: string, change: Partial<T>): void => {
    const items = this.state.items?.map((item) =>
      item.id === id ? { ...item, ...change } : item,
    )
    this.set({ items })
  }

  /** Reads what follows; does nothing at the end of the list. */
  more = async (): Promise<void> => {
    const { items, total, busy } = this.state
    if (busy || !items || items.length >= total) return
    await this.read(items.length, PAGE)
  }

  private async read(offset: number, limit: number): Promise<void> {
    if (!this.readPage) return
    const turn = ++this.latest
    this.set({ busy: true })
    const page = await this.readPage({ offset, limit }).catch(() => undefined)
    if (turn !== this.latest) return
    if (!page) return this.set({ failed: true, busy: false })
    // A row added meanwhile shifts the pages: it must not show twice.
    const before = offset ? (this.state.items ?? []) : []
    const known = new Set(before.map(({ id }) => id))
    this.set({
      items: [...before, ...page.items.filter(({ id }) => !known.has(id))],
      total: page.total,
      failed: false,
      busy: false,
    })
  }

  private set(change: Partial<PagedState<T>>): void {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }
}
