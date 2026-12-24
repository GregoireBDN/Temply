import {
  HabitStore,
  habitControllerBoard,
  habitControllerCreate,
  habitControllerForget,
  habitControllerKeep,
  habitControllerRemove,
  habitControllerRename,
} from '@temply/api-client'
import type { HabitDto } from '@temply/api-client'
import { haptics } from '@temply/ui-native'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react'
import type { ReactNode } from 'react'
import { AppState } from 'react-native'

const createStore = () =>
  new HabitStore({
    read: async () => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
      const { data } = await habitControllerBoard({ query: { timeZone } })
      return data
    },
    save: async (id, day, kept) => {
      const call = kept ? habitControllerKeep : habitControllerForget
      const { response } = await call({ path: { id, day } })
      return response?.ok ?? false
    },
  })

const Habits = createContext<HabitStore | null>(null)

/** The same habits for the screen and for the sheet that opens over it. */
export function HabitsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStore)
  useEffect(() => {
    void store.reload()
    // Left open overnight, the app comes back to another day.
    const { remove } = AppState.addEventListener('change', (state) => {
      if (state === 'active') void store.reload()
    })
    return () => remove()
  }, [store])
  return <Habits.Provider value={store}>{children}</Habits.Provider>
}

function useStore(): HabitStore {
  const store = useContext(Habits)
  if (!store) throw new Error('useHabits needs a HabitsProvider')
  return store
}

/** The habits, and what can be done with each. */
export function useHabits() {
  const store = useStore()
  const state = useSyncExternalStore(store.subscribe, store.getState)

  async function tick({ id }: HabitDto, day: number, kept: boolean) {
    if (!(await store.tick(id, day, kept))) haptics.error()
  }

  /** A new habit, or another name for this one. Tells whether it was saved. */
  async function write(name: string, id?: string): Promise<boolean> {
    const body = { name }
    const { response } = id
      ? await habitControllerRename({ path: { id }, body })
      : await habitControllerCreate({ body })
    if (response?.ok) await store.reload()
    return response?.ok ?? false
  }

  async function remove({ id }: HabitDto) {
    const { response } = await habitControllerRemove({ path: { id } })
    if (response?.ok) haptics.success()
    else haptics.error()
    await store.reload()
  }

  return { ...state, reload: store.reload, tick, write, remove }
}
