import { space, useTheme } from '@temply/ui-native'
import { StyleSheet, View } from 'react-native'
import type { BrowserWay } from '@/lib/api'
import { askBrowser } from '@/lib/browser'
import { useSession } from '@/lib/session'
import type { WaysIn } from '@/lib/ways-in'
import { AppleButton } from './apple-button'
import { WayButton } from './way-button'
import type { Tone } from './way-button'

const WAYS: Record<
  BrowserWay,
  { title: string; label: string; hint?: string }
> = {
  apple: { title: 'Apple', label: 'Continuer avec Apple' },
  google: { title: 'Google', label: 'Continuer avec Google' },
  passkey: {
    title: 'Passkey',
    label: 'Continuer avec une passkey',
    hint: 'Votre visage ou votre empreinte',
  },
}

interface OtherWaysProps {
  tone: Tone
  ways: Pick<WaysIn, 'appleSheet' | 'inBrowser'>
  onError: (message: string | undefined) => void
}

/** Without a password, side by side in one band. */
export function OtherWays({ tone, ways, onError }: OtherWaysProps) {
  const { finishInBrowser } = useSession()
  const { bands } = useTheme()
  const { appleSheet, inBrowser } = ways
  const alone = inBrowser.length === 1 && !appleSheet

  async function open(way: BrowserWay) {
    onError(undefined)
    try {
      const answer = await askBrowser(way)
      if (!answer) return
      if ('refusal' in answer) {
        onError(answer.refusal)
        return false
      }
      const result = await finishInBrowser(answer)
      if (!result.ok) onError(result.message)
      return result.ok
    } catch {
      onError('Connexion impossible. Réessayez.')
      return false
    }
  }

  if (inBrowser.length === 0 && !appleSheet) return null
  return (
    <View style={{ backgroundColor: bands[tone] }}>
      <View style={styles.row}>
        {inBrowser.map((way) => {
          const { hint, ...names } = WAYS[way]
          return (
            <WayButton
              key={way}
              tone={tone}
              {...names}
              alone={alone}
              {...(alone && { hint })}
              onPress={() => open(way)}
            />
          )
        })}
      </View>
      {appleSheet ? (
        <View style={[styles.apple, inBrowser.length > 0 && styles.under]}>
          <AppleButton onError={onError} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  apple: { padding: space.lg },
  /** The buttons above already leave room. */
  under: { paddingTop: 0 },
})
