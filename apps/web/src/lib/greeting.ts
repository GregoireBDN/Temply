import { useSyncExternalStore } from 'react'

const MORNING = 6
const EVENING = 18

export function greetingAt(date: Date): string {
  const hour = date.getHours()
  if (hour < MORNING) return 'Bonne nuit'
  return hour < EVENING ? 'Bonjour' : 'Bonsoir'
}

const never = () => () => {}

/** By the visitor's clock: the server does not know it, and says « Bonjour ». */
export const useGreeting = () =>
  useSyncExternalStore(
    never,
    () => greetingAt(new Date()),
    () => 'Bonjour',
  )
