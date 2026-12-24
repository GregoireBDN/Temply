import {
  PagedList,
  noteControllerList,
  noteControllerRemove,
  noteControllerUpdate,
} from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import { haptics } from '@temply/ui-native'
import { useFocusEffect } from 'expo-router'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

export const STATES = [
  { value: 'all', label: 'Toutes' },
  { value: 'open', label: 'À faire' },
  { value: 'done', label: 'Faites' },
] as const

/** Three at most: Android shows no more buttons in an alert. */
export const SORTS = [
  { value: 'newest', label: 'Récentes' },
  { value: 'oldest', label: 'Anciennes' },
  { value: 'text', label: 'De A à Z' },
] as const

export type NoteState = (typeof STATES)[number]['value']
export type NoteSort = (typeof SORTS)[number]['value']

const TYPING_MS = 250

/** The notes of a search, and what can be done with each. */
export function useNotes(asked: {
  search: string
  state: NoteState
  sort: NoteSort
}) {
  const { state, sort } = asked
  const search = asked.search.trim()
  const [list] = useState(() => new PagedList<NoteDto>())
  const notes = useSyncExternalStore(list.subscribe, list.getState)
  const searched = useRef(search)

  useEffect(() => {
    const read = () => {
      searched.current = search
      void list.show(async (range) => {
        const { data } = await noteControllerList({
          query: {
            search: search || undefined,
            state: state === 'all' ? undefined : state,
            sort,
            ...range,
          },
        })
        return data
      })
    }
    // A word being typed is not a search yet; a choice is answered at once.
    if (searched.current === search) return read()
    const timer = setTimeout(read, TYPING_MS)
    return () => clearTimeout(timer)
  }, [list, search, state, sort])

  // Back from « Nouvelle note », or from another tab.
  useFocusEffect(useCallback(() => void list.reload(), [list]))

  async function tick({ id }: NoteDto, done: boolean) {
    list.change(id, { doneAt: done ? new Date().toISOString() : null })
    const { data } = await noteControllerUpdate({
      path: { id },
      body: { done },
    })
    if (!data) haptics.error()
    await list.reload()
  }

  async function remove({ id }: NoteDto) {
    const { response } = await noteControllerRemove({ path: { id } })
    if (response?.ok) haptics.success()
    else haptics.error()
    await list.reload()
  }

  return { ...notes, reload: list.reload, more: list.more, tick, remove }
}
