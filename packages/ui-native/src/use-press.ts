import { useState } from 'react'
import { haptics } from './haptics'

export type PressAction = () => void | Promise<boolean | void>

/**
 * What every pressable of the app does: it vibrates, shows it is working while
 * a promise runs, ignores other presses meanwhile, then vibrates for the result.
 */
export function usePress(
  action: PressAction,
  feedback: 'press' | 'warning' = 'press',
) {
  const [busy, setBusy] = useState(false)

  async function run() {
    if (busy) return
    haptics[feedback]()

    const result = action()
    if (!(result instanceof Promise)) return
    setBusy(true)
    try {
      const done = await result
      if (done === true) haptics.success()
      if (done === false) haptics.error()
    } catch (error) {
      haptics.error()
      throw error
    } finally {
      setBusy(false)
    }
  }

  return { busy, press: () => void run() }
}
