import {
  PagedList,
  noteControllerList,
  noteControllerRemove,
  noteControllerSummary,
  noteControllerUpdate,
} from '@temply/api-client'
import type { NoteDto, NoteSummaryDto } from '@temply/api-client'
import { haptics } from '@temply/ui-native'
import { useFocusEffect } from 'expo-router'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

export type NoteState = 'open' | 'done'

const TYPING_MS = 250

/** The figures about the notes, read again each time the screen is back. */
export function useNoteSummary() {
  const [summary, setSummary] = useState<NoteSummaryDto>()
  const [failed, setFailed] = useState(false)
  const reload = useCallback(async () => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const { data } = await noteControllerSummary({ query: { timeZone } })
    if (data) setSummary(data)
    setFailed(!data)
  }, [])
  useFocusEffect(useCallback(() => void reload(), [reload]))
  return { summary, failed, reload }
}

/** The notes of a search, their figures, and what can be done with each. */
export function useNotes(asked: { search: string; state: NoteState }) {
  const { state } = asked
  const search = asked.search.trim()
  const { summary, reload: count } = useNoteSummary()
  const [list] = useState(() => new PagedList<NoteDto>())
  const notes = useSyncExternalStore(list.subscribe, list.getState)
  const searched = useRef(search)

  useEffect(() => {
    const read = () => {
      searched.current = search
      void list.show(async (range) => {
        const { data } = await noteControllerList({
          query: {
            // A search looks everywhere, whatever the tab it starts from.
            ...(search
              ? { search }
              : state === 'done'
                ? { state, sort: 'ticked' }
                : { state }),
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
  }, [list, search, state])

  // Back from the sheet of a note, or from another tab.
  useFocusEffect(useCallback(() => void list.reload(), [list]))

  const reload = () => Promise.all([list.reload(), count()])

  async function tick({ id }: NoteDto, done: boolean) {
    list.change(id, { doneAt: done ? new Date().toISOString() : null })
    const { data } = await noteControllerUpdate({
      path: { id },
      body: { done },
    })
    if (!data) haptics.error()
    await reload()
  }

  async function remove({ id }: NoteDto) {
    const { response } = await noteControllerRemove({ path: { id } })
    if (response?.ok) haptics.success()
    else haptics.error()
    await reload()
  }

  return { ...notes, summary, reload, more: list.more, tick, remove }
}
