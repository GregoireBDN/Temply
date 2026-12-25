import { useTheme } from '@temply/ui-native'
import Constants from 'expo-constants'
import { StyleSheet, Text, View } from 'react-native'

const SIZE = 25
/** How far each copy stands from the one above it. */
const STEP = 2

/** The app's name in three copies, like the logo. */
export function Wordmark() {
  const { bands } = useTheme()
  const name = Constants.expoConfig?.name ?? ''
  const copies = [bands.back, bands.middle, bands.front]
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={styles.mark}
    >
      {copies.map((color, index) => {
        const offset = (copies.length - 1 - index) * STEP
        return (
          <Text
            key={color}
            // A logo, not a text to read.
            allowFontScaling={false}
            style={[
              styles.copy,
              {
                color,
                transform: [{ translateX: offset }, { translateY: offset }],
              },
              offset > 0 && styles.under,
            ]}
          >
            {name}
          </Text>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  mark: {
    alignSelf: 'flex-start',
    paddingRight: 2 * STEP,
    paddingBottom: 2 * STEP,
  },
  copy: { fontSize: SIZE, fontWeight: '700' },
  under: { position: 'absolute', top: 0, left: 0 },
})
