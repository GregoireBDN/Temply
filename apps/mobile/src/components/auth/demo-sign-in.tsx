import { StyleSheet, View } from 'react-native'
import { useSession } from '@/lib/session'
import { WayButton } from './way-button'

interface DemoSignInProps {
  onError: (message: string | undefined) => void
}

/** One tap, nothing to type: the account every visitor shares. */
export function DemoSignIn({ onError }: DemoSignInProps) {
  const { signInDemo } = useSession()

  async function open() {
    onError(undefined)
    const result = await signInDemo()
    if (!result.ok) onError('La démo ne répond pas. Réessayez.')
    return result.ok
  }

  return (
    // In a row, it takes the width and leaves the height to the form.
    <View style={styles.row}>
      <WayButton
        alone
        tone="front"
        title="Démo"
        hint="Rien à saisir, compte partagé par tous"
        onPress={open}
      />
    </View>
  )
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' } })
