import {
  noteControllerCreate,
  noteControllerList,
  noteControllerRemove,
  noteControllerUpdate,
  PagedList,
} from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import type { NoteSearch } from './note-search'

/**
 * The notes of a search, and what can be done with each. `onChanged` runs
 * after any change, for what counts them elsewhere on the screen.
 */
export function useNotes(
  { search, state }: NoteSearch,
  onChanged: () => Promise<void>,
) {
  const [list] = useState(() => new PagedList<NoteDto>())
  const notes = useSyncExternalStore(
    list.subscribe,
    list.getState,
    list.getState,
  )

  useEffect(() => {
    void list.show(async (range) => {
      const { data } = await noteControllerList({
        query: {
          // A search looks everywhere, whatever the tab it starts from.
          ...(search
            ? { search }
            : state === 'done'
              ? { state, sort: 'ticked' }
              : { state: 'open' }),
          ...range,
        },
        throwOnError: false,
      })
      return data
    })
  }, [list, search, state])

  const refresh = () => Promise.all([list.reload(), onChanged()])

  async function tick({ id }: NoteDto, done: boolean) {
    list.change(id, { doneAt: done ? new Date().toISOString() : null })
    const { data } = await noteControllerUpdate({
      path: { id },
      body: { done },
      throwOnError: false,
    })
    if (!data) toast.error('La note n’a pas été changée')
    await refresh()
  }

  /** A new note, or another text for this one. Tells whether it was saved. */
  async function write(text: string, note?: NoteDto): Promise<boolean> {
    const { data } = note
      ? await noteControllerUpdate({
          path: { id: note.id },
          body: { text },
          throwOnError: false,
        })
      : await noteControllerCreate({ body: { text }, throwOnError: false })
    if (data) await refresh()
    else toast.error('La note n’a pas été enregistrée')
    return Boolean(data)
  }

  async function remove({ id }: NoteDto) {
    const { response } = await noteControllerRemove({
      path: { id },
      throwOnError: false,
    })
    if (!response?.ok) toast.error('La note n’a pas été effacée')
    await refresh()
  }

  return { ...notes, reload: list.reload, more: list.more, tick, write, remove }
}

export type Notes = ReturnType<typeof useNotes>
