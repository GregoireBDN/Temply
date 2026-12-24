import {
  habitControllerBoard,
  habitControllerCreate,
  habitControllerForget,
  habitControllerKeep,
  habitControllerRemove,
  habitControllerRename,
  HabitStore,
} from '@temply/api-client'
import type { HabitDto } from '@temply/api-client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'

const createStore = () =>
  new HabitStore({
    read: async () => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
      const { data } = await habitControllerBoard({
        query: { timeZone },
        throwOnError: false,
      })
      return data
    },
    save: async (id, day, kept) => {
      const call = kept ? habitControllerKeep : habitControllerForget
      const { response } = await call({
        path: { id, day },
        throwOnError: false,
      })
      return response?.ok ?? false
    },
  })

/** The habits, and what can be done with each. */
export function useHabits() {
  const [store] = useState(createStore)
  const state = useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState,
  )

  useEffect(() => {
    void store.reload()
    // Left open overnight, the page comes back to another day.
    const onReturn = () => {
      if (document.visibilityState === 'visible') void store.reload()
    }
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [store])

  async function tick({ id }: HabitDto, day: number, kept: boolean) {
    if (!(await store.tick(id, day, kept)))
      toast.error('L’habitude n’a pas été changée')
  }

  /** A new habit, or another name for this one. Tells whether it was saved. */
  async function write(name: string, habit?: HabitDto): Promise<boolean> {
    const body = { name }
    const { response } = habit
      ? await habitControllerRename({
          path: { id: habit.id },
          body,
          throwOnError: false,
        })
      : await habitControllerCreate({ body, throwOnError: false })
    if (response?.ok) await store.reload()
    else toast.error('L’habitude n’a pas été enregistrée')
    return response?.ok ?? false
  }

  async function remove({ id }: HabitDto) {
    const { response } = await habitControllerRemove({
      path: { id },
      throwOnError: false,
    })
    if (!response?.ok) toast.error('L’habitude n’a pas été effacée')
    await store.reload()
  }

  return { ...state, reload: store.reload, tick, write, remove }
}
