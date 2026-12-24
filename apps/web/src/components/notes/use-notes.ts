import {
  noteControllerList,
  noteControllerRemove,
  noteControllerUpdate,
  PagedList,
} from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import type { NoteSearch } from './note-search'

/** The notes of a search, and what can be done with each. */
export function useNotes({ search, state, sort }: NoteSearch) {
  const [list] = useState(() => new PagedList<NoteDto>())
  const notes = useSyncExternalStore(
    list.subscribe,
    list.getState,
    list.getState,
  )

  useEffect(() => {
    void list.show(async (range) => {
      const { data } = await noteControllerList({
        query: { search, state, sort, ...range },
        throwOnError: false,
      })
      return data
    })
  }, [list, search, state, sort])

  async function tick({ id }: NoteDto, done: boolean) {
    list.change(id, { doneAt: done ? new Date().toISOString() : null })
    const { data } = await noteControllerUpdate({
      path: { id },
      body: { done },
      throwOnError: false,
    })
    if (!data) toast.error('La note n’a pas été changée')
    await list.reload()
  }

  async function remove({ id }: NoteDto) {
    const { response } = await noteControllerRemove({
      path: { id },
      throwOnError: false,
    })
    if (!response?.ok) toast.error('La note n’a pas été effacée')
    await list.reload()
  }

  return { ...notes, reload: list.reload, more: list.more, tick, remove }
}

export type Notes = ReturnType<typeof useNotes>
