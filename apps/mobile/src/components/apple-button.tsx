import { TOUCH_TARGET, corner, haptics, useTheme } from '@temply/ui-native'
import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from 'expo-apple-authentication'
import { useEffect, useRef, useState } from 'react'
import { appleAvailable, askApple } from '@/lib/apple'
import { useSession } from '@/lib/session'

interface AppleButtonProps {
  onError: (message: string | undefined) => void
}

/** Apple's own button: its look is Apple's rule, so it is not one of ours. */
export function AppleButton({ onError }: AppleButtonProps) {
  const { signInWithIdentity } = useSession()
  const { scheme } = useTheme()
  const [available, setAvailable] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    appleAvailable().then(setAvailable, () => setAvailable(false))
  }, [])

  async function signIn() {
    if (busy.current) return
    busy.current = true
    onError(undefined)
    try {
      const identity = await askApple()
      if (!identity) return
      const result = await signInWithIdentity(identity)
      if (result.ok) return haptics.success()
      onError(result.message)
      haptics.error()
    } catch {
      onError('Connexion avec Apple impossible. Réessayez.')
      haptics.error()
    } finally {
      busy.current = false
    }
  }

  if (!available) return null
  return (
    <AppleAuthenticationButton
      buttonType={AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={
        scheme === 'dark'
          ? AppleAuthenticationButtonStyle.WHITE
          : AppleAuthenticationButtonStyle.BLACK
      }
      cornerRadius={corner.control}
      style={{ height: TOUCH_TARGET }}
      onPress={signIn}
    />
  )
}
