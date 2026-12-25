import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'

/**
 * Something the settings show, read again each time the screen comes back.
 * `read` must be the same function at each render.
 */
export function useSetting<T>(read: () => Promise<{ data?: T }>) {
  const [data, setData] = useState<T>()
  const [failed, setFailed] = useState(false)

  const show = useCallback((answer: { data?: T }) => {
    if (answer.data) setData(answer.data)
    setFailed(!answer.data)
  }, [])
  const load = useCallback(async () => show(await read()), [read, show])

  useFocusEffect(useCallback(() => void read().then(show), [read, show]))

  return { data, failed, load }
}
