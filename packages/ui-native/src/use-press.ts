import { useState } from 'react'
import { haptics } from './haptics'

/**
 * What a press may answer: nothing for a plain press, or a promise. It then
 * shows it is working and ignores other presses, and vibrates for success
 * (`true`) or failure (`false` or an error).
 */
export type PressAction = () => void | Promise<boolean | void>

export function usePress(onPress: PressAction, start = haptics.press) {
  const [busy, setBusy] = useState(false)

  async function press() {
    if (busy) return
    start()
    const result = onPress()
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

  return { busy, press: () => void press() }
}
