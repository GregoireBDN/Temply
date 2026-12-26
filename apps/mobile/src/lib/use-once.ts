import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { succeeded } from './refusals'

/**
 * What a screen asks the server for when it opens, once. Refused, it says so
 * and goes back: the screen has nothing to show.
 */
export function useOnce<T>(
  ask: () => Promise<{ data?: T; response?: Response }>,
  refusal: string,
): T | undefined {
  const router = useRouter()
  const [data, setData] = useState<T>()
  const asked = useRef(false)

  useEffect(() => {
    if (asked.current) return
    asked.current = true
    void ask().then((answer) => {
      if (succeeded(answer, refusal)) setData(answer.data)
      else router.back()
    })
  }, [ask, refusal, router])

  return data
}
