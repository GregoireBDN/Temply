import { setHapticsEnabled } from '@temply/ui-native'
import * as SecureStore from 'expo-secure-store'
import { useState } from 'react'

/** The « Vibrations » setting: kept on this phone, on until turned off. */
const KEY = 'settings.vibrations'
const OFF = 'off'

const stored = () => SecureStore.getItem(KEY) !== OFF

/** Applies the setting; call it once when the app starts. */
export function restoreVibrations(): void {
  setHapticsEnabled(stored())
}

export function useVibrations(): [boolean, (value: boolean) => void] {
  const [enabled, setEnabled] = useState(stored)
  return [
    enabled,
    (value) => {
      SecureStore.setItem(KEY, value ? 'on' : OFF)
      setHapticsEnabled(value)
      setEnabled(value)
    },
  ]
}
